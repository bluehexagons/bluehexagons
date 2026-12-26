import { ImageScrollerElement } from './elements/ImageScroller';
import { createYouTubePlayer, youtubeVideo } from './youtube';

const dialog = document.querySelector<HTMLDialogElement>('.trailer-player')!;
const title = dialog.querySelector('h2')!;
const external = dialog.querySelector('a')!;
const archive = document.querySelector<HTMLDetailsElement>('.archive')!;
const gallery = archive.querySelector('image-scroller');

// Keep the archived trailer from playing behind the new one or inside a closed section.
archive.addEventListener('toggle', () => {
  if (!archive.open && gallery instanceof ImageScrollerElement) gallery.stopPlayer();
});

if (typeof dialog.showModal === 'function') {
  for (const link of document.querySelectorAll<HTMLAnchorElement>('.trailer')) {
    const video = youtubeVideo(link.href);
    if (!video) continue;
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', event => {
      if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      if (gallery instanceof ImageScrollerElement) gallery.stopPlayer();
      title.textContent = link.querySelector('strong')!.textContent;
      external.href = link.href;
      dialog.classList.toggle('vertical', link.pathname.startsWith('/shorts/'));
      dialog.querySelector('iframe')?.remove();
      dialog.append(createYouTubePlayer(video, title.textContent));
      dialog.showModal();
    });
  }
  dialog.addEventListener('close', () => {
    if (!dialog.open) dialog.querySelector('iframe')?.remove();
  });
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  window.addEventListener('pagehide', () => dialog.close());
}
