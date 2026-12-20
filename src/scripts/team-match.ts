// Pure team-matching logic for the Team Builder page (no DOM / Astro imports, so node --test can run it).

export type PoolTeam = {
  key: string;
  name: string;
  members: string[];
  tier?: 'meta' | 'reworked';
  note?: string;
  sources: number;
};

export type CharInfo = { slug: string; name: string; element?: string; role?: string; iconUrl?: string };

export type RoleBucket = 'healer' | 'shield' | 'anemo-support' | 'main-dps' | 'buffer' | 'sub-dps';

const BUCKET_PATTERNS: [RoleBucket, RegExp][] = [
  ['healer', /heal/i],
  ['shield', /shield/i],
  ['anemo-support', /\bvv\b|swirl|shred/i],
  ['main-dps', /main dps|on-field .*dps|carry/i],
  ['buffer', /buff/i],
  ['sub-dps', /sub-dps|off-field/i],
];

export function roleBuckets(role: string | undefined): Set<RoleBucket> {
  return new Set(BUCKET_PATTERNS.filter(([, re]) => role && re.test(role)).map(([b]) => b));
}

export function findAlternative(
  missing: CharInfo,
  team: PoolTeam,
  owned: Set<string>,
  chars: Map<string, CharInfo>
): CharInfo | undefined {
  const wanted = roleBuckets(missing.role);
  let best: { char: CharInfo; score: number } | undefined;
  for (const slug of owned) {
    if (team.members.includes(slug)) continue;
    const char = chars.get(slug);
    if (!char) continue;
    const shared = [...roleBuckets(char.role)].filter((b) => wanted.has(b)).length;
    // Same element outweighs any role overlap: reaction teams depend on the element.
    const score = shared * 2 + (missing.element && char.element === missing.element ? 5 : 0);
    if (score < 2) continue;
    if (!best || score > best.score || (score === best.score && char.name.localeCompare(best.char.name) < 0)) {
      best = { char, score };
    }
  }
  return best?.char;
}

const TIER_ORDER = { meta: 0, reworked: 1 } as const;
function compareTeams(a: PoolTeam, b: PoolTeam): number {
  const ta = a.tier ? TIER_ORDER[a.tier] : 2;
  const tb = b.tier ? TIER_ORDER[b.tier] : 2;
  return ta - tb || b.sources - a.sources || a.name.localeCompare(b.name);
}

export function matchTeams(
  pool: PoolTeam[],
  owned: Set<string>,
  focus: string | 'all'
): { ready: PoolTeam[]; almost: { team: PoolTeam; missing: string }[] } {
  const ready: PoolTeam[] = [];
  const almost: { team: PoolTeam; missing: string }[] = [];
  for (const team of pool) {
    if (focus !== 'all' && !team.members.includes(focus)) continue;
    const missing = team.members.filter((m) => !owned.has(m));
    if (missing.length === 0) ready.push(team);
    else if (missing.length === 1) almost.push({ team, missing: missing[0] });
  }
  ready.sort(compareTeams);
  almost.sort((a, b) => compareTeams(a.team, b.team));
  return { ready, almost };
}

export function rankPulls(almost: { missing: string }[]): { slug: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const { missing } of almost) counts.set(missing, (counts.get(missing) ?? 0) + 1);
  return [...counts]
    .map(([slug, count]) => ({ slug, count }))
    .sort((a, b) => b.count - a.count || a.slug.localeCompare(b.slug));
}

export type RawTeam = { name: string; members: string[]; tier?: string; note?: string };

export function mergeTeams(raw: RawTeam[], resolve: (name: string) => string | undefined): PoolTeam[] {
  const byKey = new Map<string, PoolTeam>();
  for (const team of raw) {
    const members = team.members.map(resolve);
    if (members.length !== 4 || members.some((m) => !m) || new Set(members).size !== 4) continue;
    const slugs = members as string[];
    const key = [...slugs].sort().join('|');
    const tier = team.tier === 'meta' || team.tier === 'reworked' ? team.tier : undefined;
    const existing = byKey.get(key);
    if (!existing) {
      byKey.set(key, { key, name: team.name, members: slugs, tier, note: team.note, sources: 1 });
      continue;
    }
    existing.sources += 1;
    if (tier === 'meta' || (tier && !existing.tier)) existing.tier = tier;
  }
  return [...byKey.values()];
}
