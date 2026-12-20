import {
  CHARACTER_ALIASES,
  getCharacterIconUrl,
  getElementIconUrl,
  getWeaponTypeIconUrl,
  normalizeName,
  stripParentheticals,
} from './icons';

export interface WeaponItem {
  rank?: number;
  name?: string;
  note?: string;
}

export interface ArtifactSetItem {
  rank?: number;
  pieces?: string;
  note?: string;
}

export interface EndgameStatItem {
  stat?: string;
  target?: string;
}

export interface TeamItem {
  name?: string;
  members?: string[];
  note?: string;
}

export type TalentKey = 'normal' | 'skill' | 'burst';

export interface CharacterData {
  id?: string;
  name?: string;
  rarity?: number;
  element?: string;
  weaponType?: string;
  role?: string;
  energyRecharge?: string;
  rotation?: string;
  combatNotes?: string[];
  talentPriority?: string;
  talents?: Partial<Record<TalentKey, { name: string; icon: string }>>;
  /** Groups of equal priority, highest first, e.g. [["burst"], ["skill", "normal"]]. */
  talentOrder?: TalentKey[][];
  constellations?: string;
  weapons?: WeaponItem[];
  artifacts?: {
    sets?: ArtifactSetItem[];
    mainStats?: {
      sands?: string[];
      goblet?: string[];
      circlet?: string[];
    };
    substats?: string[];
  };
  endgameStats?: EndgameStatItem[];
  teams?: TeamItem[];
}

export interface CharacterEntry {
  slug: string;
  name: string;
  fileSlug: string;
  character: CharacterData;
}

export interface CharacterSummary {
  slug: string;
  name: string;
  rarity?: number;
  element?: string;
  weaponType?: string;
  role?: string;
  iconUrl?: string;
  elementIconUrl?: string;
  weaponTypeIconUrl?: string;
}

const characterModules = import.meta.glob('../data/characters/**/*.json', { eager: true });

export const ALL_CHARACTERS: CharacterEntry[] = Object.entries(characterModules)
  .filter(([filePath]) => {
    const fileName = filePath.split('/').pop() ?? '';
    return !fileName.startsWith('_');
  })
  .map(([filePath, mod]) => {
    const fileSlug = filePath.split('/').pop()?.replace('.json', '') ?? 'character';
    const data = ((mod as { default?: CharacterData }).default ?? mod) as CharacterData;
    const slug = typeof data.id === 'string' && data.id.trim() ? data.id.trim() : fileSlug;
    const name = typeof data.name === 'string' && data.name.trim() ? data.name.trim() : fileSlug;

    return {
      slug,
      name,
      fileSlug,
      character: {
        ...data,
        name,
      },
    };
  })
  .sort((a, b) => a.name.localeCompare(b.name, 'en'));

const slugLookup: Record<string, string> = {};
for (const entry of ALL_CHARACTERS) {
  const keys = [
    normalizeName(entry.slug),
    normalizeName(entry.name),
    normalizeName(entry.fileSlug),
  ];
  for (const key of keys) {
    if (key && !slugLookup[key]) {
      slugLookup[key] = entry.slug;
    }
  }
}

export function resolveMemberSlug(memberName: string): string | undefined {
  const candidates = [memberName, stripParentheticals(memberName)];

  for (const candidate of candidates) {
    const key = normalizeName(candidate);
    if (!key) continue;

    if (slugLookup[key]) return slugLookup[key];

    for (const alias of CHARACTER_ALIASES[key] ?? []) {
      const aliasKey = normalizeName(alias);
      if (aliasKey && slugLookup[aliasKey]) {
        return slugLookup[aliasKey];
      }
    }

    const partialKey = Object.keys(slugLookup).find(
      (k) => k.endsWith(`-${key}`) || k.startsWith(`${key}-`)
    );
    if (partialKey) {
      return slugLookup[partialKey];
    }
  }

  return undefined;
}

export function getCharacterSummaries(): CharacterSummary[] {
  return ALL_CHARACTERS.map(({ slug, name, character }) => {
    const element =
      typeof character.element === 'string' && character.element ? character.element : undefined;
    const weaponType =
      typeof character.weaponType === 'string' && character.weaponType
        ? character.weaponType
        : undefined;

    return {
      slug,
      name,
      rarity: typeof character.rarity === 'number' ? character.rarity : undefined,
      element,
      weaponType,
      role: typeof character.role === 'string' && character.role ? character.role : undefined,
      iconUrl: getCharacterIconUrl(name || slug),
      elementIconUrl: element ? getElementIconUrl(element) : undefined,
      weaponTypeIconUrl: weaponType ? getWeaponTypeIconUrl(weaponType) : undefined,
    };
  });
}
