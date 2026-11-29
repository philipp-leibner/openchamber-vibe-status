// Mistral Vibe usage provider for OpenChamber.
//
// Runs as the extension's local process (manifest `contributes.service`,
// role `quota`) on 127.0.0.1, reachable only through the host proxy.
//
// The Usage page asks it for usage of provider `ext-vibe` (`POST /quota`,
// method `usage.read`); the rail panel asks the same service for the
// billing readout and the model list (`GET /state`), and pins Vibe's
// default model (`POST /model`). The service never reaches the browser.
//
// All Vibe access goes through service/vibe-status.py, which runs inside
// the `mistral-vibe` uv-tool venv (it imports `vibe.*` and uses Vibe's own
// credential stack, config orchestrator and billing gateway). The sign-in
// token never leaves that stack; only the resulting numbers cross the
// process boundary.
//
// Interpreter resolution (VIBE_PYTHON override, then the `vibe` /
// `vibe-acp` binaries on PATH followed into their venv, then the default
// uv-tool location) mirrors the opencode-vibe-acp plugin so both work
// from any install layout.

import http from 'node:http';
import { execFile } from 'node:child_process';
import { accessSync, constants, readlinkSync, statSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { QUOTA_PROVIDER_PATH, createServiceHost, readQuotaProviderRequest } from '@openchamber/sdk';

const execFileAsync = promisify(execFile);
const serviceHost = createServiceHost({ env: process.env });

const PORT = Number(process.env.OPENCHAMBER_SERVICE_PORT);
const TOKEN = process.env.OPENCHAMBER_SERVICE_TOKEN ?? '';
if (!Number.isInteger(PORT) || PORT <= 0 || !TOKEN) {
  console.error('OPENCHAMBER_SERVICE_PORT and OPENCHAMBER_SERVICE_TOKEN are required');
  process.exit(1);
}

const SCRIPT = path.join(path.dirname(new URL(import.meta.url).pathname), 'vibe-status.py');
/** One reader is at a time: Vibe's orchestrator locks its config anyway, and a queued second reader would only make the panel look dead. */
let inflight = Promise.resolve();
function withSerial<T>(fn: () => Promise<T>): Promise<T> {
  const run = inflight.then(fn, fn);
  inflight = run.catch(() => {});
  return run;
}

/** Last readout, so the panel can paint something on open instead of waiting for a fresh billing call. */
let lastRead: { at: number; state: State } | null = null;
const READ_TTL_MS = 60_000;

type Model = { alias: string; name: string; context: number | null; thinking: string[] };
type State = {
  plan?: string;
  usagePercent?: number;
  initialBudget?: number;
  resetAt?: number;
  paygEnabled?: boolean;
  budgetPaygEnabled?: boolean;
  models: Model[];
  active: string;
  pinned: boolean;
  layer?: string;
  error?: string;
  at: number;
};

// ---------------------------------------------------------------------------
// Interpreter resolution
// ---------------------------------------------------------------------------

const HOP_CAP = 16;

/**
 * A resolved `vibe` / `vibe-acp` binary, or `null` when it is not a
 * symlink (the search stops; the binary may then be a plain executable
 * without a venv of its own).
 */
function symlinkTarget(binary: string): string | null {
  try {
    return readlinkSync(binary);
  } catch {
    return null;
  }
}

function isDirectory(p: string): boolean {
  try {
    return statSync(p).isDirectory();
  } catch {
    return false;
  }
}

/**
 * Follow the binary's symlink chain into its venv and answer the venv's
 * `bin/python`. A tool installed outside uv (or a binary without a venv)
 * answers `null`.
 */
function pythonForBinary(binary: string): string | null {
  let current = binary;
  let hops = 0;
  for (;;) {
    const target = symlinkTarget(current);
    if (target === null || hops >= HOP_CAP) return null;
    hops += 1;
    const resolved = path.isAbsolute(target) ? target : path.resolve(path.dirname(current), target);
    if (symlinkTarget(resolved) !== null) {
      current = resolved;
      continue;
    }
    // `resolved` is the venv's bin/vibe(-acp); the venv's python is beside it.
    const binDir = path.dirname(resolved);
    const candidate = path.join(binDir, 'python');
    try {
      accessSync(candidate, constants.X_OK);
      return candidate;
    } catch {
      return null;
    }
  }
}

/** First `name` on PATH (honoring the executable bit), or null. */
function which(name: string): string | null {
  const dirs = (process.env.PATH ?? '').split(path.delimiter).filter(Boolean);
  for (const dir of dirs) {
    const candidate = path.join(dir, name);
    try {
      accessSync(candidate, constants.X_OK);
      if (statSync(candidate).isFile()) return candidate;
    } catch {
      // keep looking
    }
  }
  return null;
}

/**
 * Resolve the python that can `import vibe`. The venv of `mistral-vibe`
 * owns that module; the order is:
 *   1. `VIBE_PYTHON` (explicit override),
 *   2. the venv a `vibe` or `vibe-acp` on PATH is a symlink into,
 *   3. the default uv-tool location under `$HOME`.
 * Answers null when nothing qualifies; the caller then reports the
 * actionable install hint.
 */
function resolvePython(): string | null {
  const override = process.env.VIBE_PYTHON?.trim();
  if (override) return override;
  for (const name of ['vibe', 'vibe-acp']) {
    const binary = which(name);
    if (!binary) continue;
    const python = pythonForBinary(binary);
    if (python) return python;
  }
  const uvDefault = path.join(os.homedir(), '.local', 'share', 'uv', 'tools', 'mistral-vibe', 'bin', 'python');
  try {
    accessSync(uvDefault, constants.X_OK);
    return uvDefault;
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// Reader
// ---------------------------------------------------------------------------

function parseReaderOutput(raw: string): Record<string, unknown> {
  // The reader prints exactly one JSON line; anything after it (a stray
  // warning) is dropped, anything before (an interpreter banner) is not.
  const line = raw.split('\n').find((l) => l.trim().startsWith('{'));
  if (!line) return { error: 'The Vibe reader printed no result.' };
  try {
    const parsed = JSON.parse(line);
    return typeof parsed === 'object' && parsed !== null ? (parsed as Record<string, unknown>) : { error: 'The Vibe reader returned no result.' };
  } catch {
    return { error: 'The Vibe reader returned unreadable output.' };
  }
}

async function readVibe(op: 'read' | 'models' | 'set-model', alias?: string): Promise<Record<string, unknown>> {
  const python = resolvePython();
  if (!python) {
    return {
      error:
        'Could not find the python of an installed mistral-vibe. Install it (uv tool install --python 3.12 mistral-vibe) or set VIBE_PYTHON to its python.',
    };
  }
  const args = [SCRIPT, op];
  if (op === 'set-model' && alias !== undefined) args.push(alias);
  try {
    const { stdout } = await execFileAsync(python, args, {
      timeout: 30_000,
      maxBuffer: 4 * 1024 * 1024,
      // The reader must see the user's home (keyring, ~/.vibe), never the
      // service's.
      env: { ...process.env, HOME: process.env.HOME ?? os.homedir() },
    });
    return parseReaderOutput(stdout);
  } catch (err) {
    const e = err as { code?: number; message?: string };
    const detail = e.code === undefined && e.message ? ` (${e.message.split('\n')[0]})` : '';
    return { error: `The Vibe reader failed${detail}. Check that mistral-vibe is installed and working (vibe --version).` };
  }
}

function toState(parts: Array<Record<string, unknown> | undefined | null>): State {
  const state: State = { models: [], active: '', pinned: false, at: Date.now() };
  for (const p of parts.filter((x): x is Record<string, unknown> => Boolean(x))) {
    if (typeof p.plan === 'string') state.plan = p.plan;
    if (typeof p.usagePercent === 'number') state.usagePercent = p.usagePercent;
    if (typeof p.initialBudget === 'number') state.initialBudget = p.initialBudget;
    if (typeof p.resetAt === 'number') state.resetAt = p.resetAt;
    if (typeof p.paygEnabled === 'boolean') state.paygEnabled = p.paygEnabled;
    if (typeof p.budgetPaygEnabled === 'boolean') state.budgetPaygEnabled = p.budgetPaygEnabled;
    if (Array.isArray(p.models)) {
      state.models = p.models.filter(
        (m): m is Model =>
          typeof m === 'object' && m !== null && typeof (m as Model).alias === 'string'
      );
    }
    if (typeof p.active === 'string') state.active = p.active;
    if (typeof p.pinned === 'boolean') state.pinned = p.pinned;
    if (typeof p.layer === 'string') state.layer = p.layer;
    if (typeof p.error === 'string') state.error = p.error;
  }
  return state;
}

/** Billing + model state, one reader each (the two share no state, so both are needed). */
async function freshState(): Promise<State> {
  const [billing, models] = await Promise.all([readVibe('read'), readVibe('models')]);
  const state = toState([billing, models]);
  lastRead = { at: Date.now(), state };
  return state;
}

// ---------------------------------------------------------------------------
// HTTP
// ---------------------------------------------------------------------------

function json(res: http.ServerResponse, status: number, body: unknown): void {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    'content-type': 'application/json',
    'content-length': Buffer.byteLength(payload),
  });
  res.end(payload);
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url ?? '/', 'http://127.0.0.1');

  // Inbound auth: every request, including health, must carry the service
  // bearer. The host polls /health before it treats the service as ready.
  if (req.headers.authorization !== `Bearer ${TOKEN}`) {
    json(res, 401, { ok: false, error: { message: 'unauthorized' } });
    return;
  }

  if (req.method === 'GET' && url.pathname === '/health') {
    json(res, 200, { ok: true });
    return;
  }

  // The quota role: OpenChamber posts one usage.read per card refresh and
  // shares concurrent refreshes into one call.
  if (req.method === 'POST' && url.pathname === QUOTA_PROVIDER_PATH) {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
    });
    req.on('end', () => {
      const parsed = readQuotaProviderRequest(raw);
      if (!parsed) {
        json(res, 400, { ok: false, error: { message: 'malformed quota request' } });
        return;
      }
      void (async () => {
        const state = await withSerial(() => freshState());
        if (state.error && state.models.length === 0 && state.usagePercent === undefined) {
          json(res, 200, {
            ok: true,
            data: { ok: false, configured: true, error: state.error, usage: null },
          });
          return;
        }
        const windows: Record<string, { usedPercent: number | null; windowSeconds?: number | null; resetAt?: number | null; valueLabel?: string | null; value?: unknown }> = {};
        if (state.usagePercent !== undefined || state.resetAt !== undefined) {
          const limit = state.initialBudget;
          const percent = state.usagePercent ?? 0;
          windows['monthly'] = {
            usedPercent: state.usagePercent ?? null,
            resetAt: state.resetAt ?? null,
            valueLabel:
              limit !== undefined ? `${(limit * (100 - percent)) / 100 >= 0 ? ((limit * (100 - percent)) / 100).toFixed(1) : '0'} / ${limit} left` : null,
            value:
              limit !== undefined
                ? { kind: 'spend', spent: (limit * percent) / 100, limit }
                : undefined,
          };
        }
        json(res, 200, {
          ok: true,
          data: {
            ok: true,
            configured: true,
            planLabel: state.plan ?? null,
            error: state.usagePercent === undefined ? state.error ?? 'No usage reported.' : undefined,
            usage: { windows },
          },
        });
      })().catch((err) => {
        json(res, 200, {
          ok: true,
          data: { ok: false, configured: true, error: String(err?.message ?? err), usage: null },
        });
      });
    });
    return;
  }

  // Panel surface.
  if (req.method === 'GET' && url.pathname === '/state') {
    // Serve the last readout when it is fresh; the panel can poll cheaply.
    if (lastRead && Date.now() - lastRead.at < READ_TTL_MS) {
      json(res, 200, lastRead.state);
      return;
    }
    void withSerial(() => freshState())
      .then((state) => json(res, 200, state))
      .catch((err) => json(res, 200, toState([{ error: String(err?.message ?? err) }])));
    return;
  }

  if (req.method === 'POST' && url.pathname === '/model') {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
    });
    req.on('end', () => {
      void (async () => {
        let alias: string | undefined;
        try {
          alias = (JSON.parse(raw || '{}') as { alias?: string }).alias;
        } catch {
          json(res, 400, { ok: false, error: { message: 'expected { "alias": "..." }' } });
          return;
        }
        if (typeof alias !== 'string' || alias.length > 128) {
          json(res, 400, { ok: false, error: { message: 'alias must be a string of at most 128 characters' } });
          return;
        }
        const result = await withSerial(() => readVibe('set-model', alias));
        if (typeof result.error === 'string') {
          json(res, 200, { ok: false, error: { message: result.error } });
          return;
        }
        const merged = toState([lastRead?.state, result]);
        lastRead = { at: Date.now(), state: merged };
        json(res, 200, { ok: true, state: lastRead.state });
      })().catch((err) => {
        json(res, 500, { ok: false, error: { message: String(err?.message ?? err) } });
      });
    });
    return;
  }

  json(res, 404, { ok: false, error: { message: 'not found' } });
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`vibe-status service listening on 127.0.0.1:${PORT}`);
});
