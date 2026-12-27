/** A small simulation of HookPulse's retry logic. Nothing leaves the page. */

type State = 'pending' | 'in-flight' | 'backoff' | 'delivered' | 'dead-letter';

const LABEL: Record<State, string> = {
  pending: 'Pending',
  'in-flight': 'In flight',
  backoff: 'Backoff',
  delivered: 'Delivered',
  'dead-letter': 'Dead letter',
};
const EVENTS = ['order.paid', 'device.online', 'invoice.sent', 'sensor.alert', 'refund.created'];
const MAX_ATTEMPTS = 5;
const MAX_ROWS = 4;
const FIRST_RETRY_MS = 700;

export function startDelivery(root: HTMLElement) {
  const list = root.querySelector<HTMLElement>('.events')!;
  const send = root.querySelector<HTMLButtonElement>('.send')!;
  const online = root.querySelector<HTMLInputElement>('.online')!;
  const status = root.querySelector<HTMLElement>('.status')!;
  let next = 0;

  function addEvent(settled = false) {
    const name = EVENTS[next % EVENTS.length];
    next++;
    const row = document.createElement('li');
    const title = document.createElement('span');
    const badge = document.createElement('strong');
    const detail = document.createElement('span');
    const wait = document.createElement('i');
    title.textContent = name;
    detail.className = 'detail';
    row.append(title, badge, detail, wait);
    list.prepend(row);
    while (list.children.length > MAX_ROWS) list.lastElementChild!.remove();

    let attempts = 0;
    const show = (state: State, text: string) => {
      row.dataset.state = state;
      badge.textContent = LABEL[state];
      detail.textContent = text;
    };
    // Rows pushed off the list stop here, so old timers never pile up.
    const later = (run: () => void, ms: number) =>
      setTimeout(() => { if (row.isConnected) run(); }, ms);

    const attempt = () => {
      attempts++;
      show('in-flight', `Attempt ${attempts} of ${MAX_ATTEMPTS}`);
      later(() => {
        if (online.checked) {
          show('delivered', attempts === 1 ? 'First try' : `After ${attempts} attempts`);
          status.textContent = `${name} delivered`;
        } else if (attempts === MAX_ATTEMPTS) {
          show('dead-letter', `Gave up after ${attempts} attempts`);
          status.textContent = `${name} moved to dead letter`;
        } else {
          const ms = FIRST_RETRY_MS * 2 ** (attempts - 1) * (0.8 + Math.random() * 0.4);
          show('backoff', `Retry in ${(ms / 1000).toFixed(1)} s`);
          wait.style.animationDuration = `${ms}ms`;
          later(attempt, ms);
        }
      }, 450);
    };

    if (settled) show('delivered', 'First try');
    else {
      show('pending', 'Queued');
      later(attempt, 350);
    }
  }

  for (let i = 0; i < 3; i++) addEvent(true);
  send.addEventListener('click', () => addEvent());
  root.hidden = false;
}
