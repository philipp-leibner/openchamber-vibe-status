# openchamber-vibe-status

OpenChamber extension: the **Mistral Vibe** card in OpenChamber's Usage page
(plan, monthly allowance, reset date), plus a rail panel with the same
numbers and a selector for **Vibe's default model**.

## What it is

- **Usage-page card** — the extension contributes OpenChamber's *quota
  provider* role for provider `ext-vibe`. The Usage page (and the header,
  Work Status, phone and tray surfaces) asks the host service for
  `usage.read` and renders the result. The allowance is read from Vibe's own
  billing gateway; no Vibe tokens cross the process boundary.
- **Rail panel** — `Mistral Vibe` under Extensions: the same budget readout
  plus a model selector. Choosing a model writes `active_model` into
  `~/.vibe/config.toml` **through Vibe's own config orchestrator** (layering
  and conflict handling included). This is a *global, durable* change — the
  same as picking a model in Vibe itself, applied at Vibe's next turn.
  Selecting "Account default (unpinned)" removes the pin.
- **Provider logo** — the Mistral mark (`logo.svg`) for the `vibe`
  provider that the `opencode-vibe-acp` plugin registers (`contributes.providerLogos`).

## Prerequisites

- Node.js (any current version) to build.
- Python 3.12 + [`uv`](https://docs.astral.sh/uv/) with Vibe installed:

  ```sh
  uv tool install --python 3.12 mistral-vibe
  ```

  The extension resolves the python that runs its reader at runtime, in
  this order:
  1. `VIBE_PYTHON` — only effective when the service is run **by hand**;
     the OpenChamber host starts services with a fixed environment and does
     not pass user env vars;
  2. a `vibe` or `vibe-acp` on `PATH` followed into its venv (symlink chain,
     then the venv's `bin/python` or the console script's shebang);
  3. a `mistral-vibe` tool directory under the uv tool roots
     (`$UV_TOOL_DIR`, then `~/.local/share/uv/tools`) — any python version.

## Build

```sh
npm install        # @openchamber/sdk (typechecked/validated at build time)
npm run build      # bundles service/main.js and panel/main.js
npm test           # smoke test: real-home read-only phase + sandboxed writes
```

The built `service/main.js` and `panel/main.js` are **committed** — the
host never compiles TypeScript, and the built service imports only
`node:` builtins (the SDK is inlined). `node_modules` is not needed at
runtime.

## Install

Folder-install into OpenChamber: Settings → Extensions → install from
path, pointing at this directory (or `POST /api/guests` with
`{"path": "<this directory>"}`), then approve the `service` capability
(the approval dialog lists the declared `exec: ["python3"]` permission —
advisory; the interpreter is actually resolved at runtime as above).

The Usage card appears immediately; the rail panel lands under
Extensions. No OpenCode credentials are involved — Vibe's sign-in lives in
`~/.vibe` and the system keyring, untouched.

## Behavior notes

- The service runs on demand: the host starts it for the first quota
  refresh and stops it ~10 minutes after the last call; a refresh re-spawns
  it. Each Vibe read is one short-lived python process in Vibe's own venv
  (60 s read cache in the service).
- The host gives a quota call 20 s; the service's reader budget is 18 s so
  it always answers inside the host's deadline, and falls back to the last
  good readout (flagged) instead of blanking the card on a transient
  failure.
- The model write is a single field mutation (`/active_model`) through
  Vibe's orchestrator; unknown aliases are refused with the list of
  available models, and a dangling pin Vibe itself would demote is never
  written by the panel.

## License

MIT, see [LICENSE](LICENSE). The built bundles include
[@openchamber/sdk](https://github.com/openchamber/openchamber) (MIT); its
notice is in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). The Mistral
mark in `logo.svg` belongs to Mistral AI; it is used only to identify the
Mistral Vibe integration.
