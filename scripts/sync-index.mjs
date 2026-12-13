import fs from 'node:fs';
import path from 'node:path';

const CHAR_ROOT = path.resolve('src/data/characters');
const INDEX_PATH = path.join(CHAR_ROOT, '_index.json');

const ELEMENT_ORDER = ['Pyro', 'Hydro', 'Cryo', 'Electro', 'Dendro', 'Anemo', 'Geo'];

function walkJsonFiles(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkJsonFiles(fullPath));
    } else if (entry.isFile() && entry.name.endsWith('.json') && !entry.name.startsWith('_')) {
      results.push(fullPath);
    }
  }
  return results;
}

const files = walkJsonFiles(CHAR_ROOT);
const entries = files.map((filePath) => {
  const relPath = path.relative(CHAR_ROOT, filePath).replace(/\\/g, '/');
  const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  return {
    id: data.id,
    name: data.name,
    rarity: data.rarity,
    element: data.element,
    weaponType: data.weaponType,
    role: data.role,
    path: relPath,
    isTraveler: relPath.startsWith('traveler/'),
  };
});

entries.sort((a, b) => {
  if (a.isTraveler !== b.isTraveler) return a.isTraveler ? 1 : -1;
  if (!a.isTraveler) {
    const elDiff = ELEMENT_ORDER.indexOf(a.element) - ELEMENT_ORDER.indexOf(b.element);
    if (elDiff !== 0) return elDiff;
  }
  if (b.rarity !== a.rarity) return b.rarity - a.rarity;
  return a.name.localeCompare(b.name, 'en');
});

const byElement = {};
for (const el of ELEMENT_ORDER) {
  byElement[el] = 0;
}
byElement['Traveler (All Elements)'] = 0;

for (const entry of entries) {
  const key = entry.isTraveler ? 'Traveler (All Elements)' : entry.element;
  byElement[key] = (byElement[key] || 0) + 1;
}

const output = {
  totalCount: entries.length,
  byElement,
  characters: entries.map(({ isTraveler: _unused, ...rest }) => rest),
};

fs.writeFileSync(INDEX_PATH, JSON.stringify(output, null, 2) + '\n', 'utf8');
console.log(`Synced _index.json with ${entries.length} characters.`);
