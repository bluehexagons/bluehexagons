// Keep the original extension to distinguish same-named JPEGs and PNGs.
// WebP screenshots are already small and GIFs need their original animation.
export function galleryPreviewPath(path: string): string | undefined {
  if (!/^assets\/.+\/.+\.(?:png|jpe?g)$/i.test(path)) return;
  return path.replace(/^assets\//, 'assets/thumbs/') + '.preview.webp';
}
