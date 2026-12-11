import fs from 'node:fs';
import path from 'node:path';

const CHAR_ROOT = path.resolve('src/data/characters');

const REPLACEMENTS = [
  // Stat targets & scaling notes
  ['0% (nutzt Fighting Spirit instead of energy)', '0% (uses Fighting Spirit instead of Energy)'],
  ['1.500 – 1.800+ (vor Bennett-Buff)', '1,500 – 1,800+ (before Bennett buff)'],
  ['1.800 – 2.200+ (skaliert healing)', '1,800 – 2,200+ (scales healing)'],
  ['110% – 145% (je nachdem ob Burst jede Rotation genutzt wird)', '110% – 145% (depending on whether Burst is cast every rotation)'],
  ['130% – 150% (Noelle erzeugt selbst keine Partikel)', '130% – 150% (Noelle generates no particles on her own)'],
  ['150% – 200% (je nach Team/Solo-Hydro)', '150% – 200% (depending on team / solo Hydro)'],
  ['160% – 200% (mit Fischl als Batterie)', '160% – 200% (with Fischl as battery)'],
  ['180% – 220%+ (C2 gibt 100% Burst-CRIT-Rate)', '180% – 220%+ (C2 grants 100% Burst CRIT Rate)'],
  ['180% – 230% (je nach Team)', '180% – 230% (depending on team)'],
  ['2.000 – 2.400+ (skaliert shield and Lunar-Charged-Passiv)', '2,000 – 2,400+ (scales shield and Lunar-Charged passive)'],
  ['2.100 – 2.500+ (ab C6 skaliert Burst stark with DEF)', '2,100 – 2,500+ (at C6+, Burst scales strongly with DEF)'],
  ['2.600 – 3.000+ (skaliert ihren Bennett-ähnlichen ATK-Buff)', '2,600 – 3,000+ (scales her Bennett-like ATK buff)'],
  ['2.800 – 3.400+ (3.200+ nötig for vollen Signature-Buff)', '2,800 – 3,400+ (3,200+ needed for full Signature buff)'],
  ['220% – 260%+ (als Solo-Hydro-Support)', '220% – 260%+ (as solo Hydro support)'],
  ['35.000 – 40.000 (für Maximum ihres Passiv-Buffs)', '35,000 – 40,000 (for max passive buff)'],
  ['36.000 – 42.000+ (mit Hydro-Resonanz)', '36,000 – 42,000+ (with Hydro resonance)'],
  ['44% – 64% (mit MH 4pc + C6)', '44% – 64% (with 4pc Marechaussee Hunter + C6)'],
  ['50% – 65% (bekommt bis zu +24% CRIT Rate aus A4)', '50% – 65% (gains up to +24% CRIT Rate from A4)'],
  ['5★-Alternative (DEF% erhöht C4-healing)', '5★ alternative (DEF% increases C4 healing)'],
  ['65% – 70% (mit Night of the Sky\'s Unveiling)', '65% – 70% (with Night of the Sky\'s Unveiling)'],
  ['65% – 80% (bekommt +20% CRIT Rate aus eigenem Passiv)', '65% – 80% (gains +20% CRIT Rate from passive)'],
  ['70% – 80% (bekommt +15% CRIT Rate nach Burst)', '70% – 80% (gains +15% CRIT Rate after Burst)'],
  ['75% – 85%+ (kritisch for den Skill-Schuss)', '75% – 85%+ (crucial for the Skill shot)'],
  ['90/90 (zwingend erforderlich for Reaktionsschaden)', '90/90 (essential for reaction DMG)'],
  ['900 – 1.050+ (gibt +36% bis +42% Elemental DMG Bonus)', '900 – 1,050+ (grants +36% to +42% Elemental DMG Bonus)'],
  ['950 – 1.050+ (nur Hyperbloom Build)', '950 – 1,050+ (Hyperbloom build only)'],

  // Common German fragments & words
  ['Unangefochtener Best in Slot', 'Undisputed Best in Slot'],
  ['Beste F2P-Optionen', 'Best F2P options'],
  ['Beste F2P-Option', 'Best F2P option'],
  ['Beste 4★ Option', 'Best 4★ option'],
  ['Beste 5★ Option', 'Best 5★ option'],
  ['Starke 5★ Alternativen', 'Strong 5★ alternatives'],
  ['Starke 5★ Alternative', 'Strong 5★ alternative'],
  ['Starke 4★ Alternativen', 'Strong 4★ alternatives'],
  ['Beste 4★ Battle-Pass-Optionen', 'Best 4★ Battle Pass options'],
  ['Beste 4★ Battle-Pass-Option', 'Best 4★ Battle Pass option'],
  ['für volles A4-Passiv', 'for full A4 passive'],
  ['des gesamten Teams', 'for the whole team'],
  ['während des Schwebens', 'while floating'],
  ['Bufft Swirl-Schaden', 'Buffs Swirl DMG'],
  ['Löst alle Multi-Wave- und Energie-Probleme perfekt.', 'Solves multi-wave and energy issues smoothly.'],
  [' mit ', ' with '],
  [' für ', ' for '],
  [' und ', ' and '],
  [' oder ', ' or '],
  [' bei ', ' at '],
  [' ohne ', ' without '],
  [' statt ', ' instead of '],
  ['Schaden', 'DMG'],
  ['Heilung', 'healing'],
  ['Schild', 'shield'],
  ['Energiebedarf', 'ER needs'],
  ['Energie', 'energy'],
  ['Löst ER-Bedarf', 'Eases ER needs'],
  ['hohem ', 'high '],
  ['hoher ', 'high '],
  ['hohen ', 'high '],
];

function translateText(str) {
  let out = str;
  for (const [de, en] of REPLACEMENTS) {
    out = out.replaceAll(de, en);
  }
  return out;
}

function walkNode(node) {
  if (typeof node === 'string') return translateText(node);
  if (Array.isArray(node)) return node.map(walkNode);
  if (node && typeof node === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(node)) {
      if (
        k === 'note' ||
        k === 'target' ||
        k === 'substats' ||
        k === 'role' ||
        k === 'energyRecharge' ||
        k === 'rotation' ||
        k === 'talentPriority' ||
        k === 'constellations' ||
        k === 'combatNotes' ||
        k === 'weapons' ||
        k === 'artifacts' ||
        k === 'sets' ||
        k === 'endgameStats' ||
        k === 'teams'
      ) {
        out[k] = walkNode(v);
      } else {
        out[k] = v;
      }
    }
    return out;
  }
  return node;
}

function getAllJsons(dir) {
  const res = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) res.push(...getAllJsons(full));
    else if (entry.isFile() && entry.name.endsWith('.json') && !entry.name.startsWith('_')) res.push(full);
  }
  return res;
}

const files = getAllJsons(CHAR_ROOT);
let updated = 0;

for (const file of files) {
  const raw = fs.readFileSync(file, 'utf8');
  const parsed = JSON.parse(raw);
  const next = walkNode(parsed);
  const serialized = JSON.stringify(next, null, 2) + '\n';
  if (serialized !== raw) {
    fs.writeFileSync(file, serialized, 'utf8');
    updated += 1;
  }
}

console.log(`Checked ${files.length} files, updated ${updated} files.`);