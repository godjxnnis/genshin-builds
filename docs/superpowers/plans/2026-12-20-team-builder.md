# Team Builder Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A `/team-builder/` page that lists the known teams the user can play with their roster, the teams missing 1 member (with an alternative from the roster), and who to pull next.

**Architecture:** At build time `src/lib/team-pool.ts` merges every team from the character JSONs and `reactions.json` into one deduplicated pool of slug lists and embeds it in the page as JSON. In the browser, the pure module `src/scripts/team-match.ts` matches that pool against the roster from localStorage, and `src/scripts/team-builder.ts` renders the result.

**Tech Stack:** Astro 7, TypeScript, Node 26 built-in test runner (`node --test`, runs `.ts` natively). No new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-20-team-builder-design.md`

## Global Constraints

- All UI text in English.
- The label is exactly `Alternative from your Roster:`.
- Section titles are exactly `Ready to Play`, `Almost Ready` and `Who to Pull Next`. The nav link is `Team Builder`.
- Roster key `genshin_owned_characters_v1` (reuse `loadOwnedSet` from `src/scripts/roster.ts` by exporting it).
- No new npm dependencies.
- Static site: no server, all matching client-side.

## Review Focus

- A roster with 0 characters shows the empty hint, not three empty sections. The page test does this check by hand in Task 3.
- A team member that is not a character (unresolvable name) is dropped from the pool, not shown as a broken card. Tested by `buildTeamPool drops unresolved` in Task 2.
- The same 4 characters in a different order count as one team. Tested by `buildTeamPool dedupes order-insensitive` in Task 2.
- A missing member with no matching roster character shows no alternative line instead of a wrong one. Tested by `findAlternative returns undefined` in Task 1.
- The alternative is never a character who is already in that team. Tested by `findAlternative skips team members` in Task 1.

---

### Task 1: Matching logic (pure)

**Files:**
- Create: `src/scripts/team-match.ts`
- Test: `src/scripts/team-match.test.ts`

**Interfaces:**
- Produces:
  - `type PoolTeam = { key: string; name: string; members: string[]; tier?: 'meta' | 'reworked'; note?: string; sources: number }`. Members are slugs.
  - `type CharInfo = { slug: string; name: string; element?: string; role?: string; iconUrl?: string }`
  - `roleBuckets(role: string | undefined): Set<'healer' | 'shield' | 'anemo-support' | 'main-dps' | 'buffer' | 'sub-dps'>`. Keyword match, case-insensitive: healer ← /heal/; shield ← /shield/; anemo-support ← /vv|swirl|shred/; main-dps ← /main dps|on-field .*dps|carry/; buffer ← /buff/; sub-dps ← /sub-dps|off-field/.
  - `findAlternative(missing: CharInfo, team: PoolTeam, owned: Set<string>, chars: Map<string, CharInfo>): CharInfo | undefined`. The best owned character who is not already in the team. Score: shared role buckets ×2, plus 1 for the same element. Needs a score ≥ 2. Ties are broken by name.
  - `matchTeams(pool: PoolTeam[], owned: Set<string>, focus: string | 'all'): { ready: PoolTeam[]; almost: { team: PoolTeam; missing: string }[] }`. The focus filters to teams that contain that slug. Both lists are sorted with meta first, then `sources` descending, then name.
  - `rankPulls(almost: { missing: string }[]): { slug: string; count: number }[]`. Sorted by count descending, then slug.

- [ ] **Step 1: Write the failing tests** in `team-match.test.ts` (`node:test` + `node:assert/strict`), with a small fixture of 6 chars and 3 teams:
  - `matchTeams ready` puts a fully owned team in `ready`.
  - `matchTeams almost` puts a team with 1 missing member in `almost` with `missing` equal to that slug. A team with 2 missing members appears in neither list.
  - `matchTeams focus` with a focus slug keeps only teams containing it.
  - `matchTeams sort` puts a meta team before a reworked team with more sources.
  - `findAlternative same role` returns an owned healer for a missing healer.
  - `findAlternative returns undefined` when no owned character scores ≥ 2.
  - `findAlternative skips team members` never returns a slug from `team.members`.
  - `rankPulls` returns `[{slug:'x',count:2},{slug:'y',count:1}]` for missing `x,x,y`.
- [ ] **Step 2: Run** `node --test src/scripts/team-match.test.ts`. Expected: FAIL (module not found).
- [ ] **Step 3: Implement** the interfaces above in `team-match.ts` without importing anything from Astro or the DOM.
- [ ] **Step 4: Run** `node --test src/scripts/team-match.test.ts`. Expected: all pass.
- [ ] **Step 5: Commit** `git add -- src/scripts/team-match.ts src/scripts/team-match.test.ts && git commit -m "feat(team-builder): add team matching logic" -- src/scripts/team-match.ts src/scripts/team-match.test.ts`

### Task 2: Build-time team pool

**Files:**
- Create: `src/lib/team-pool.ts`
- Modify: `src/scripts/team-match.ts`, `src/scripts/team-match.test.ts`

**Interfaces:**
- Consumes: `ALL_CHARACTERS` and `resolveMemberSlug` from `src/lib/characters.ts`, `src/data/reactions.json`, and `PoolTeam` from Task 1.
- Produces: `buildTeamPool(): PoolTeam[]`. Each team's members are resolved through `resolveMemberSlug`. Teams that do not end up with exactly 4 resolved, distinct slugs are dropped. `key` is the sorted slugs joined with `|`. Duplicates by key are merged: `sources` counts them, `tier` is kept if any copy has one (meta beats reworked), and the first `name` and `note` are kept.

- [ ] **Step 1:** Extract the pure merge as `mergeTeams(raw: { name: string; members: string[]; tier?: string; note?: string }[], resolve: (n: string) => string | undefined): PoolTeam[]` in `team-pool.ts`. `buildTeamPool` calls it with the real data. Add tests `buildTeamPool dedupes order-insensitive` and `buildTeamPool drops unresolved` to `src/scripts/team-match.test.ts`, importing `mergeTeams` (it must not import Astro modules, so put `mergeTeams` in `src/scripts/team-match.ts` and keep `team-pool.ts` as the thin data loader).
- [ ] **Step 2: Run** `node --test src/scripts/team-match.test.ts`. Expected: the 2 new tests FAIL.
- [ ] **Step 3: Implement** `mergeTeams` and `buildTeamPool`.
- [ ] **Step 4: Run** the tests. Expected: all pass.
- [ ] **Step 5: Commit** both files.

### Task 3: Page, nav, rendering

**Files:**
- Create: `src/pages/team-builder.astro`, `src/scripts/team-builder.ts`
- Modify: `src/layouts/BaseLayout.astro` (nav link plus active state), `src/scripts/roster.ts` (export `loadOwnedSet`), `src/styles/global.css` (only new classes `.tb-*`; reuse the existing card and button styles)

**Interfaces:**
- Consumes: `buildTeamPool()` and `getCharacterSummaries()` at build time, embedded as `<script type="application/json" id="tb-data">{ pool, chars }</script>`. Consumes `matchTeams`, `findAlternative`, `rankPulls` and `loadOwnedSet` in the browser.
- Produces: `initTeamBuilder(): void` in `src/scripts/team-builder.ts`.

- [ ] **Step 1:** Build the page: the heading `Team Builder`, a select `Teams around` (options `All` plus roster characters, filled client-side), three sections with the exact titles, and an empty-roster hint `Your roster is empty. Mark characters on the Characters page to see your teams.` with a link to the base URL.
- [ ] **Step 2:** Render each team as a card with 4 portraits, the name and the note. In `Almost Ready`, the missing portrait gets the class `tb-missing` (greyed out), plus `Missing: <Name>` and `Alternative from your Roster: <Name>` when `findAlternative` returns one. `Who to Pull Next` shows the top 10 with portrait, name and `completes N teams`. Re-render on the select's `change` event and on the `storage` event.
- [ ] **Step 3: Verify** with `npm run verify && npm run build`. Expected: no errors, and `dist/team-builder/index.html` exists.
- [ ] **Step 4: Verify by hand** with `npm run dev`. Open `/genshin-builds/team-builder/` and check four cases: an empty roster shows the hint; marking Bennett, Xiangling, Xingqiu and Kazuha lists a team under Ready to Play (if one exists in the pool); a team missing 1 member shows `Missing:` and an alternative; and the focus select filters the list.
- [ ] **Step 5: Commit** these files only (by path).
