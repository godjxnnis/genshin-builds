# Exploration Guide – design (short)

**Intent:** An English exploration guide for Genshin Impact up to Version 7.3 inside Genshin Helper: one guide page per region (incl. expansions and separate maps), with honest, sourced data and links that open the right spot on the official map.

**Goals**
- New nav item "Exploration" → `/exploration/` (overview of all regions, expansions and separate maps with version and accent colour) and `/exploration/<region>/`.
- Guide page sections: overview, unlock & required quests, recommended area order, exploration mechanics & puzzle types with solution, oculi & Statue rewards, useful characters & gadgets, checklist to 100 %.
- "Open on map" links to the official HoYoLAB interactive map (right map; position too if HoYoLAB accepts it in the URL).
- Data: one JSON file per region, schema-validated at build; every fact carries `source` and `verified`. Unverified facts are visibly marked. Never invent coordinates, counts or quest names.
- Checklist ticks per region with % progress in localStorage, export/import as JSON.
- Search over regions and areas. Footer: unofficial fan project, not affiliated with HoYoverse.
- Light and dark mode site-wide, keyboard usable, sufficient contrast, mobile friendly.

**Non-goals:** own interactive map, markers, clustering, map filters, dev edit mode, map images, game images.

**Anti-goals:** copying marker data or text from sites whose terms forbid it; presenting unverified facts as verified.

**Constraints:** existing static Astro 7 site on GitHub Pages under `/genshin-builds/`; vanilla TS client scripts; `node:test`; English only (no German names). Every merge to `main` deploys.

**Approaches**
- A. Own schematic Leaflet map, markers entered by hand (rejected by user in favour of C).
- C. Reuse Kongying Tavern marker data (picked first, then dropped: their terms forbid copying, reposting, compiling, mirroring and offering a similar service without written permission).
- B. Guide pages + deep links to the official HoYoLAB map (fallback agreed by user; built).

**Left to the builder:** schema field names, HoYoLAB URL format (verify in browser), page styling (reuse existing card styles), linter = `astro check`.
