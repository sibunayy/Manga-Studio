// Fetches the lesson reference photos listed in refs-manifest.json from Wikimedia Commons,
// checks each licence, shrinks to WebP into public/refs/ and writes src/lesson/photos.generated.json
// with the credit line each image must show. Usage: npm i --no-save sharp && node scripts/fetch-refs.mjs
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import sharp from 'sharp';

const API = 'https://commons.wikimedia.org/w/api.php';
const UA = 'MangaStudioLessonRefs/1.0 (https://github.com/sibunayy/Manga-Studio)';
const OK = /^(public domain|no restrictions|pd\b|cc0|cc by \d)/i; // no share-alike, no non-commercial

const strip = (h = '') => h.replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/\s+/g, ' ').trim();
const manifest = JSON.parse(await readFile(new URL('./refs-manifest.json', import.meta.url), 'utf8'));
await mkdir('public/refs', { recursive: true });
const out = {};
for (const m of manifest) {
  const title = `File:${m.file}`;
  const q = new URLSearchParams({ action: 'query', format: 'json', formatversion: '2', titles: title, prop: 'imageinfo', iiprop: 'url|extmetadata|size', iiurlwidth: String(m.width), iiextmetadatafilter: 'LicenseShortName|LicenseUrl|Artist|Credit' });
  const j = await (await fetch(`${API}?${q}`, { headers: { 'user-agent': UA } })).json();
  const info = j.query.pages[0].imageinfo?.[0];
  if (!info) throw new Error(`${m.id}: not found: ${m.file}`);
  const x = info.extmetadata;
  const licence = strip(x.LicenseShortName?.value);
  if (!OK.test(licence)) throw new Error(`${m.id}: licence "${licence}" not allowed`);
  const res = await fetch(info.thumburl, { headers: { 'user-agent': UA } });
  if (!res.ok) throw new Error(`${m.id}: download ${res.status}`);
  const { data, info: oi } = await sharp(Buffer.from(await res.arrayBuffer())).resize({ width: m.width, withoutEnlargement: true }).webp({ quality: 74, effort: 6 }).toBuffer({ resolveWithObject: true });
  await writeFile(`public/refs/${m.id}.webp`, data);
  out[m.id] = {
    width: oi.width, height: oi.height, licence, licenceUrl: strip(x.LicenseUrl?.value) || undefined,
    author: m.author || strip(x.Artist?.value).slice(0, 160) || "Unknown", credit: strip(x.Credit?.value).slice(0, 160),
    title: m.file, page: `https://commons.wikimedia.org/wiki/${encodeURIComponent(title.replace(/ /g, '_'))}`,
  };
  console.log(m.id, oi.width + 'x' + oi.height, Math.round(data.length / 1024) + ' KB', licence, '|', out[m.id].author);
}
await writeFile('src/lesson/photos.generated.json', JSON.stringify(out, null, 2) + '\n');
