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
// `vibe-acp` binaries on PATH followed into their venv, then a
// `mistral-vibe` tool directory under the uv tool roots) mirrors the
// opencode-vibe-acp plugin so both work from any install layout.

import http from 'node:http';
import { ChildProcess, execFile } from 'node:child_process';
import { accessSync, closeSync, constants, openSync, readdirSync, readSync, readlinkSync, statSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { QUOTA_PROVIDER_PATH, readQuotaProviderRequest } from '@openchamber/sdk';

const PORT = Number(process.env.OPENCHAMBER_SERVICE_PORT);
const TOKEN = process.env.OPENCHAMBER_SERVICE_TOKEN ?? '';
if (!Number.isInteger(PORT) || PORT <= 0 || !TOKEN) {
  console.error('OPENCHAMBER_SERVICE_PORT and OPENCHAMBER_SERVICE_TOKEN are required');
  process.exit(1);
}

// Fail loud: an unhandled crash in a request handler must end the process,
// so the host's lifecycle sees `failed` and re-spawns it — not a zombie that
// stops answering /health.
process.on('uncaughtException', (err) => {
  console.error('uncaughtException:', err);
  process.exit(1);
});
process.on('unhandledRejection', (err) => {
  console.error('unhandledRejection:', err);
  process.exit(1);
});

const SCRIPT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'vibe-status.py');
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

/** First executable `name` in the tool's `bin/` — the console script itself. */
function binScript(binDir: string): string | null {
  const names = process.platform === 'win32' ? ['vibe-acp.exe', 'vibe.exe'] : ['vibe-acp', 'vibe'];
  for (const name of names) {
    const p = path.join(binDir, name);
    try {
      accessSync(p, constants.X_OK);
      if (statSync(p).isFile()) return p;
    } catch {
      // keep looking
    }
  }
  return null;
}

/** The venv python of a tool directory (`…/tools/mistral-vibe`), if it has one. */
function pythonForToolDir(toolDir: string): string | null {
  const win32 = process.platform === 'win32';
  // A Windows venv keeps its interpreter in `Scripts\python.exe`; POSIX in `bin/python`.
  const binDirs = win32 ? ['Scripts', 'bin'] : ['bin'];
  for (const dirName of binDirs) {
    const binDir = path.join(toolDir, dirName);
    for (const name of win32 ? ['python.exe', 'python3.exe'] : ['python', 'python3']) {
      const p = path.join(binDir, name);
      try {
        accessSync(p, constants.X_OK);
        if (statSync(p).isFile()) return p;
      } catch {
        // keep looking
      }
    }
    // Last resort: the console script's own shebang names its interpreter.
    const script = binScript(binDir);
    const fromShebang = script ? shebangPython(script) : null;
    if (fromShebang) return fromShebang;
  }
  return null;
}

/**
 * Follow the binary's symlink chain into its venv and answer the venv's
 * python. On a uv-tool install the chain ends at the venv's `bin/vibe`
 * console script (a plain file), so the python is either the sibling
 * `bin/python` or the script's shebang interpreter. A tool installed
 * outside a venv answers `null`.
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
    // `resolved` is a regular file: the venv's bin/vibe(-acp).
    const binDir = path.dirname(resolved);
    const sibling = path.join(binDir, process.platform === 'win32' ? 'python.exe' : 'python');
    try {
      if (accessSync(sibling, constants.X_OK) && statSync(sibling).isFile()) return sibling;
    } catch {
      // fall through to the shebang
    }
    return shebangPython(resolved);
  }
}

/** Read a script's `#!<interpreter>` line and answer that interpreter if it exists and runs. */
function shebangPython(script: string): string | null {
  let fd: number | undefined;
  try {
    fd = openSync(script, 'r');
    const buf = Buffer.alloc(256);
    const n = readSync(fd, buf, 0, buf.length, 0);
    const line = buf.subarray(0, n).toString('utf8').split('\n', 1)[0] ?? '';
    if (!line.startsWith('#!')) return null;
    const argv = line.slice(2).trim().split(/\s+/);
    for (const candidate of argv) {
      if (!candidate) continue;
      const bin = path.basename(candidate);
      if (!/^python3(\.\d+)?$/.test(bin) && bin !== 'python') continue;
      try {
        accessSync(candidate, constants.X_OK);
        if (statSync(candidate).isFile()) return candidate;
      } catch {
        // try the next argv element
      }
    }
    return null;
  } catch {
    return null;
  } finally {
    if (fd !== undefined) {
      try {
        closeSync(fd);
      } catch {
        // already closed
      }
    }
  }
}

