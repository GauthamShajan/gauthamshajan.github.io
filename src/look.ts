/**
 * The two switches in the page header: dark or light, and the color blocks.
 * A small script in each page's <head> applies the saved choice before the first paint.
 */
const page = document.documentElement;
const themeColor = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')!;

function connect(selector: string, name: 'theme' | 'blocks', value: string) {
  const button = document.querySelector<HTMLButtonElement>(selector)!;

  const show = (on: boolean) => {
    if (on) page.dataset[name] = value;
    else delete page.dataset[name];
    button.setAttribute('aria-pressed', String(on));
    themeColor.content = page.dataset.theme === 'light' ? '#ffffff' : '#000000';
  };
  show(page.dataset[name] === value);

  button.addEventListener('click', () => {
    const on = page.dataset[name] !== value;
    show(on);
    // Without storage the switch still works, for this page only.
    try { localStorage.setItem(name, on ? value : ''); } catch { /* storage is blocked */ }
  });
  // The back button can bring back a page from before the last change.
  addEventListener('pageshow', (event) => {
    if (!event.persisted) return;
    try { show(localStorage.getItem(name) === value); } catch { /* storage is blocked */ }
  });
}

connect('.look .theme', 'theme', 'light');
connect('.look .blocks', 'blocks', 'on');
document.querySelector<HTMLElement>('.look')!.hidden = false;
