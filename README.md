# Genshin Helper

Static Astro site with Genshin Impact character builds, reactions, a team builder and an exploration guide.
Live at https://godjxnnis.github.io/genshin-builds/.

Unofficial fan project, not affiliated with or endorsed by HoYoverse. Genshin Impact and all related names and content are trademarks and copyright of HoYoverse.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Dev server at `http://localhost:4321/genshin-builds/` |
| `npm test` | Unit tests (`node --test`, `src/**/*.test.ts`) |
| `npm run check` | Type and template check (`astro check`); also validates all exploration data |
| `npm run build` | Static build into `dist/`; fails on invalid exploration data |
| `npm run preview` | Serves the build under the GitHub Pages sub-path |
| `npm run verify` | Checks character data and icon files |
| `npm run sync:farming` | Regenerates `src/data/farming.json` (farming materials) from genshin-db and downloads missing material icons into `public/images/materials/` (Enka.Network, then Project Amber). Needs `npm i --no-save genshin-db@5.2.18` first; fails if a character is missing there. Run it after adding a character. |

Pushing to `main` builds and deploys to GitHub Pages (`.github/workflows/deploy.yml`) after tests and checks pass.

## Exploration guide

Pages: `/exploration/` (all regions, search, progress export/import) and `/exploration/<region>/`.
Data: one JSON file per region in `src/data/exploration/`, validated by the schema in `src/lib/exploration-schema.ts`.
Map links open the official [HoYoLAB interactive map](https://act.hoyolab.com/ys/app/interactive-map/index.html?lang=en-us); this project ships no map images or marker data.

### Data rules

- Never invent coordinates, counts or quest names.
- Every fact is `{ "text", "source"?, "verified" }`. Set `verified: true` only if you read the fact in `source` (a URL). The build fails on `verified: true` without a source.
- Anything you could not check gets `verified: false` and shows an "Unverified" badge. A `source` on an unverified fact is shown as "Lead": a page that reportedly has it but was not read.
- Write facts in your own words and link the source. Do not copy text, images or data from sites whose terms forbid it.

### Add a fact, mechanic or checklist item

Edit the region's JSON file:

- `unlock`, `statue`, `characters`, `gadgets`: arrays of facts.
- `mechanics`: facts with `name` and `solution` (how to solve it).
- `checklist`: facts with a unique `id` (lowercase, digits, `-`). Ticks are stored per id in the browser, so renaming an id drops existing ticks for it.

Run `npm run check` to validate.

### Add an area or separate map

Add an entry to `areas`. The array order is the recommended exploration order shown on the page.

```json
{
  "name": "Windrest Peak",
  "version": "Luna VI (6.5)",
  "kind": "area",
  "mapUrl": "https://act.hoyolab.com/ys/app/interactive-map/index.html?lang=en-us#/map/2?shown_types=&center=-1374.00,-341.50&zoom=-1.00",
  "places": ["Millhaven", "Dornman Port", "Old Sanatorium Site"],
  "text": "Area on the main Teyvat map.",
  "source": "https://example.com/page-that-states-the-version",
  "verified": true
}
```

- Use the area name exactly as the official map labels it.
- `mapUrl`: open the official map, move to the area, and copy the address bar; it contains `center` and `zoom`. Separate maps use `#/map/<id>` (for example `7` Enkanomiya, `9` The Chasm: Underground Mines, `34` Sea of Bygone Eras, `36` Ancient Sacred Mountain, `37` Temple of Space, `40` Frost Moon).
- `kind`: `separate-map` for maps with their own map ID, otherwise `area`.

### Add a new game version

1. For each new area or separate map, add it to its region's `areas` (see above) with the new `version`.
2. For a new nation, add `src/data/exploration/<slug>.json` with `name`, `order` (position in the list), `version`, `accent` (`#rrggbb`, used for lines and fills only, never for text), `mapUrl`, `overview` and the section arrays (they may be empty). The page `/exploration/<slug>/` is generated automatically.
3. Update facts that changed (oculus counts, unlock quests) and their sources.
4. Bump `gameVersion` in `src/pages/exploration/index.astro`.
5. Run `npm test`, `npm run check` and `npm run build`.

## Light and dark mode

The site follows the operating system setting (`prefers-color-scheme`). Colours are CSS variables at the top of `src/styles/global.css`; the light palette overrides them in the `@media (prefers-color-scheme: light)` block.
