"""Read the Vibe billing state and model config through Vibe's own stack.

Prints exactly one line of JSON to stdout and nothing else. Two operations:

  vibe-status.py read
      The monthly allowance (plan, usage %, reset date, pay-as-you-go) via
      the same credential stack the Vibe app server uses (keyring / OIDC
      marker -> /v1/billing/*). The sign-in token never leaves that stack;
      only the resulting numbers cross the process boundary.

  vibe-status.py models
      The models this configuration offers (alias, display name, context
      window, whether it is the account default), the currently pinned
      default, and whether a default is pinned at all.

  vibe-status.py set-model ALIAS
      Pin ALIAS as the Vibe default model (the ACP `model` option does the
      same: a durable write, applied at the next turn). Writes through
      Vibe's own config orchestrator (layer resolution, conflict handling,
      migrations) with the default layer as target — never a hand-edited
      file.  ALIAS == "" unpins (remove the key, config falls back to the
      account default). The answer is the new state, as with `models`.

Every failure is reported as JSON with an "error" field so the caller can
show it verbatim instead of parsing tracebacks.
"""

import asyncio
import json
import sys
import warnings

warnings.filterwarnings("ignore")


def emit(payload: dict) -> None:
    print(json.dumps(payload))


async def read_billing():
    """Return (out, error): `out` is the billing payload, error the reason."""
    from vibe.core.paths import bootstrap_vibe_home
    from vibe.core.config.harness_files import init_harness_files_manager
    from vibe.core.config.default_orchestrator import build_default_orchestrator
    from vibe.core.platform_auth import PlatformCredentialTarget
    from vibe.core.platform_auth._credentials_port import PlatformCredentialRequired
    from vibe.core.platform_auth._mistral import default_platform_credentials
    from vibe.app_server._billing import HttpBillingGateway
    from vibe.core.config import load_dotenv_values

    bootstrap_vibe_home()
    # Load $VIBE_HOME/.env into the process environment before resolving the
    # credential, mirroring vibe/acp/entrypoint.py. Without it the reader only
    # sees os.environ and the system keyring, so a key stored in ~/.vibe/.env
    # (the headless/SSH default when the system keyring is locked) is missed
    # and the lookup reports "missing" even though `vibe-acp` itself works.
    load_dotenv_values()
    init_harness_files_manager("user", "project")
    orchestrator = await build_default_orchestrator()
    config = orchestrator.config

    provider = config.get_mistral_provider()
    if provider is None:
        return {}, "No Mistral provider configured in ~/.vibe/config.toml."

    env_var = provider.api_key_env_var or "MISTRAL_API_KEY"
    # The CLI's own choice: its OIDC sign-in when that is the active mechanism,
    # else the API key from Vibe's store (Vibe 3.2 dropped `cli_oidc=`).
    credentials = default_platform_credentials(env_var)
    target = PlatformCredentialTarget(base_url=provider.api_base)
    try:
        snapshot = await credentials.resolve(target)
    except Exception as exc:  # noqa: BLE001 - report and stop
        return {}, (
            f"Could not resolve a platform credential ({type(exc).__name__}). "
            "Run `vibe --setup` to sign in."
        )
    if isinstance(snapshot, PlatformCredentialRequired):
        return {}, f"No usable credential: {snapshot.reason}. Run `vibe --setup` to sign in."

    try:
        read = await HttpBillingGateway().read(
            api_base=provider.api_base, credentials=credentials, with_budget=True
        )
    except Exception as exc:  # noqa: BLE001 - network errors embed URLs; type name only
        return {}, (
            f"Failed to read the billing API ({type(exc).__name__}). "
            "Check your network connection to the Mistral platform."
        )

    out = {}
    subscription = read.subscription
    if subscription is not None:
        out["plan"] = subscription.plan_name
        out["paygEnabled"] = bool(subscription.vibe_payg_enabled)

    budget = read.budget.vibe_budget if read.budget else None
    if budget is None:
        return out, (
            "Budget not reported (self-hosted platform, or no "
            "see_org_inference_usage permission)."
        )

    out["usagePercent"] = float(budget.usage_percentage)
    out["initialBudget"] = float(budget.initial_budget)
    if budget.reset_at:
        reset = budget.reset_at
        # Epoch MILLISECONDS: the Usage page derives its countdown and the
        # formatted reset string from this field as a JS timestamp.
        if hasattr(reset, "timestamp"):
            out["resetAt"] = int(reset.timestamp() * 1000)
        else:
            from datetime import datetime

            out["resetAt"] = int(datetime.fromisoformat(str(reset).replace("Z", "+00:00")).timestamp() * 1000)
    if budget.payg_enabled is not None:
        out["budgetPaygEnabled"] = bool(budget.payg_enabled)
    return out, None


