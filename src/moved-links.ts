// Only follow links authored for relocated sections. Leave all other hashes alone.
function followBookmark() {
  let id: string;
  try {
    id = decodeURIComponent(location.hash.slice(1));
  } catch {
    return;
  }
  const link = document.getElementById(id);
  if (link instanceof HTMLAnchorElement && link.classList.contains('moved-link')) {
    location.replace(link.href);
  }
}

followBookmark();
window.addEventListener('hashchange', followBookmark);
