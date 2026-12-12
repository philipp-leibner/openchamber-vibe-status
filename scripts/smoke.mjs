// Smoke test for the openchamber-vibe-status service.
//
// Phase A (real VIBE_HOME, read-only): manifest via the SDK's own validator,
// auth, the quota envelope against the SDK's real schema, /state and /quota
// against the live billing state. (Caveat: Vibe's config migrations may still
// write the real config.toml on a machine with pending migrations — nothing
// pending on a current install.)
//
// Phase B (sandboxed VIBE_HOME): /model pin and unpin — the only tests that
// write, and they never touch the real config. Verifies the sandbox's
// config.toml bytes, including the unpin-when-not-pinned no-op.
//
// Run: node scripts/smoke.mjs   (after `npm run build`)

import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { readQuotaProviderRequest } from '@openchamber/sdk';
import { parseManifestJson, quotaProviderSchemasV1 } from '@openchamber/sdk/schemas';

const ROOT = path.join(import.meta.dirname, '..');
const SERVICE = path.join(ROOT, 'service', 'main.js');
const TOKEN = `smoke-${Date.now()}`;

let passed = 0;
function ok(name) {
  passed += 1;
  console.log(`  ok ${name}`);
}

async function withService(env, fn) {
  const port = 40000 + Math.floor(Math.random() * 20000);
  const child = spawn(process.execPath, [SERVICE], {
    env: {
      ...process.env,
      OPENCHAMBER_SERVICE_PORT: String(port),
      OPENCHAMBER_SERVICE_TOKEN: TOKEN,
      ...env,
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let stderr = '';
  child.stderr.on('data', (d) => (stderr += d));
  const base = `http://127.0.0.1:${port}`;
  const req = (method, p, body, token = TOKEN) =>
    fetch(base + p, {
      method,
      headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  // Host polls /health until 200 (15 s budget).
  const deadline = Date.now() + 15000;
  for (;;) {
    if (child.exitCode !== null) throw new Error(`service exited early:\n${stderr}`);
    try {
      const res = await req('GET', '/health');
      if (res.status === 200) break;
    } catch {
      // not listening yet
    }
    if (Date.now() > deadline) throw new Error(`service never became healthy:\n${stderr}`);
    await sleep(100);
  }
  try {
    await fn(req, base);
  } finally {
    child.kill('SIGTERM');
    await sleep(200);
    if (child.exitCode === null) child.kill('SIGKILL');
  }
}

// ---------------------------------------------------------------------------
console.log('manifest:');
const pkgRaw = readFileSync(path.join(ROOT, 'package.json'), 'utf8');
// The host runs its own validator on install; run the same one here so a
// manifest change that the host would reject (or mis-handle) fails the build
// instead of the install.
const manifest = parseManifestJson(pkgRaw);
assert.ok(manifest.ok, `parseManifestJson: ${JSON.stringify(manifest)}`);
const oc = JSON.parse(pkgRaw).openchamber;
assert.equal(oc.apiVersion, 1);
assert.equal(oc.contributes.panel.id, 'vibe', 'panel.id is the provider suffix');
assert.equal(oc.contributes.service.entry, 'service/main.js');
assert.deepEqual(oc.contributes.service.provides, ['quota']);
assert.deepEqual(oc.contributes.quota.providers, ['vibe']);
ok('manifest passes the SDK validator (panel + quota role, no OpenCode credentials claimed)');

const envelope = JSON.stringify({
  v: 1,
  requestId: 'smoke-1',
  method: 'usage.read',
  provider: 'ext-vibe',
  input: { credentials: {} },
});
assert.ok(readQuotaProviderRequest(envelope), 'SDK accepts the envelope shape');
ok('quota envelope parses with the SDK validator');

// ---------------------------------------------------------------------------
console.log('phase A — real VIBE_HOME, read-only:');
await withService({}, async (req, base) => {
  // Auth: a wrong bearer is 401 on every route, health included.
  const authRes = await fetch(`${base}/health`, {
    headers: { authorization: 'Bearer wrong' },
  });
  assert.equal(authRes.status, 401, 'wrong bearer is rejected on /health');
  const stateAuth = await req('GET', '/state', undefined, 'wrong');
  assert.equal(stateAuth.status, 401, 'wrong bearer is rejected on /state');
  const modelAuth = await req('POST', '/model', { alias: 'x' }, 'wrong');
  assert.equal(modelAuth.status, 401, 'wrong bearer is rejected on /model');
  ok('bearer auth enforced (health, state, model)');

  const stateRes = await req('GET', '/state');
  assert.equal(stateRes.status, 200);
  const state = await stateRes.json();
  assert.ok(Array.isArray(state.models) && state.models.length > 0, 'model list non-empty');
  assert.ok(state.models.every((m) => typeof m.alias === 'string' && typeof m.name === 'string'));
  assert.ok(state.models.every((m) => m.context === null || typeof m.context === 'number'));
  assert.equal(typeof state.active, 'string');
  assert.equal(typeof state.pinned, 'boolean');
  assert.equal(typeof state.at, 'number');
  ok(`/state: ${state.models.length} models, active=${state.active} pinned=${state.pinned}`);

  const quotaRes = await req('POST', '/quota', JSON.parse(envelope));
  assert.equal(quotaRes.status, 200, 'quota call answers 200');
  const { ok: wireOk, data } = await quotaRes.json();
  assert.equal(wireOk, true, 'envelope ok');
  const checked = quotaProviderSchemasV1.data['usage.read'].safeParse(data);
  assert.ok(checked.success, `data parses with the SDK schema: ${checked.error}`);
  assert.equal(data.configured, true);
  if (data.usage?.windows.monthly) {
    const w = data.usage.windows.monthly;
    assert.equal(typeof w.usedPercent, 'number');
    assert.equal(typeof w.resetAt, 'number');
    // resetAt is epoch MILLISECONDS (a JS timestamp) — sanity-check the era.
    const reset = new Date(w.resetAt);
    assert.ok(reset.getFullYear() >= 2026 && reset.getFullYear() < 2100, `resetAt era: ${reset}`);
    ok(
      `quota card: ${data.planLabel} used=${w.usedPercent}% reset=${reset.toISOString()}`
    );
  } else {
    assert.ok(data.error, 'no windows -> an error is reported');
    ok(`quota card (no budget): ${data.error}`);
  }

  // Malformed envelope -> 400.
  const malformed = await req('POST', '/quota', { v: 1, method: 'usage.read' });
  assert.equal(malformed.status, 400);
  ok('malformed quota envelope is 400');
});

// ---------------------------------------------------------------------------
console.log('phase B — sandboxed VIBE_HOME (the only writes this test makes):');
const sbx = mkdtempSync(path.join(os.tmpdir(), 'vibe-status-sbx-'));
writeFileSync(
  path.join(sbx, 'config.toml'),
  '[[models]]\nname = "smoke-model"\nprovider = "mistral"\nalias = "smoke-model"\n'
);
await withService({ VIBE_HOME: sbx }, async (req) => {
  const state = await (await req('GET', '/state')).json();
  assert.ok(state.models.some((m) => m.alias === 'smoke-model'), 'sandbox model visible');
  assert.equal(state.pinned, false);
  ok('sandbox state: unpinned, sandbox model listed');

  // Pin.
  const pin = await (await req('POST', '/model', { alias: 'smoke-model' })).json();
  assert.equal(pin.ok, true, `pin ok (${pin.error?.message})`);
  assert.equal(pin.state.active, 'smoke-model');
  assert.equal(pin.state.pinned, true);
  assert.match(
    readFileSync(path.join(sbx, 'config.toml'), 'utf8'),
    /active_model = "smoke-model"/
  );
  ok("pin writes active_model through Vibe's orchestrator");

  // Unknown alias: no write, actionable error.
  const bad = await (await req('POST', '/model', { alias: 'nope' })).json();
  assert.equal(bad.ok, false);
  assert.match(bad.error.message, /Unknown model: nope/);
  ok('unknown alias refused with the available list');

  // Unpin.
  const unpin = await (await req('POST', '/model', { alias: '' })).json();
  assert.equal(unpin.ok, true, `unpin ok (${unpin.error?.message})`);
  assert.equal(unpin.state.pinned, false);
  assert.doesNotMatch(readFileSync(path.join(sbx, 'config.toml'), 'utf8'), /active_model/);
  ok('unpin removes the key (config falls back to the account default)');

  // Unpin again: the no-op branch — ok, and the file is untouched.
  const before = readFileSync(path.join(sbx, 'config.toml'));
  const noop = await (await req('POST', '/model', { alias: '' })).json();
  assert.equal(noop.ok, true, `unpin no-op ok (${noop.error?.message})`);
  assert.equal(noop.state.pinned, false);
  assert.deepEqual(readFileSync(path.join(sbx, 'config.toml')), before, 'no-op leaves the file identical');
  ok('unpin when not pinned is a no-op (config bytes unchanged)');

  // Bad bodies.
  const malformed = await req('POST', '/model', {});
  assert.equal(malformed.status, 400);
  ok('bad /model body is 400');

  // Sandbox billing: the sign-in credential lives in the keyring (user level,
  // not VIBE_HOME), so the call answers with real data — or a clean error on
  // a machine without one. Either way the envelope must parse and be coherent.
  const quota = await (await req('POST', '/quota', JSON.parse(envelope))).json();
  const checked = quotaProviderSchemasV1.data['usage.read'].safeParse(quota.data);
  assert.ok(checked.success, 'sandbox quota data still parses');
  assert.equal(quota.data.configured, true);
  if (quota.data.ok) {
    assert.ok(quota.data.usage?.windows.monthly, 'ok -> a monthly window');
  } else {
    assert.match(String(quota.data.error), /[a-z]/i);
  }
  ok(`sandbox quota coherent (ok=${quota.data.ok})`);
});
rmSync(sbx, { recursive: true, force: true });

// ---------------------------------------------------------------------------
console.log('phase C — VIBE_PYTHON override:');
{
  await withService(
    // The override's python (node) cannot import vibe: the assertion is that
    // the reader RAN with it (a reader failure, not "could not find the
    // python"), proving the override is honored end to end.
    { VIBE_PYTHON: process.execPath },
    async (req) => {
      const body = await (await req('POST', '/model', { alias: 'x' })).json();
      assert.match(body.error.message, /Vibe reader failed/, 'override honored (reader ran, failed)');
      assert.doesNotMatch(body.error.message, /Could not find the python/);
      ok('VIBE_PYTHON is used when set');
    }
  );
}

console.log(`\nsmoke: ${passed} checks passed`);