/** First `name` on PATH (honoring the executable bit), or null. */
function which(name: string): string | null {
  const dirs = (process.env.PATH ?? '').split(path.delimiter).filter(Boolean);
  const names = process.platform === 'win32' ? [name, `${name}.exe`] : [name];
  for (const dir of dirs) {
    for (const candidateName of names) {
      const candidate = path.join(dir, candidateName);
      try {
        accessSync(candidate, constants.X_OK);
        if (statSync(candidate).isFile()) return candidate;
      } catch {
        // keep looking
      }
    }
  }
  return null;
}

/**
 * Scan the uv-tool directory for a `mistral-vibe` install (any python
 * version) or, in a custom `UV_TOOL_DIR`, any `*mistral-vibe*` install.
 * This is the layout `uv tool install` actually creates; a hardcoded
 * path would only cover the stock case.
 *
 * `uv tool dir` answers `%APPDATA%\uv\tools` on Windows and
 * `$XDG_DATA_HOME/uv/tools` (or `~/.local/share/uv/tools`) elsewhere, so
 * both defaults are covered.
 */
function uvToolDirPython(): string | null {
  const roots = new Set<string>();
  const uvDir = process.env.UV_TOOL_DIR?.trim();
  if (uvDir) roots.add(uvDir);
  if (process.platform === 'win32') {
    for (const base of [process.env.APPDATA, process.env.LOCALAPPDATA]) {
      if (base?.trim()) roots.add(path.join(base.trim(), 'uv', 'tools'));
    }
  } else {
    const dataHome = process.env.XDG_DATA_HOME?.trim();
    if (dataHome) roots.add(path.join(dataHome, 'uv', 'tools'));
  }
  roots.add(path.join(os.homedir(), '.local', 'share', 'uv', 'tools'));
  for (const root of roots) {
    let entries: string[] = [];
    try {
      entries = readdirSync(root);
    } catch {
      continue;
    }
    const exact = path.join(root, 'mistral-vibe');
    const candidates = [exact, ...entries.filter((e) => e !== 'mistral-vibe' && e.includes('mistral-vibe')).map((e) => path.join(root, e))];
    for (const dir of candidates) {
      const python = pythonForToolDir(dir);
      if (python) return python;
    }
  }
  return null;
}

/**
 * Resolve the python that can `import vibe`. The venv of `mistral-vibe`
 * owns that module; the order is:
 *   1. `VIBE_PYTHON` (explicit override; only settable when the service
 *      is run by hand — the host passes a fixed env),
 *   2. the venv a `vibe` or `vibe-acp` on PATH is a symlink into,
 *   3. a `mistral-vibe` tool directory under the uv tool roots.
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
  return uvToolDirPython();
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

/** The python reader's own budget: it must end BEFORE the host's 20 s quota
 * deadline (QUOTA_PROVIDER_TIMEOUT_MS), so the service always answers inside
 * the host's budget with a clean JSON error instead of the host giving up
 * on a call that is still running (a model write in that window could land
 * after the panel already showed an error). */
const READER_TIMEOUT_MS = 18_000;

/** In-flight python children: on SIGTERM (host quit, uninstall, the 10-minute
 * idle stop) they must die with the service, not be orphaned mid keyring read. */
const liveChildren = new Set<ChildProcess>();

/** A reader via execFile, with the child registered for the SIGTERM kill. */
function runReader(python: string, args: string[]): Promise<{ stdout: string }> {
  return new Promise((resolve, reject) => {
    const child = execFile(
      python,
      args,
      {
        timeout: READER_TIMEOUT_MS,
        maxBuffer: 4 * 1024 * 1024,
        // The reader must see the user's home (keyring, ~/.vibe), never the
        // service's.
        env: { ...process.env, HOME: process.env.HOME ?? os.homedir() },
      },
      (err, stdout) => {
        if (err) reject(err);
        else resolve({ stdout });
      }
    );
    liveChildren.add(child);
    child.on('exit', () => liveChildren.delete(child));
  });
}

