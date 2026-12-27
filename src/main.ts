import './style.css';
import { startDelivery } from './delivery.ts';
import { startRibbon } from './ribbon.ts';

const stage = document.querySelector<HTMLElement>('.stage')!;
const showStill = () => stage.classList.add('is-still');

startRibbon(stage.querySelector('canvas')!, `${import.meta.env.BASE_URL}scene.bin`, showStill)
  .catch((reason) => {
    console.info('Showing the still picture instead of the 3D scene:', reason);
    showStill();
  });

startDelivery(document.querySelector<HTMLElement>('.delivery')!);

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
