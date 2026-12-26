export type Item = { name: string; count: number };

/** Adds up cost lists (one per level step), keeping first-seen order. */
export function sumCosts(steps: Item[][]): Item[] {
  const totals = new Map<string, number>();
  for (const step of steps) {
    for (const { name, count } of step) totals.set(name, (totals.get(name) ?? 0) + count);
  }
  return [...totals].map(([name, count]) => ({ name, count }));
}

// Same curve for 4★ and 5★ characters: https://www.brandonfowler.me/genshin-exp-calc/character/
export const LEVEL_90_EXP = 8_362_650;
// genshin-db: "Hero's Wit ... Gives 20,000 EXP."
export const HEROS_WIT_EXP = 20_000;
export const HEROS_WIT_ICON = 'UI_ItemIcon_104003';
export const MORA_ICON = 'UI_ItemIcon_202';