async function readVibe(op: 'read' | 'models' | 'set-model', alias?: string): Promise<Record<string, unknown>> {
  const python = resolvePython();
  if (!python) {
    return {
      error:
        'Could not find the python of an installed mistral-vibe. Install it (uv tool install --python 3.12 mistral-vibe); if it is installed somewhere unusual, run the service manually with VIBE_PYTHON pointed at its python.',
    };
  }
  const args = [SCRIPT, op];
  if (op === 'set-model' && alias !== undefined) args.push(alias);
  try {
    const { stdout } = await runReader(python, args);
    return parseReaderOutput(stdout);
  } catch (err) {
    const e = err as { code?: number; killed?: boolean; signal?: string; message?: string };
    const detail =
      e.killed || e.signal
        ? ` (timed out after ${READER_TIMEOUT_MS / 1000} s)`
        : e.code === undefined && e.message
          ? ` (${e.message.split('\n')[0]})`
          : '';
    return { error: `The Vibe reader failed${detail}. Check that mistral-vibe is installed and working (vibe --version).` };
  }
}

/** The billing half of a state — the parts a model write does not refresh. */
const BILLING_KEYS = ['plan', 'usagePercent', 'initialBudget', 'resetAt', 'paygEnabled', 'budgetPaygEnabled'] as const;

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
      state.models = p.models
        .filter(
          (m): m is Record<string, unknown> =>
            typeof m === 'object' && m !== null && typeof (m as { alias?: unknown }).alias === 'string'
        )
        .map((m) => ({
          alias: m.alias as string,
          // A model entry missing display fields must not render "undefined".
          name: typeof m.name === 'string' && m.name ? m.name : (m.alias as string),
          context: typeof m.context === 'number' ? m.context : null,
          thinking: Array.isArray(m.thinking) ? (m.thinking.filter((t) => typeof t === 'string') as string[]) : [],
        }));
    }
    if (typeof p.active === 'string') state.active = p.active;
    if (typeof p.pinned === 'boolean') state.pinned = p.pinned;
    if (typeof p.layer === 'string') state.layer = p.layer;
    if (typeof p.error === 'string') state.error = p.error;
  }
  return state;
}

/** Billing + model state, one reader each (the two share no state, so both
 * are needed). When a fresh read yields nothing usable but a previous
 * readout exists, the previous one is served with a note — a transient
 * billing outage must not blank a card that had numbers a minute ago. */
async function freshState(): Promise<State> {
  const [billing, models] = await Promise.all([readVibe('read'), readVibe('models')]);
  const state = toState([billing, models]);
  if (lastRead && state.models.length === 0 && state.usagePercent === undefined && state.error) {
    const stale: State = { ...lastRead.state, at: Date.now() };
    stale.error = `${state.error} (showing the last good readout.)`;
    return stale;
  }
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

/** POST bodies are bounded before they are parsed: a local process with the
 * bearer must not be able to pin the service's memory with a streamed body. */
const BODY_MAX = 256 * 1024;

function readBody(req: http.IncomingMessage, res: http.ServerResponse, onBody: (raw: string) => void): void {
  let raw = '';
  let aborted = false;
  req.on('data', (chunk: Buffer) => {
    if (aborted) return;
    raw += chunk;
    if (raw.length > BODY_MAX) {
      aborted = true;
      json(res, 413, { ok: false, error: { message: 'body too large' } });
      req.destroy();
    }
  });
  req.on('end', () => {
    if (!aborted) onBody(raw);
  });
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
    readBody(req, res, (raw) => {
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
          const left = limit !== undefined ? Math.max(0, (limit * (100 - percent)) / 100) : null;
          windows['monthly'] = {
            usedPercent: state.usagePercent ?? null,
            resetAt: state.resetAt ?? null,
            valueLabel:
              limit !== undefined && left !== null ? `${left.toFixed(1)} / ${limit} left` : null,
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
    readBody(req, res, (raw) => {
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
        // A successful write refreshes the model half only; drop the billing
        // half of the cached readout (it is stale and may carry an error a
        // successful action should have cleared).
        const stale = lastRead?.state ? { ...lastRead.state } : undefined;
        if (stale) {
          for (const key of BILLING_KEYS) delete stale[key];
          delete stale.error;
        }
        const merged = toState([stale, result]);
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

// The host sends SIGTERM on quit and uninstall, and kills the service after
// the idle timeout: in-flight python readers die with the service instead of
// being orphaned mid keyring/billing call.
for (const signal of ['SIGTERM', 'SIGINT'] as const) {
  process.on(signal, () => {
    for (const child of liveChildren) {
      try {
        child.kill('SIGKILL');
      } catch {
        // already gone
      }
    }
    liveChildren.clear();
    server.close();
    process.exit(0);
  });
}
