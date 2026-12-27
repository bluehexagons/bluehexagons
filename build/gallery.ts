// WebP copies written by scripts/generate-thumbs.ts. Each fits inside its box
// without enlarging, and keeps the whole frame. Landscape originals at least as
// wide as a box produce exactly that width, which `imageSources` relies on.
export const imageVariants = {
  thumb: { width: 300, height: 210 },
  small: { width: 640, height: 480 },
  preview: { width: 1080, height: 720 },
};

export type ImageVariant = keyof typeof imageVariants;

// Keep the original extension to distinguish same-named JPEGs and PNGs.
export function imageVariantPath(path: string, variant: ImageVariant): string {
  if (!/^assets\/.+\/.+\.(?:png|jpe?g|gif|webp)$/i.test(path)) throw new Error(`No generated sizes for ${path}`);
  return `${path.replace(/^assets\//, 'assets/thumbs/')}.${variant}.webp`;
}

/** Attributes for a responsive image. The largest size is the fallback. */
export function imageSources(path: string, sizes: string, variants: ImageVariant[]): string {
  const url = (variant: ImageVariant) => `/${encodeURI(imageVariantPath(path, variant))}`;
  return `src="${url(variants.at(-1)!)}" srcset="${variants.map(variant => `${url(variant)} ${imageVariants[variant].width}w`).join(', ')}" sizes="${sizes}"`;
}
