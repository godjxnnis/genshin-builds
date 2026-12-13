import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export function getBaseUrl(): string {
  const base = import.meta.env.BASE_URL;
  return base.endsWith('/') ? base : `${base}/`;
}

export function withBase(assetPath: string): string {
  return `${getBaseUrl()}${assetPath.replace(/^\/+/, '')}`;
}

export function normalizeName(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    // Strip optional trailing numeric ID such as "_15044" or "-15044"
    .replace(/[_-]\d{4,6}$/, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function stripParentheticals(value: string): string {
  return value.replace(/\s*\([^)]*\)/g, '').trim();
}

export interface ResolvedIcon {
  label: string;
  url: string;
}

type IconMap = Record<string, string>;

export const CHARACTER_ALIASES: Record<string, string[]> = {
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

const GENERIC_ARTIFACT_KEYS = new Set([
  'atk',
  'em',
  'er',
  'hp',
  'def',
  'atk-em',
  '2pc-atk-em',
]);

function resolvePublicImagesDir(folderName: string): string | undefined {
  const fromCwd = path.resolve(process.cwd(), 'public', 'images', folderName);
  if (fs.existsSync(fromCwd)) return fromCwd;

  const fromModule = path.resolve(
    fileURLToPath(new URL('../../public/images', import.meta.url)),
    folderName
  );
  if (fs.existsSync(fromModule)) return fromModule;

  return undefined;
}

/**
 * Scan public/images/<folderName> at build time using node:fs so Vite does not
 * duplicate static public assets into dist/_astro/.
 */
function buildIconMap(folderName: string): IconMap {
  const map: IconMap = {};
  const dir = resolvePublicImagesDir(folderName);
  if (!dir) return map;

  for (const fileName of fs.readdirSync(dir)) {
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

const characterMap = buildIconMap('characters');
const weaponMap = buildIconMap('weapons');
const artifactMap = buildIconMap('artifacts');
const elementMap = buildIconMap('elements');
const weaponTypeMap = buildIconMap('weapon-types');

function resolveIcon(
  map: IconMap,
  rawName: string,
  aliases?: Record<string, string[]>
): string | undefined {
  const candidates = [rawName, stripParentheticals(rawName)];

  for (const candidate of candidates) {
    const key = normalizeName(candidate);
    if (!key) continue;

    if (map[key]) {
      return map[key];
    }

    for (const aliasKey of aliases?.[key] ?? []) {
      const normalizedAlias = normalizeName(aliasKey);
      if (normalizedAlias && map[normalizedAlias]) {
        return map[normalizedAlias];
      }
    }

    const partialMatchKey = Object.keys(map).find(
      (mapKey) => mapKey.endsWith(`-${key}`) || mapKey.startsWith(`${key}-`)
    );
    if (partialMatchKey) {
      return map[partialMatchKey];
    }
  }

  return undefined;
}

export function getCharacterIconUrl(slugOrName: string): string | undefined {
  return resolveIcon(characterMap, slugOrName, CHARACTER_ALIASES);
}

export function getWeaponIconUrl(weaponName: string): string | undefined {
  return getWeaponIconUrls(weaponName)[0]?.url;
}

export function getWeaponIconUrls(weaponName: string): ResolvedIcon[] {
  const parts = stripParentheticals(weaponName)
    .split('/')
    .map((part) => part.trim())
    .filter(Boolean);

  const seenUrls = new Set<string>();
  const resolved: ResolvedIcon[] = [];

  for (const part of parts) {
    const url = resolveIcon(weaponMap, part);
    if (url && !seenUrls.has(url)) {
      seenUrls.add(url);
      resolved.push({ label: part, url });
    }
  }

  return resolved;
}

export function getArtifactIconUrl(setName: string): string | undefined {
  return getArtifactIconUrls(setName)[0]?.url;
}

export function getArtifactIconUrls(setName: string): ResolvedIcon[] {
  const parts = stripParentheticals(setName)
    .split('/')
    .flatMap((segment) => segment.split('+'))
    .map((part) => part.replace(/^\s*\d+\s*(?:x|pc)\s*/i, '').trim())
    .filter(Boolean);

  const seenUrls = new Set<string>();
  const resolved: ResolvedIcon[] = [];

  for (const part of parts) {
    const key = normalizeName(part);
    if (!key || GENERIC_ARTIFACT_KEYS.has(key)) continue;

    const url = resolveIcon(artifactMap, part);
    if (url && !seenUrls.has(url)) {
      seenUrls.add(url);
      resolved.push({ label: part, url });
    }
  }

  return resolved;
}

export function getElementIconUrl(elementName: string): string | undefined {
  return resolveIcon(elementMap, elementName);
}

export function getWeaponTypeIconUrl(weaponTypeName: string): string | undefined {
  return resolveIcon(weaponTypeMap, weaponTypeName);
}
