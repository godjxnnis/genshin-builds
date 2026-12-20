import fs from 'node:fs';
import path from 'node:path';

const CHAR_ROOT = path.resolve('src/data/characters');
const PUBLIC_IMG = path.resolve('public/images');
const INDEX_PATH = path.join(CHAR_ROOT, '_index.json');

function normalizeName(value) {
  return String(value)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[_-]\d{4,6}$/, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function stripParentheticals(value) {
  return String(value).replace(/\s*\([^)]*\)/g, '').trim();
}

const CHARACTER_ALIASES = {
  kazuha: ['kaedehara-kazuha'],
  'kaedehara-kazuha': ['kazuha'],
  ayaka: ['kamisato-ayaka'],
  'kamisato-ayaka': ['ayaka'],
  ayato: ['kamisato-ayato'],
  'kamisato-ayato': ['ayato'],
  raiden: ['raiden-shogun'],
  'raiden-shogun': ['raiden'],
  kokomi: ['sangonomiya-kokomi'],
  'sangonomiya-kokomi': ['kokomi'],
  'dendro-traveler': ['traveler-dendro', 'aether-dendro', 'lumine-dendro', 'traveler'],
  'anemo-traveler': ['traveler-anemo', 'aether-anemo', 'lumine-anemo', 'traveler'],
  'geo-traveler': ['traveler-geo', 'aether-geo', 'lumine-geo', 'traveler'],
  'electro-traveler': ['traveler-electro', 'aether-electro', 'lumine-electro', 'traveler'],
  'hydro-traveler': ['traveler-hydro', 'aether-hydro', 'lumine-hydro', 'traveler'],
  'pyro-traveler': ['traveler-pyro', 'aether-pyro', 'lumine-pyro', 'traveler'],
};

const GENERIC_ARTIFACT_KEYS = new Set(['atk', 'em', 'er', 'hp', 'def', 'atk-em', '2pc-atk-em']);

function buildMap(folder) {
  const map = {};
  const dir = path.join(PUBLIC_IMG, folder);
  for (const file of fs.readdirSync(dir)) {
    if (!file.toLowerCase().endsWith('.webp')) continue;
    const key = normalizeName(file.replace(/\.webp$/i, ''));
    if (key && !map[key]) map[key] = file;
  }
  return map;
}

function resolveFromMap(map, rawName, aliases) {
  for (const candidate of [rawName, stripParentheticals(rawName)]) {
    const key = normalizeName(candidate);
    if (!key) continue;
    if (map[key]) return map[key];
    for (const alias of aliases?.[key] ?? []) {
      const ak = normalizeName(alias);
      if (ak && map[ak]) return map[ak];
    }
    const partial = Object.keys(map).find((mk) => mk.endsWith(`-${key}`) || mk.startsWith(`${key}-`));
    if (partial) return map[partial];
  }
  return undefined;
}

function walkJsonFiles(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) results.push(...walkJsonFiles(fullPath));
    else if (entry.isFile() && entry.name.endsWith('.json') && !entry.name.startsWith('_')) {
      results.push(fullPath);
    }
  }
  return results;
}

const charMap = buildMap('characters');
const weaponMap = buildMap('weapons');
const artifactMap = buildMap('artifacts');
const elementMap = buildMap('elements');
const weaponTypeMap = buildMap('weapon-types');

const files = walkJsonFiles(CHAR_ROOT);
const errors = [];
const warnings = [];
const seenIds = new Set();
const diskPaths = new Set();

