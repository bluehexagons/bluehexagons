import { existsSync } from 'node:fs';
import { copyFile, mkdir, mkdtemp, readdir, rename, rm, writeFile } from 'node:fs/promises';
import { availableParallelism, homedir } from 'node:os';
import path from 'node:path';
import { encodeImage, generatedImages, iconPath, imageVariantPath, imageVariants, logoPath, type ImageVariant } from '../build/gallery.ts';

const PUBLIC_DIR = path.resolve(import.meta.dirname, '../public');
const ASSETS_DIR = path.join(PUBLIC_DIR, 'assets');
const OUTPUT_DIR = path.join(PUBLIC_DIR, generatedImages);
// Fresh checkouts, including each deployment, reuse images encoded before.
const CACHE_DIR = path.join(process.env.XDG_CACHE_HOME || path.join(homedir(), '.cache'), 'bluehexagons/images');
const imageExtensions = new Set(['.png', '.jpg', '.jpeg', '.gif', '.webp']);

// Top-level images are icons and backgrounds, which pages use directly.
async function findImages(directory: string): Promise<string[]> {
    const images: string[] = [];
    for (const entry of await readdir(directory, { withFileTypes: true })) {
        const fullPath = path.join(directory, entry.name);
        if (entry.isDirectory()) {
            // Older checkouts may still have generated files in thumbs/.
            if (entry.name === 'thumbs' || entry.name === 'icons') continue;
            images.push(...await findImages(fullPath));
        } else if (directory !== ASSETS_DIR && imageExtensions.has(path.extname(entry.name).toLowerCase())) {
            images.push(`assets/${path.relative(ASSETS_DIR, fullPath).split(path.sep).join('/')}`);
        }
    }
    return images;
}

// An existing name counts as finished, so a file must appear complete or not at all.
async function publish(destination: string, temporary: string, write: (temporary: string) => Promise<void>) {
    await mkdir(path.dirname(destination), { recursive: true });
    await mkdir(path.dirname(temporary), { recursive: true });
    try {
        await write(temporary);
        await rename(temporary, destination);
    } finally {
        await rm(temporary, { force: true });
    }
}

type Result = 'kept' | 'cached' | 'encoded';

async function generate(asset: string, variant: ImageVariant, generated: string, staging: string): Promise<Result> {
    const destination = path.join(PUBLIC_DIR, generated);
    if (existsSync(destination)) return 'kept';
    const cached = path.join(CACHE_DIR, path.relative(OUTPUT_DIR, destination));
    const temporary = path.join(staging, generated);
    if (existsSync(cached)) {
        await publish(destination, temporary, file => copyFile(cached, file));
        return 'cached';
    }
    const output = await encodeImage(path.join(PUBLIC_DIR, asset), variant);
    await publish(destination, temporary, file => writeFile(file, output));
    // The cache only saves time. A build account may not have a writable home.
    await publish(cached, `${cached}.${process.pid}.tmp`, file => writeFile(file, output)).catch(() => {});
    return 'encoded';
}

async function generateThumbs(staging: string) {
    const images = await findImages(ASSETS_DIR);
    console.log(`Found ${images.length} images to check.`);

    const queue = images.flatMap(asset => (Object.keys(imageVariants) as ImageVariant[])
        .map(variant => ({ asset, variant, generated: imageVariantPath(asset, variant) })));
    const current = new Set([logoPath(), ...queue.map(job => job.generated)]);
    const counts: Record<Result, number> = { kept: 0, cached: 0, encoded: 0 };
    const failures: string[] = [];

    async function work() {
        for (let job = queue.shift(); job; job = queue.shift()) {
            try {
                counts[await generate(job.asset, job.variant, job.generated, staging)]++;
            } catch (err) {
                console.error(`Error generating ${job.generated}:`, err);
                failures.push(job.generated);
            }
        }
    }

    await Promise.all(Array.from({ length: availableParallelism() }, work));
    const logo = logoPath();
    await publish(path.join(PUBLIC_DIR, logo), path.join(staging, logo), file => copyFile(path.join(PUBLIC_DIR, iconPath), file));
    console.log(`Thumbnails and gallery previews: ${counts.encoded} encoded, ${counts.cached} from the cache, ${counts.kept} already here.`);
    if (failures.length > 0) {
        throw new Error(`Could not process ${failures.length} image(s).`);
    }

    // Changed images leave their previous versions behind, which the build would publish.
    for (const entry of await readdir(OUTPUT_DIR, { recursive: true, withFileTypes: true })) {
        const file = path.join(entry.parentPath, entry.name);
        if (entry.isFile() && !current.has(path.relative(PUBLIC_DIR, file).split(path.sep).join('/'))) await rm(file, { force: true });
    }
}

// Keep partial files outside public/ so neither Vite nor another generator sees them.
const staging = await mkdtemp(path.resolve(PUBLIC_DIR, '../.image-build-'));
try {
    await generateThumbs(staging);
} finally {
    await rm(staging, { recursive: true, force: true });
}
