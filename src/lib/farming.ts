export type Item = { name: string; count: number };

/** Adds up cost lists (one per level step), keeping first-seen order. */
export function sumCosts(steps: Item[][]): Item[] {
  const totals = new Map<string, number>();
  for (const step of steps) {
    for (const { name, count } of step) totals.set(name, (totals.get(name) ?? 0) + count);
  }
  return [...totals].map(([name, count]) => ({ name, count }));
}
