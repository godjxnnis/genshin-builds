// Generates src/data/farming.json from genshin-db (MIT, github.com/theBowja/genshin-db).
// Also downloads missing material icons into public/images/materials/.
// genshin-db is ~180 MB, so it is not a project dependency: npm i --no-save genshin-db@5.2.18
import fs from 'node:fs';
import sharp from 'sharp';
import { sumCosts } from '../src/lib/farming.ts';

let db;
try {
  db = (await import('genshin-db')).default;
} catch {
  console.error('genshin-db is not installed. Run: npm i --no-save genshin-db@5.2.18');
  process.exit(1);
}

const index = JSON.parse(fs.readFileSync('src/data/characters/_index.json', 'utf8'));
const out = {};
const iconOf = (name) => db.materials(name).images.filename_icon;
// Stable sort by the game's own item order groups tiers of one material together.
const byRank = (items) => items
  .sort((a, b) => (db.materials(a.name)?.sortRank ?? 0) - (db.materials(b.name)?.sortRank ?? 0))
  .map((i) => ({ ...i, icon: iconOf(i.name) }));
const problems = [];

for (const { id, name } of index.characters) {
  const traveler = id.startsWith('traveler_');
  // All Traveler elements share one ascension; talents differ per element.
  const char = db.characters(traveler ? 'Aether' : name);
  const talents = db.talents(name);
  if (!char?.costs || !talents?.costs || (!traveler && char.name !== name) || talents.name !== name) {
    problems.push(`${id} (${name})`);
    continue;
  }
  const talentSteps = Object.values(talents.costs);
  const books = new Map();
  for (const { name: item } of talentSteps.flat()) {
    const m = db.materials(item);
    if (!m?.daysOfWeek?.length) continue;
    const series = item.replace(/^(Teachings of( the)?|Guide to( the)?|Philosophies of( the)?) /, '');
    books.set(series, { series, domain: m.dropDomainName, days: m.daysOfWeek });
  }
  out[id] = {
    ascension: byRank(sumCosts(Object.values(char.costs))),
    talent: byRank(sumCosts(talentSteps)),
    books: [...books.values()],
  };
}

if (problems.length) {
  console.error(`Not found in genshin-db: ${problems.join(', ')}`);
  process.exit(1);
}
fs.writeFileSync('src/data/farming.json', JSON.stringify(out, null, 2) + '\n');
console.log(`Wrote farming data for ${Object.keys(out).length} characters.`);

// Enka documents enka.network/ui/<icon>.png for public use; Project Amber has the newer items.
const ICON_SOURCES = ['https://enka.network/ui/', 'https://gi.yatta.moe/assets/UI/'];
const ICON_DIR = 'public/images/materials';
fs.mkdirSync(ICON_DIR, { recursive: true });
const icons = new Set([iconOf("Hero's Wit")]);
for (const c of Object.values(out)) for (const i of [...c.ascension, ...c.talent]) icons.add(i.icon);
const failed = [];
let downloaded = 0;
for (const icon of icons) {
  const file = `${ICON_DIR}/${icon}.webp`;
  if (fs.existsSync(file)) continue;
  let res;
  for (const base of ICON_SOURCES) {
    res = await fetch(`${base}${icon}.png`);
    if (res.ok) break;
  }
  if (!res.ok) { failed.push(icon); continue; }
  await sharp(Buffer.from(await res.arrayBuffer())).resize(64, 64, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).webp({ quality: 85 }).toFile(file);
  downloaded++;
}
if (failed.length) {
  console.error(`No icon found for: ${failed.join(', ')}`);
  process.exit(1);
}
console.log(`Material icons: ${icons.size} total, ${downloaded} downloaded.`);