for (const file of files) {
  const rel = path.relative(CHAR_ROOT, file).replace(/\\/g, '/');
  diskPaths.add(rel);
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));

  if (!data.id || !data.name || ![4, 5].includes(data.rarity) || !data.element || !data.weaponType) {
    errors.push(`${rel}: missing required metadata`);
  }
  if (seenIds.has(data.id)) {
    errors.push(`${rel}: duplicate id "${data.id}"`);
  }
  seenIds.add(data.id);

  if (!resolveFromMap(charMap, data.name || data.id, CHARACTER_ALIASES)) {
    errors.push(`${rel}: missing character icon for "${data.name}"`);
  }
  if (!resolveFromMap(elementMap, data.element)) {
    errors.push(`${rel}: missing element icon for "${data.element}"`);
  }
  if (!resolveFromMap(weaponTypeMap, data.weaponType)) {
    errors.push(`${rel}: missing weaponType icon for "${data.weaponType}"`);
  }

  const TALENT_KEYS = ['normal', 'skill', 'burst'];
  for (const key of TALENT_KEYS) {
    const icon = data.talents?.[key]?.icon;
    if (icon && !fs.existsSync(path.join(PUBLIC_IMG, 'talents', icon))) {
      errors.push(`${rel}: missing talent icon "${icon}"`);
    }
  }
  for (const group of data.talentOrder ?? []) {
    if (!Array.isArray(group) || group.some((k) => !TALENT_KEYS.includes(k))) {
      errors.push(`${rel}: invalid talentOrder group ${JSON.stringify(group)}`);
    }
  }

  for (const weapon of data.weapons ?? []) {
    for (const part of stripParentheticals(weapon.name || '').split('/').map((s) => s.trim()).filter(Boolean)) {
      if (!resolveFromMap(weaponMap, part)) {
        errors.push(`${rel}: missing weapon icon for "${part}" (raw: "${weapon.name}")`);
      }
    }
  }

  for (const setItem of data.artifacts?.sets ?? []) {
    const parts = stripParentheticals(setItem.pieces || '')
      .split('/')
      .flatMap((s) => s.split('+'))
      .map((s) => s.replace(/^\s*\d+\s*(?:x|pc)\s*/i, '').trim())
      .filter(Boolean);

    for (const part of parts) {
      const key = normalizeName(part);
      if (!key || GENERIC_ARTIFACT_KEYS.has(key)) continue;
      if (!resolveFromMap(artifactMap, part)) {
        errors.push(`${rel}: missing artifact icon for "${part}" (raw: "${setItem.pieces}")`);
      }
    }
  }
}

const indexData = JSON.parse(fs.readFileSync(INDEX_PATH, 'utf8'));
const indexPaths = new Set((indexData.characters ?? []).map((c) => c.path));
if (indexData.totalCount !== files.length) {
  errors.push(`_index.json totalCount (${indexData.totalCount}) !== file count (${files.length})`);
}
for (const p of diskPaths) {
  if (!indexPaths.has(p)) errors.push(`_index.json missing "${p}"`);
}
for (const p of indexPaths) {
  if (!diskPaths.has(p)) errors.push(`_index.json has stale path "${p}"`);
}

const REACTIONS_PATH = path.resolve('src/data/reactions.json');
if (fs.existsSync(REACTIONS_PATH)) {
  const reactions = JSON.parse(fs.readFileSync(REACTIONS_PATH, 'utf8'));
  const validTiers = new Set(['meta', 'reworked']);
  for (const reaction of reactions) {
    if (!reaction.id || !reaction.title || !Array.isArray(reaction.teams) || reaction.teams.length === 0) {
      errors.push(`reactions.json: invalid reaction entry "${reaction.id || 'unknown'}"`);
      continue;
    }
    for (const el of reaction.elements ?? []) {
      if (!resolveFromMap(elementMap, el)) {
        errors.push(`reactions.json (${reaction.id}): missing element icon for "${el}"`);
      }
    }
    for (const team of reaction.teams) {
      if (!validTiers.has(team.tier)) {
        errors.push(`reactions.json (${reaction.id} / ${team.name}): invalid tier "${team.tier}"`);
      }
      if (!Array.isArray(team.members) || team.members.length !== 4) {
        errors.push(`reactions.json (${reaction.id} / ${team.name}): expected 4 team members`);
      }
      for (const member of team.members ?? []) {
        if (!resolveFromMap(charMap, member, CHARACTER_ALIASES)) {
          errors.push(`reactions.json (${reaction.id} / ${team.name}): missing character icon for "${member}"`);
        }
      }
    }
  }
}

if (warnings.length) {
  console.warn('Warnings:\n' + warnings.map((w) => `  - ${w}`).join('\n'));
}
if (errors.length) {
  console.error('Errors:\n' + errors.map((e) => `  - ${e}`).join('\n'));
  process.exit(1);
}

console.log(`Verified ${files.length} character JSONs, _index.json, and all icon mappings cleanly.`);
