import sharp from 'sharp';
import { statSync } from 'node:fs';
import { mkdir, readdir } from 'node:fs/promises';
import path from 'node:path';
import { galleryPreviewPath } from '../build/gallery.ts';

const ASSETS_DIR = path.join(process.cwd(), 'public/assets');
const THUMBS_DIR = path.join(ASSETS_DIR, 'thumbs');
const imageExtensions = new Set(['.png', '.jpg', '.jpeg', '.gif', '.webp']);

async function findImages(directory: string): Promise<string[]> {
    const images: string[] = [];
    for (const entry of await readdir(directory, { withFileTypes: true })) {
        const fullPath = path.join(directory, entry.name);
        if (entry.isDirectory()) {
            if (entry.name === 'thumbs' || entry.name === 'icons') continue;
            images.push(...await findImages(fullPath));
            continue;
        }
        if (entry.isFile() && imageExtensions.has(path.extname(entry.name).toLowerCase())) {
            images.push(path.relative(ASSETS_DIR, fullPath));
        }
    }
    return images;
}

async function generateThumbs() {
    await mkdir(THUMBS_DIR, { recursive: true });
    const images = await findImages(ASSETS_DIR);
    console.log(`Found ${images.length} images to check.`);

    let generatedCount = 0;
    const failures: string[] = [];

    for (const imagePath of images) {
        const fullSourcePath = path.join(ASSETS_DIR, imagePath);
        const fullDestPath = path.join(THUMBS_DIR, imagePath);
        const destDir = path.dirname(fullDestPath);

        await mkdir(destDir, { recursive: true });

        try {
            const source = statSync(fullSourcePath);
            const stale = (file: string) => (statSync(file, { throwIfNoEntry: false })?.mtimeMs ?? -1) < source.mtimeMs;
            if (stale(fullDestPath)) {
                await sharp(fullSourcePath).resize({ width: 300, withoutEnlargement: true }).toFile(fullDestPath);
                generatedCount++;
            }
            const preview = galleryPreviewPath('assets/' + imagePath.split(path.sep).join('/'));
            if (preview) {
                const destination = path.resolve('public', preview);
                if (stale(destination)) {
                    await sharp(fullSourcePath)
                        .resize({ width: 1080, height: 720, fit: 'inside', withoutEnlargement: true })
                        .webp({ quality: 86 })
                        .toFile(destination);
                    generatedCount++;
                }
            }
        } catch (err) {
            console.error(`Error generating images for ${imagePath}:`, err);
            failures.push(imagePath);
        }
    }
    console.log(`Generated ${generatedCount} thumbnails and gallery previews.`);
    if (failures.length > 0) {
        throw new Error(`Could not process ${failures.length} image(s).`);
    }
}

await generateThumbs();
