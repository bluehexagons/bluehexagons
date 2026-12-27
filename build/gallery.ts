import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import sharp from 'sharp';

const publicRoot = resolve(import.meta.dirname, '../public');

/** Everything here is written by scripts/generate-thumbs.ts and cached by browsers for a year. */
export const generatedImages = '_immutable/images/';

// Each WebP copy fits inside its box without enlarging, and keeps the whole
// frame. Landscape originals at least as wide as a box produce exactly that
// width, which `imageSources` relies on.
export const imageVariants = {
  thumb: { width: 300, height: 210 },
  small: { width: 640, height: 480 },
  preview: { width: 1080, height: 720 },
};

export type ImageVariant = keyof typeof imageVariants;

export function imageEncoding(path: string, variant: ImageVariant) {
  // Only the gallery preview plays an animation. Smaller sizes show its first frame.
  const animated = variant === 'preview' && /\.gif$/i.test(path);
  return {
    ...imageVariants[variant],
    animated,
    webp: animated ? { quality: 65, effort: 4 } : { quality: 80, effort: 6, smartSubsample: true },
  };
}

const sourceHashes = new Map<string, string>();

// Name a file after everything that decides its contents, so that a changed
// image, size, or encoder gets a new address and a cached copy is never stale.
function fingerprint(path: string, recipe = ''): string {
  let source = sourceHashes.get(path);
  if (!source) {
    source = createHash('sha256').update(readFileSync(resolve(publicRoot, path))).digest('hex');
    sourceHashes.set(path, source);
  }
  return createHash('sha256').update(source).update(recipe).digest('hex').slice(0, 12);
}

// Keep the original extension to distinguish same-named JPEGs and PNGs.
export function imageVariantPath(path: string, variant: ImageVariant): string {
  if (!/^assets\/.+\/.+\.(?:png|jpe?g|gif|webp)$/i.test(path)) throw new Error(`No generated sizes for ${path}`);
  const recipe = JSON.stringify([imageEncoding(path, variant), sharp.versions.vips, sharp.versions.webp]);
  return `${path.replace(/^assets\//, generatedImages)}.${variant}-${fingerprint(path, recipe)}.webp`;
}

export const iconPath = 'assets/icon.png';

/** The logo beside the navigation. Browser icons keep the fixed address. */
export function logoPath(): string {
  return `${generatedImages}icon-${fingerprint(iconPath)}.png`;
}

/** Attributes for a responsive image. The largest size is the fallback. */
export function imageSources(path: string, sizes: string, variants: ImageVariant[]): string {
  const url = (variant: ImageVariant) => `/${encodeURI(imageVariantPath(path, variant))}`;
  return `src="${url(variants.at(-1)!)}" srcset="${variants.map(variant => `${url(variant)} ${imageVariants[variant].width}w`).join(', ')}" sizes="${sizes}"`;
}
