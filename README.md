# openchamber-vibe-status

An OpenChamber extension for Mistral Vibe. It adds a Vibe card to OpenChamber's Usage page with your plan, the monthly allowance and the reset date. It also adds a rail panel that shows the same numbers and lets you pick Vibe's default model.

## What it adds

### Usage card

The extension takes OpenChamber's quota provider role for the provider `ext-vibe`. The Usage page asks the extension's service for `usage.read` and shows the answer. So do the header, Work Status, the phone view and the tray. The service reads the allowance from Vibe's own billing gateway. No Vibe tokens leave Vibe's process.

### Rail panel

The panel is called `Mistral Vibe` and sits under Extensions. It shows the same budget numbers and a model selector. When you pick a model, the panel writes `active_model` into `~/.vibe/config.toml`. It writes through Vibe's own config orchestrator, which also handles config layers and conflicts.

This change is global and stays. It has the same effect as picking a model in Vibe itself, and it applies from Vibe's next turn. "Account default (unpinned)" removes the pin.

### Provider logo

The extension gives the `vibe` provider the Mistral mark (`logo.svg`). The `opencode-vibe-acp` plugin registers that provider. The logo comes in through `contributes.providerLogos`.

## Prerequisites

- Node.js, any current version, to build.
- Python 3.12 or newer and [`uv`](https://docs.astral.sh/uv/), with Vibe 3.2 installed:

  ```sh
  uv tool install mistral-vibe
  ```

  The extension runs its reader with Vibe's own Python. It looks for that Python at runtime, in this order:
  1. `VIBE_PYTHON`. This works only when you run the service by hand. The OpenChamber host starts services with a fixed environment and does not pass your environment variables.
  2. A `vibe` or `vibe-acp` on `PATH`. The extension follows the symlinks into its venv and uses the venv's `bin/python` (POSIX) or `Scripts\python.exe` (Windows), or the console script's shebang. On Windows `uv` installs a launcher copy rather than a symlink, so this step usually falls through to 3.
  3. A `mistral-vibe` tool directory under the uv tool roots: `$UV_TOOL_DIR` first, then the platform default (`%APPDATA%\uv\tools` on Windows, `$XDG_DATA_HOME/uv/tools` or `~/.local/share/uv/tools` elsewhere), then `~/.local/share/uv/tools`. Any Python version works here.

## Build

```sh
npm install        # @openchamber/sdk (typechecked/validated at build time)
npm run build      # bundles service/main.js and panel/main.js
npm test           # smoke test: real-home read-only phase + sandboxed writes
```

The repository includes the built `service/main.js` and `panel/main.js`, because the host never compiles TypeScript. The build inlines the SDK, so the service imports only `node:` built-ins. You do not need `node_modules` at runtime.

## Install

1. In OpenChamber, open Settings → Extensions and install from a path. Point it at this directory. You can also send `POST /api/guests` with `{"path": "<this directory>"}`.
2. Approve the `service` capability. The approval dialog lists the declared `exec: ["python"]` permission. That entry is advisory: the extension finds the interpreter at runtime, as described under Prerequisites.

The Usage card shows up at once, and the rail panel appears under Extensions. The extension uses no OpenCode credentials. Vibe keeps its sign-in in `~/.vibe` and the system keyring, and the extension does not touch either.

## Behavior

- The service runs on demand. The host starts it for the first quota refresh and stops it about 10 minutes after the last call. The next refresh starts it again.
- Each Vibe read is one short-lived Python process in Vibe's own venv. The service caches a read for 60 s.
- The host gives a quota call 20 s. The reader gets 18 s, so the service always answers in time. If a read fails, the card shows the last good readout and flags it. It does not go blank.
- A model change writes one field (`/active_model`) through Vibe's orchestrator. The panel refuses an unknown alias and lists the available models. It never writes a pin that Vibe would drop as dangling.

## Versions

Each release is tagged `vX.Y.Z` and listed under [Releases](https://github.com/philipp-leibner/openchamber-vibe-status/releases), with its changes in [CHANGELOG.md](CHANGELOG.md).

## License

MIT, see [LICENSE](LICENSE). The built bundles include [@openchamber/sdk](https://github.com/openchamber/openchamber), which is also MIT. Its notice is in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). The Mistral mark in `logo.svg` belongs to Mistral AI. This project uses it only to identify the Mistral Vibe integration.
