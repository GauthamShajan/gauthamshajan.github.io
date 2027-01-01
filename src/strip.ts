/** Enough copies of a list to fill a 4K screen while one of them scrolls out of view. */
const COPIES = 5;

/** Turns the plain lists of logos into two rows that scroll in an endless loop. */
export function startStrip(root: HTMLElement) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const button = root.querySelector<HTMLButtonElement>('.pause')!;

  for (const list of root.querySelectorAll('ul')) {
    const row = document.createElement('div');
    row.className = 'row';
    list.replaceWith(row);
    row.style.setProperty('--copies', String(COPIES));
    row.append(list);
    // Every copy looks the same, so the jump back to the start can't be seen.
    for (let i = 1; i < COPIES; i++) {
      const copy = list.cloneNode(true) as HTMLElement;
      copy.setAttribute('aria-hidden', 'true');
      row.append(copy);
    }
  }

  // People who ask for less motion get the plain, wrapped lists.
  const update = () => {
    root.classList.toggle('is-moving', !calm.matches);
    button.hidden = calm.matches;
  };
  update();
  calm.addEventListener('change', update);

  button.addEventListener('click', () => {
    button.textContent = root.classList.toggle('is-paused') ? 'Play' : 'Pause';
  });
}
