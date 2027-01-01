/**
 * Opens a page's screenshots on top of the page, with a Close button. Without this script
 * the links open the picture file itself.
 */
export function startViewer(links: NodeListOf<HTMLAnchorElement>) {
  const viewer = document.createElement('dialog');
  viewer.className = 'viewer';
  viewer.innerHTML = `
    <div class="bar"><p></p><button class="button" type="button">Close</button></div>
    <div class="picture" tabindex="0"></div>`;
  document.body.append(viewer);
  const title = viewer.querySelector('p')!;
  const picture = viewer.querySelector('.picture')!;
  viewer.setAttribute('aria-labelledby', (title.id = 'viewer-title'));

  for (const link of links) {
    link.addEventListener('click', (event) => {
      // Leave "open in a new tab" alone.
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const small = link.querySelector('img')!;
      title.textContent = link.parentElement!.querySelector('h3')!.textContent;
      const image = new Image(Number(small.getAttribute('width')), Number(small.getAttribute('height')));
      image.src = link.href;
      image.alt = small.alt;
      picture.replaceChildren(image);
      viewer.showModal();
      picture.scrollTo(0, 0);
      // One step of history, so that the back button closes the picture and not the page.
      history.pushState({ viewer: true }, '');
    });
  }

  viewer.querySelector('button')!.addEventListener('click', () => viewer.close());
  viewer.addEventListener('close', () => { if (history.state?.viewer) history.back(); });
  addEventListener('popstate', () => { if (viewer.open) viewer.close(); });
}
