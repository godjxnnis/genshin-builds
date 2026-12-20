import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findAlternative, matchTeams, mergeTeams, rankPulls, type CharInfo, type PoolTeam } from './team-match.ts';

const chars = new Map<string, CharInfo>(
  [
    { slug: 'dps', name: 'Dps', element: 'Pyro', role: 'On-Field Main DPS' },
    { slug: 'heal', name: 'Heal', element: 'Hydro', role: 'Team Healer' },
    { slug: 'heal2', name: 'Heal Two', element: 'Dendro', role: 'Healer / Buffer' },
    { slug: 'vv', name: 'Vv', element: 'Anemo', role: 'VV Shredder' },
    { slug: 'shield', name: 'Shield', element: 'Geo', role: 'Shielder' },
    { slug: 'sub', name: 'Sub', element: 'Electro', role: 'Off-Field Sub-DPS' },
  ].map((c) => [c.slug, c])
);

const t = (name: string, members: string[], extra: Partial<PoolTeam> = {}): PoolTeam => ({
  key: [...members].sort().join('|'),
  name,
  members,
  sources: 1,
  ...extra,
});

const full = t('Full', ['dps', 'heal', 'vv', 'shield']);
const oneMissing = t('One', ['dps', 'heal', 'vv', 'sub']);
const twoMissing = t('Two', ['dps', 'heal', 'sub', 'heal2']);
const pool = [full, oneMissing, twoMissing];
const owned = new Set(['dps', 'heal', 'vv', 'shield']);

test('matchTeams ready', () => {
  assert.deepEqual(matchTeams(pool, owned, 'all').ready.map((x) => x.name), ['Full']);
});

test('matchTeams almost', () => {
  const { almost } = matchTeams(pool, owned, 'all');
  assert.deepEqual(almost.map((x) => [x.team.name, x.missing]), [['One', 'sub']]);
});

test('matchTeams focus', () => {
  const extra = t('NoDps', ['heal', 'vv', 'shield', 'heal2']);
  const res = matchTeams([...pool, extra], owned, 'dps');
  assert.ok(![...res.ready, ...res.almost.map((a) => a.team)].some((x) => x.name === 'NoDps'));
  assert.equal(matchTeams([...pool, extra], owned, 'all').almost.length, 2);
});

test('matchTeams sort', () => {
  const a = t('A', ['dps', 'heal', 'vv', 'shield'], { tier: 'reworked', sources: 5 });
  const b = t('B', ['dps', 'heal', 'shield', 'vv'], { key: 'b', tier: 'meta', sources: 1 });
  assert.deepEqual(matchTeams([a, b], owned, 'all').ready.map((x) => x.name), ['B', 'A']);
});

test('findAlternative same role', () => {
  const team = t('X', ['dps', 'heal2', 'vv', 'shield']);
  assert.equal(findAlternative(chars.get('heal2')!, team, owned, chars)?.slug, 'heal');
});

test('findAlternative returns undefined', () => {
  // candidates vv + shield share no role bucket or element with the missing sub-dps
  const team = t('X', ['dps', 'heal', 'sub', 'heal2']);
  assert.equal(findAlternative(chars.get('sub')!, team, owned, chars), undefined);
});

test('findAlternative skips team members', () => {
  const team = t('X', ['heal', 'heal2', 'vv', 'shield']);
  const alt = findAlternative(chars.get('heal2')!, team, new Set(['heal', 'vv', 'shield']), chars);
  assert.ok(alt === undefined || !team.members.includes(alt.slug));
});

test('rankPulls', () => {
  assert.deepEqual(rankPulls([{ missing: 'x' }, { missing: 'y' }, { missing: 'x' }]), [
    { slug: 'x', count: 2 },
    { slug: 'y', count: 1 },
  ]);
});

const resolveFixture = (n: string) => ({ Kazuha: 'kazuha', Bennett: 'bennett', Xiangling: 'xiangling', Xingqiu: 'xingqiu', Furina: 'furina' } as Record<string, string>)[n];

test('buildTeamPool dedupes order-insensitive', () => {
  const pool = mergeTeams(
    [
      { name: 'National', members: ['Xiangling', 'Xingqiu', 'Bennett', 'Kazuha'], note: 'first' },
      { name: 'National 2', members: ['Kazuha', 'Bennett', 'Xingqiu', 'Xiangling'], tier: 'meta' },
    ],
    resolveFixture
  );
  assert.equal(pool.length, 1);
  assert.equal(pool[0].sources, 2);
  assert.equal(pool[0].tier, 'meta');
  assert.equal(pool[0].name, 'National');
  assert.equal(pool[0].note, 'first');
  assert.deepEqual(pool[0].members, ['xiangling', 'xingqiu', 'bennett', 'kazuha']);
});

test('buildTeamPool drops unresolved', () => {
  const pool = mergeTeams(
    [
      { name: 'Bad', members: ['Xiangling', 'Nobody', 'Bennett', 'Kazuha'] },
      { name: 'Dup member', members: ['Bennett', 'Bennett', 'Xingqiu', 'Kazuha'] },
    ],
    resolveFixture
  );
  assert.deepEqual(pool, []);
});

test('findAlternative prefers same element over shared roles', () => {
  const local = new Map(chars);
  local.set('elec', { slug: 'elec', name: 'Elec', element: 'Electro', role: 'On-Field Main DPS' });
  local.set('generic', { slug: 'generic', name: 'Generic', element: 'Hydro', role: 'Off-Field Sub-DPS / Buffer' });
  const missing: CharInfo = { slug: 'ineffa', name: 'Ineffa', element: 'Electro', role: 'Off-Field Sub-DPS / Buffer' };
  const team = t('Taser', ['dps', 'heal', 'vv', 'ineffa']);
  assert.equal(findAlternative(missing, team, new Set(['dps', 'heal', 'vv', 'elec', 'generic']), local)?.slug, 'elec');
});
