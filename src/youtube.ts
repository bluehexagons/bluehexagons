// Accept only known YouTube hosts and video IDs; never embed an arbitrary link.
export function youtubeVideo(link: string | null): string | null {
  if (!link) return null;
  try {
    const url = new URL(link);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
    const host = url.hostname.replace(/^www\./, '');
    const path = url.pathname.split('/').filter(Boolean);
    const id = host === 'youtu.be' ? path[0]
      : ['youtube.com', 'm.youtube.com', 'youtube-nocookie.com'].includes(host)
        ? (path[0] === 'watch' ? url.searchParams.get('v') : ['embed', 'shorts', 'live'].includes(path[0]) ? path[1] : null)
        : null;
    return id && /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
  } catch {
    return null;
  }
}

export function createYouTubePlayer(video: string, title: string): HTMLIFrameElement {
  const player = document.createElement('iframe');
  player.title = `YouTube player: ${title}`;
  player.src = `https://www.youtube-nocookie.com/embed/${video}?playsinline=1&autoplay=1`;
  player.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
  player.allowFullscreen = true;
  player.referrerPolicy = 'strict-origin-when-cross-origin';
  return player;
}
