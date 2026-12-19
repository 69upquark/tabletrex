import fs from 'node:fs';
import path from 'node:path';

const KEY_FILE = 'public/8f4c2b9a7e1d40c59b3e6a1f2d8c4b0e.txt';
const SITEMAP_PATH = 'out/sitemap.xml';
const HOST = 'tabletrex.in';

const key = fs.readFileSync(path.resolve(KEY_FILE), 'utf8').trim();
const xml = fs.readFileSync(path.resolve(SITEMAP_PATH), 'utf8');
const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim());

console.log(`Found ${urls.length} URLs in ${SITEMAP_PATH} for IndexNow key ${key}.`);

if (process.argv.includes('--dry-run')) {
  console.log('Dry run complete. Run without --dry-run AFTER deploying out/ to https://tabletrex.in');
  process.exit(0);
}

const payload = {
  host: HOST,
  key,
  keyLocation: `https://${HOST}/${key}.txt`,
  urlList: urls,
};

const res = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify(payload),
});

console.log(`IndexNow response: HTTP ${res.status} ${res.statusText}`);
if (!res.ok) {
  console.error(await res.text());
  process.exit(1);
}
