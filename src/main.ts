import './style.css';
import { startRibbon } from './ribbon.ts';
import { startStrip } from './strip.ts';

const stage = document.querySelector<HTMLElement>('.stage')!;
const showStill = () => stage.classList.add('is-still');

startRibbon(stage.querySelector('canvas')!, `${import.meta.env.BASE_URL}scene.bin`, showStill)
  .catch((reason) => {
    console.info('Showing the still picture instead of the 3D scene:', reason);
    showStill();
  });

startStrip(document.querySelector<HTMLElement>('.strip')!);

const copy = document.querySelector<HTMLButtonElement>('.copy')!;
copy.hidden = false;
copy.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(copy.dataset.email!);
    copy.textContent = 'Address copied';
  } catch {
    copy.textContent = 'Select the address above to copy it';
  }
  setTimeout(() => { copy.textContent = 'Copy address'; }, 2500);
});
