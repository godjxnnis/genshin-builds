export function normalizeName(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    // Optionale ID am Ende wie "_15044" oder "-15044" entfernen
    .replace(/[_-]\d{4,6}$/, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function withBase(path: string): string {
  const base = import.meta.env.BASE_URL.endsWith('/')
    ? import.meta.env.BASE_URL
    : `${import.meta.env.BASE_URL}/`;
  return `${base}${path.replace(/^\/+/, '')}`;
}

type IconMap = Record<string, string>;

const CHARACTER_ALIASES: Record<string, string[]> = {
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

function buildIconMap(globResult: Record<string, unknown>, folderName: string): IconMap {
  const map: IconMap = {};

  for (const fullPath of Object.keys(globResult)) {
    const fileName = fullPath.split('/').pop() ?? '';
    if (!fileName.toLowerCase().endsWith('.webp')) continue;

    const baseNameWithoutExt = fileName.replace(/\.webp$/i, '');
    const normalizedKey = normalizeName(baseNameWithoutExt);
    const publicUrl = withBase(`images/${folderName}/${fileName}`);

    if (normalizedKey && !map[normalizedKey]) {
      map[normalizedKey] = publicUrl;
    }
  }

  return map;
}

const characterFiles = import.meta.glob('../../public/images/characters/*.webp', { eager: true });
const weaponFiles = import.meta.glob('../../public/images/weapons/*.webp', { eager: true });
const artifactFiles = import.meta.glob('../../public/images/artifacts/*.webp', { eager: true });
const elementFiles = import.meta.glob('../../public/images/elements/*.webp', { eager: true });
const weaponTypeFiles = import.meta.glob('../../public/images/weapon-types/*.webp', { eager: true });

const characterMap = buildIconMap(characterFiles, 'characters');
const weaponMap = buildIconMap(weaponFiles, 'weapons');
const artifactMap = buildIconMap(artifactFiles, 'artifacts');
const elementMap = buildIconMap(elementFiles, 'elements');
const weaponTypeMap = buildIconMap(weaponTypeFiles, 'weapon-types');

function resolveIcon(
  map: IconMap,
  folderName: string,
  rawName: string,
  aliases?: Record<string, string[]>
): string {
  const key = normalizeName(rawName);
  if (key && map[key]) {
    return map[key];
  }

  const candidateKeys = aliases?.[key] ?? [];
  for (const aliasKey of candidateKeys) {
    const normalizedAlias = normalizeName(aliasKey);
    if (normalizedAlias && map[normalizedAlias]) {
      return map[normalizedAlias];
    }
  }

  if (key) {
    const partialMatchKey = Object.keys(map).find(
      (mapKey) => mapKey.endsWith(`-${key}`) || mapKey.startsWith(`${key}-`)
    );
    if (partialMatchKey) {
      return map[partialMatchKey];
    }
  }

  return withBase(`images/${folderName}/${key}.webp`);
}

export function getCharacterIconUrl(slugOrName: string): string {
  return resolveIcon(characterMap, 'characters', slugOrName, CHARACTER_ALIASES);
}

export function getWeaponIconUrl(weaponName: string): string {
  return resolveIcon(weaponMap, 'weapons', weaponName);
}

export function getArtifactIconUrl(setName: string): string {
  const cleaned = setName.replace(/^\d+\s*x\s*/i, '').split('+')[0].trim();
  return resolveIcon(artifactMap, 'artifacts', cleaned);
}

export function getElementIconUrl(elementName: string): string {
  return resolveIcon(elementMap, 'elements', elementName);
}

export function getWeaponTypeIconUrl(weaponTypeName: string): string {
  return resolveIcon(weaponTypeMap, 'weapon-types', weaponTypeName);
}