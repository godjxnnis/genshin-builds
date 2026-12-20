# Team Builder page – design (short)

**Intent:** Show which team comps the user can play with the characters marked in "My Roster", and who to pull next. UI fully in English.

**Goals**
- New nav item "Team Builder" → `/team-builder/`.
- Focus select "Teams around …" (All, or one roster character).
- Section "Ready to Play": known teams where all 4 members are owned. Meta-tier first, then teams listed in more sources.
- Section "Almost Ready": known teams with exactly 1 member missing. The missing member is shown greyed out, and below it "Alternative from your Roster: X" when a roster character with the same element or a matching role (healer, shield, Anemo/VV support, main DPS, buffer) exists.
- Section "Who to Pull Next": missing characters ranked by how many "Almost Ready" teams they would complete.
- Empty roster: hint with link to the character overview.

**Non-goals:** generating brand-new teams from scratch; server or account storage.

**Constraints:** static Astro site on GitHub Pages; roster lives in localStorage (`genshin_owned_characters_v1`), so matching runs client-side. Team pool is built at build time from character JSON `teams` + `reactions.json` teams, deduped by member set (order-insensitive), embedded as JSON.

**Approaches**
1. Curated pool + client-side filter + role/element-based alternative (picked: reliable teams, simple, matches existing data).
2. Fully generated teams from role text (rejected: roles are free text, results would often be wrong).
3. Curated pool only, no alternatives (rejected: user wants alternatives for the missing member).

**Left to the builder:** exact role keyword buckets, card styling (reuse existing team-box / mechanic-card styles).
