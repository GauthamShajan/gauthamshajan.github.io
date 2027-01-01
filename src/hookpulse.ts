import { startDelivery } from './delivery.ts';
import { startViewer } from './viewer.ts';

startDelivery(document.querySelector<HTMLElement>('.delivery')!);
startViewer(document.querySelectorAll<HTMLAnchorElement>('.screens a'));
