import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseProgress, percent } from './exploration-progress.ts';

test('percent counts only known ids', () => {
  assert.equal(percent(['a'], ['a', 'b']), 50);
  assert.equal(percent(['a', 'stale'], ['a', 'b']), 50);
  assert.equal(percent(['a', 'a'], ['a', 'b']), 50);
  assert.equal(percent([], []), 0);
  assert.equal(percent(['a', 'b', 'c'], ['a', 'b', 'c']), 100);
});

test('parseProgress accepts region -> id list', () => {
  assert.deepEqual(parseProgress('{"mondstadt":["a","b"]}'), { mondstadt: ['a', 'b'] });
  assert.deepEqual(parseProgress(null), {});
});

test('parseProgress rejects garbage and wrong shapes', () => {
  assert.equal(parseProgress('not json'), null);
  assert.equal(parseProgress('[]'), null);
  assert.equal(parseProgress('{"mondstadt":"a"}'), null);
  assert.equal(parseProgress('{"mondstadt":[1]}'), null);
  assert.equal(parseProgress('null'), null);
});
