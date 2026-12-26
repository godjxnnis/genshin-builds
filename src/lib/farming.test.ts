import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sumCosts } from './farming.ts';

test('sumCosts adds the same item across steps and keeps first-seen order', () => {
  const total = sumCosts([
    [{ name: 'Mora', count: 20000 }, { name: 'Gem Sliver', count: 1 }],
    [{ name: 'Mora', count: 40000 }, { name: 'Boss Drop', count: 2 }],
  ]);
  assert.deepEqual(total, [
    { name: 'Mora', count: 60000 },
    { name: 'Gem Sliver', count: 1 },
    { name: 'Boss Drop', count: 2 },
  ]);
});

test('sumCosts of nothing is empty', () => {
  assert.deepEqual(sumCosts([]), []);
});
