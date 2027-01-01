/** A button that takes you back to the top. It shows once the first screen is out of view. */
const button = document.createElement('button');
button.type = 'button';
button.className = 'up';
button.title = 'Back to top';
button.setAttribute('aria-label', 'Back to top');
button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20V4.5M5 11.5l7-7 7 7" /></svg>';
document.body.append(button);

const update = () => button.classList.toggle('is-shown', scrollY > innerHeight * 0.9);
addEventListener('scroll', update, { passive: true });
update();

button.addEventListener('click', () => {
  scrollTo({ top: 0 });
  // The button is about to hide, so the keyboard carries on from the header.
  document.querySelector<HTMLElement>('.home')!.focus({ preventScroll: true });
});
