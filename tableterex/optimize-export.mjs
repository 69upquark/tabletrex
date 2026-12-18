import { readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const root = path.resolve('out/images');
const files = await readdir(root, { recursive: true });
let count = 0;
let saved = 0;
async function optimize() {
  while (files.length) {
    const name = files.pop();
    if (!/\.(webp|png|jpe?g)$/i.test(name)) continue;
    const file = path.join(root, name);
    const source = await readFile(file);
    if (source.length < 350000) continue;
    const image = sharp(source).autoOrient().resize(1600, 1600, {
      fit: 'inside', withoutEnlargement: true,
    });
    const result = await (/\.webp$/i.test(name)
      ? image.webp({ quality: 82, effort: 4 })
      : /\.png$/i.test(name)
        ? image.png({ palette: true, effort: 3 })
        : image.jpeg({ quality: 86, mozjpeg: true })).toBuffer();
    if (result.length >= source.length) continue;
    await writeFile(file, result);
    count++;
    saved += source.length - result.length;
  }
}
await Promise.all([optimize(), optimize(), optimize()]);
console.log(`Optimized ${count} exported images, saved ${(saved / 1048576).toFixed(1)} MiB`);
