import sharp from 'sharp';
import { statSync } from 'node:fs';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { availableParallelism } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { imageVariantPath, imageVariants, type ImageVariant } from '../build/gallery.ts';

const ASSETS_DIR = path.join(process.cwd(), 'public/assets');
const imageExtensions = new Set(['.png', '.jpg', '.jpeg', '.gif', '.webp']);

// Changing the sizes or encoder settings refreshes images from earlier builds.
const settingsChanged = Math.max(...['./generate-thumbs.ts', '../build/gallery.ts']
    .map(file => statSync(fileURLToPath(new URL(file, import.meta.url))).mtimeMs));

// Top-level images are icons and backgrounds, which pages use directly.
async function findImages(directory: string): Promise<string[]> {
    const images: string[] = [];
    for (const entry of await readdir(directory, { withFileTypes: true })) {
        const fullPath = path.join(directory, entry.name);
        if (entry.isDirectory()) {
            if (entry.name === 'thumbs' || entry.name === 'icons') continue;
            images.push(...await findImages(fullPath));
        } else if (directory !== ASSETS_DIR && imageExtensions.has(path.extname(entry.name).toLowerCase())) {
            images.push(fullPath);
        }
    }
    return images;
}

async function generate(source: string, variant: ImageVariant): Promise<boolean> {
    const asset = `assets/${path.relative(ASSETS_DIR, source).split(path.sep).join('/')}`;
    const destination = path.resolve('public', imageVariantPath(asset, variant));
    const newest = Math.max(statSync(source).mtimeMs, settingsChanged);
    if ((statSync(destination, { throwIfNoEntry: false })?.mtimeMs ?? -1) >= newest) return false;

    await mkdir(path.dirname(destination), { recursive: true });
    const { width, height } = imageVariants[variant];
    // Only the gallery preview plays an animation. Smaller sizes show its first frame.
    const animated = variant === 'preview' && /\.gif$/i.test(source);
    const output = await sharp(source, { animated })
        .resize({ width, height, fit: 'inside', withoutEnlargement: true })
        .webp(animated ? { quality: 65, effort: 4 } : { quality: 80, effort: 6, smartSubsample: true })
        .toBuffer();
    // Re-encoding a small WebP at the same size can add bytes and lose detail.
    const original = /\.webp$/i.test(source) ? await readFile(source) : undefined;
    await writeFile(destination, original && original.length <= output.length ? original : output);
    return true;
}

async function generateThumbs() {
    const images = await findImages(ASSETS_DIR);
    console.log(`Found ${images.length} images to check.`);

    const queue = images.flatMap(source =>
        (Object.keys(imageVariants) as ImageVariant[]).map(variant => ({ source, variant })));
    const total = queue.length;
    let generatedCount = 0;
    const failures: string[] = [];

    async function work() {
        for (let job = queue.shift(); job; job = queue.shift()) {
            const name = `${path.relative(ASSETS_DIR, job.source)} (${job.variant})`;
            try {
                if (await generate(job.source, job.variant)) generatedCount++;
            } catch (err) {
                console.error(`Error generating ${name}:`, err);
                failures.push(name);
            }
        }
    }

    await Promise.all(Array.from({ length: availableParallelism() }, work));
    console.log(`Generated ${generatedCount} of ${total} thumbnails and gallery previews.`);
    if (failures.length > 0) {
        throw new Error(`Could not process ${failures.length} image(s).`);
    }
}

await generateThumbs();
