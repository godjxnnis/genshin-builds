import reactions from '../data/reactions.json';
import { mergeTeams, type PoolTeam, type RawTeam } from '../scripts/team-match';
import { ALL_CHARACTERS, resolveMemberSlug } from './characters';

/** All known teams (character JSONs + reactions page), deduped by member set. Runs at build time. */
export function buildTeamPool(): PoolTeam[] {
  const raw: RawTeam[] = [
    ...ALL_CHARACTERS.flatMap(({ character }) =>
      (character.teams ?? []).filter((t) => t.name && t.members).map((t) => ({ name: t.name!, members: t.members!, note: t.note }))
    ),
    ...(reactions as { teams: RawTeam[] }[]).flatMap((r) => r.teams),
  ];
  return mergeTeams(raw, resolveMemberSlug);
}
