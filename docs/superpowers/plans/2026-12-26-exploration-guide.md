# Exploration Guide Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Guide pages per Genshin region up to 7.3, with sourced JSON data, checklist progress and links to the official HoYoLAB map.

**Architecture:** Region data lives in `src/data/exploration/<region>.json`, loaded as an Astro content collection whose zod schema validates it at `astro sync`/build. Pages are static Astro; checklist progress, export/import and search are small vanilla TS client scripts using localStorage, like `src/scripts/roster.ts`.

**Tech Stack:** Astro 7.4 (content collections, `astro/zod`), vanilla TS, `node:test` (Node 26 runs `.ts` directly), `@astrojs/check` + `typescript` as linter.

**Spec:** `docs/superpowers/specs/2026-12-26-exploration-guide-design.md`

## Global Constraints

- English only, no German names.
- Never invent coordinates, counts or quest names: a fact without a read source gets `verified: false` and shows an "Unverified" badge.
- `verified: true` requires a `source` URL.
- No game images, no data from Kongying Tavern or other sites whose terms forbid reuse.
- Static, works under base `/genshin-builds/` (use `getBaseUrl()`).
- Commit only own paths (`git commit -- <paths>`): the index holds unrelated staged `dist/` and `node_modules/` changes.
- No push, merge or deploy without asking.

## Review Focus

- Corrupt or foreign localStorage value → progress treated as empty, no crash (test in Task 2).
- Import of an invalid JSON file → error message, existing progress untouched (test in Task 4).
- Checklist item ids renamed in data → stale ids ignored in % (test in Task 2).
- Light mode → all text meets WCAG AA on light background (checked in browser, Task 2 and 4).
- Keyboard only → every checkbox, link and search reachable with visible focus (browser check, Task 2).

---

### Task 1: Schema, validation and region list (Stage 1)

**Files:**
- Create: `src/lib/exploration-schema.ts`, `src/lib/exploration-schema.test.ts`, `src/content.config.ts`, `src/data/exploration/{mondstadt,liyue,inazuma,sumeru,fontaine,natlan,nod-krai,snezhnaya}.json`
- Modify: `package.json` (scripts `test`, `check`; devDeps `@astrojs/check`, `typescript`)

**Interfaces:**
- Produces: `regionSchema` (zod) and `type Region = z.infer<typeof regionSchema>`. Shape: `{ name, order, version, accent, mapUrl?, overview: Fact, unlock: Fact[], areas: Area[], mechanics: Mechanic[], statue: Fact[], characters: Fact[], gadgets: Fact[], checklist: ChecklistItem[] }`; `Fact = { text, source?, verified }`; `Area = Fact & { name, version, kind: 'area' | 'separate-map', mapUrl? }`; `Mechanic = Fact & { name, solution }`; `ChecklistItem = Fact & { id }`. Collection name `exploration`, entry id = file name.

- [ ] Test: valid minimal region parses; `verified: true` without `source` fails; non-URL `source` fails; duplicate checklist `id` fails; bad `accent` (not `#rrggbb`) fails.
- [ ] Run `node --test src/lib/*.test.ts` → FAIL.
- [ ] Implement schema with `.refine` for the source and id rules.
- [ ] Run tests → PASS. Add 8 JSON files with name, order, version, accent and the researched area list (each area sourced or `verified: false`); other sections empty arrays.
- [ ] `npm run check` and `npm run build` → no errors.
- [ ] Commit "feat(exploration): data schema, validation and region list".

### Task 2: Mondstadt guide end to end (Stage 2, then stop and show)

**Files:**
- Create: `src/pages/exploration/index.astro`, `src/pages/exploration/[region].astro`, `src/scripts/exploration-progress.ts`, `src/scripts/exploration-progress.test.ts`
- Modify: `src/layouts/BaseLayout.astro` (nav link "Exploration", footer), `src/styles/global.css` (light-mode variables via `prefers-color-scheme`, exploration styles), `src/data/exploration/mondstadt.json`

**Interfaces:**
- Produces: `loadProgress(): Record<string, string[]>` (region → checked ids, storage key `genshin_exploration_progress_v1`), `saveProgress(p)`, `percent(checked: string[], ids: string[]): number` (0–100, rounded, ignores ids not in `ids`), `initRegionChecklist(region: string): void`.

- [ ] Test `percent`: `percent(['a'], ['a','b']) === 50`; stale id ignored; empty ids → 0. Test `loadProgress` with garbage storage → `{}`.
- [ ] Implement, pass tests.
- [ ] Research Mondstadt facts from readable sources, fill all sections; verify HoYoLAB map URL format in the browser and set `mapUrl`s.
- [ ] Pages: overview lists all regions with areas, version, accent stripe; region page renders all sections, "Unverified" badge, "Open on map" links, checklist with live %.
- [ ] Browser check desktop + mobile, light + dark, keyboard. `npm run check`, `npm test`, `npm run build` clean.
- [ ] Commit "feat(exploration): Mondstadt guide end to end". Stop and show.

### Task 3: All other regions (Stage 3)

- [ ] Fill the 7 remaining JSON files like Mondstadt; unverifiable facts `verified: false`.
- [ ] `npm run check`, `npm run build` clean; commit "data(exploration): all regions".

### Task 4: Export/import, search, polish, docs (Stage 4)

**Files:** `src/scripts/exploration-progress.ts` (+test), `src/pages/exploration/index.astro`, `src/styles/global.css`, `README.md`, `.github/workflows/deploy.yml`

- [ ] Test `parseImport(text: string): Record<string, string[]>` throws on invalid JSON or wrong shape; on throw the stored progress is unchanged.
- [ ] Export (download JSON) and import buttons; search box on overview filtering regions and areas by name.
- [ ] Fix hardcoded colours of existing pages that fail contrast in light mode.
- [ ] README: how to add a region fact / area / a new game version. CI: run `npm test` and `npm run check` before build.
- [ ] Browser check, all commands clean; commit "feat(exploration): progress export/import, search, docs, CI checks".
