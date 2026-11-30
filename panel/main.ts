import { connectHost, HostRequestError } from '@openchamber/sdk';
import { applyHostReady } from '@openchamber/sdk/ui';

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

const host = connectHost();
const $ = {
  plan: document.getElementById('plan') as HTMLSpanElement,
  fill: document.getElementById('fill') as HTMLDivElement,
  leftLabel: document.getElementById('left-label') as HTMLSpanElement,
  leftValue: document.getElementById('left-value') as HTMLSpanElement,
  reset: document.getElementById('reset') as HTMLSpanElement,
  payg: document.getElementById('payg') as HTMLSpanElement,
  model: document.getElementById('model') as HTMLSelectElement,
  modelHint: document.getElementById('model-hint') as HTMLDivElement,
  apply: document.getElementById('apply') as HTMLButtonElement,
  refresh: document.getElementById('refresh') as HTMLButtonElement,
  error: document.getElementById('error') as HTMLDivElement,
};

function setBusy(busy: boolean): void {
  $.refresh.disabled = busy;
  $.apply.disabled = busy;
}

// Requests may complete out of order (a slow /state behind a fast /model);
// only the newest answer may repaint or clear the busy state.
let seq = 0;

function showError(message: string | undefined): void {
  $.error.hidden = !message;
  if (message) $.error.textContent = message;
}

function contextLabel(context: number | null): string {
  if (!context) return '';
  return context >= 1024 * 1024 ? `${Math.round(context / (1024 * 1024))}M ctx` : `${Math.round(context / 1024)}K ctx`;
}

function render(state: State): void {
  // Budget
  $.plan.textContent = state.plan ?? '';
  if (state.usagePercent !== undefined) {
    const percent = state.usagePercent;
    $.fill.style.width = `${Math.min(100, Math.max(0, percent))}%`;
    $.fill.classList.toggle('warn', percent >= 70 && percent < 100);
    $.fill.classList.toggle('over', percent >= 100);
    if (state.initialBudget !== undefined) {
      const left = (state.initialBudget * (100 - percent)) / 100;
      $.leftLabel.textContent = 'allowance left';
      $.leftValue.textContent =
        left >= 0 ? `${left.toFixed(1)} of ${state.initialBudget}` : `${state.initialBudget} (spent)`;
    } else {
      $.leftLabel.textContent = 'allowance used';
      $.leftValue.textContent = `${percent.toFixed(1)}%`;
    }
  } else {
    $.fill.style.width = '0%';
    $.leftLabel.textContent = 'allowance';
    $.leftValue.textContent = 'not reported';
  }
  $.reset.textContent = state.resetAt
    ? new Date(state.resetAt).toLocaleString(undefined, {
        dateStyle: 'medium',
        timeStyle: 'short',
      })
    : '—';
  const payg = state.budgetPaygEnabled ?? state.paygEnabled;
  $.payg.textContent = payg === undefined ? '—' : payg ? 'on' : 'off';

  // Model
  const select = $.model;
  select.textContent = '';
  const unpin = new Option(state.pinned ? 'Account default (unpinned)' : 'Account default (current)', '');
  select.add(unpin);
  for (const model of state.models) {
    const option = new Option(
      [model.name, contextLabel(model.context)].filter(Boolean).join(' · '),
      model.alias
    );
    select.add(option);
  }
  select.value = state.pinned ? state.active : '';
  $.modelHint.textContent = state.layer
    ? `Writes the ${state.layer} layer of your Vibe config.`
    : 'Writes your Vibe config (same as picking a model in Vibe itself).';
  $.apply.hidden = select.value === (state.pinned ? state.active : '');
  // Changing the selection re-enables Save; the selection itself changes nothing.
  select.onchange = () => {
    $.apply.hidden = select.value === (state.pinned ? state.active : '');
  };

  showError(state.error);
}

async function load(): Promise<void> {
  const id = ++seq;
  setBusy(true);
  try {
    const { status, body } = await host.serviceRequest({ method: 'GET', path: '/state' });
    if (status !== 200) throw new Error(`service answered ${status}`);
    if (id !== seq) return; // a newer request superseded this one
    render(JSON.parse(body) as State);
  } catch (err) {
    if (id !== seq) return;
    showError(err instanceof HostRequestError ? err.message : String(err));
  } finally {
    if (id === seq) setBusy(false);
  }
}

$.refresh.onclick = () => void load();

$.apply.onclick = async () => {
  const id = ++seq;
  const alias = $.model.value;
  setBusy(true);
  try {
    const { status, body } = await host.serviceRequest({
      method: 'POST',
      path: '/model',
      body: JSON.stringify({ alias }),
    });
    const result = JSON.parse(body) as { ok: boolean; state?: State; error?: { message?: string } };
    if (!result.ok) throw new Error(result.error?.message ?? 'writing the model failed');
    if (id !== seq) return; // a newer request superseded this one
    render(result.state as State);
  } catch (err) {
    if (id !== seq) return;
    showError(err instanceof HostRequestError ? err.message : String(err));
  } finally {
    if (id === seq) setBusy(false);
  }
};

host.onReady((next) => {
  applyHostReady(next, document.documentElement);
  void load();
});