def model_summary(config):
    """The models a Vibe session can run, in the config's own order.

    `config.models` is the alias -> ModelConfig mapping (iterating it yields
    aliases, not models).
    """
    models = []
    for model in config.models.values():
        models.append(
            {
                "alias": model.alias,
                "name": model.display_name or model.alias,
                "context": int(model.max_context_length or 0) or None,
                "thinking": list(model.thinking_levels),
            }
        )
    return models


async def read_models():
    from vibe.core.paths import bootstrap_vibe_home
    from vibe.core.config.harness_files import init_harness_files_manager
    from vibe.core.config.default_orchestrator import build_default_orchestrator

    bootstrap_vibe_home()
    init_harness_files_manager("user", "project")
    orchestrator = await build_default_orchestrator()
    config = orchestrator.config

    active = config.get_active_model()
    pinned = bool(config.active_model)  # "" is the "not pinned" sentinel
    return {
        "models": model_summary(config),
        "active": active.alias,
        "pinned": pinned,
        "layer": orchestrator.writable_layer_name,
    }


async def set_model(alias: str):
    from vibe.core.paths import bootstrap_vibe_home
    from vibe.core.config.harness_files import init_harness_files_manager
    from vibe.core.config.default_orchestrator import build_default_orchestrator
    from vibe.core.config.vibe_schema import UNPINNED_ACTIVE_MODEL
    from vibe.core.config.patch import RemoveOperationPatch

    bootstrap_vibe_home()
    init_harness_files_manager("user", "project")
    orchestrator = await build_default_orchestrator()
    config = orchestrator.config

    if alias == UNPINNED_ACTIVE_MODEL:
        # Unpin: remove the key (not write ""), so the config falls back to
        # the account default instead of pinning an empty alias.
        if not config.active_model:
            return await read_models(), None
        failures = await orchestrator.apply_patch(
            [RemoveOperationPatch(path="/active_model", target_layer_name=None)],
            reason="openchamber-vibe-status: unpin default model",
        )
    else:
        if alias not in config.models:
            available = ", ".join(sorted(config.models))
            return {}, f"Unknown model: {alias}. Available: {available}."
        failures = await orchestrator.mutate_field(
            "/active_model",
            lambda _current: alias,
            reason="openchamber-vibe-status: pin default model",
        )
        failures = list(failures.failures)
    if failures:
        return {}, (
            "Writing the model to the Vibe config failed: "
            + "; ".join(type(f).__name__ for f in failures)
            + ". Check ~/.vibe/config.toml and try again."
        )
    return await read_models(), None


async def main() -> int:
    op = sys.argv[1] if len(sys.argv) > 1 else "read"
    if op == "read":
        out, error = await read_billing()
        if error:
            out["error"] = error
        emit(out)
        return 0
    if op == "models":
        emit(await read_models())
        return 0
    if op == "set-model" and len(sys.argv) >= 3:
        state, error = await set_model(sys.argv[2])
        if error:
            emit({"error": error})
        else:
            emit(state)
        return 0
    emit({"error": f"Unknown operation: {op}"})
    return 0


if __name__ == "__main__":
    try:
        sys.exit(asyncio.run(main()))
    except Exception as exc:  # noqa: BLE001 - last resort, keep the JSON contract
        # Type name only: exception messages can embed values (URLs, object
        # dumps) and this line ends up verbatim in the user's UI.
        emit(
            {
                "error": (
                    f"Unexpected failure while reading the Vibe config "
                    f"({type(exc).__name__}). Reinstall or upgrade mistral-vibe "
                    "and try again."
                )
            }
        )
        sys.exit(0)
