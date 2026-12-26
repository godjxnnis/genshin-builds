import { test } from 'node:test';
import assert from 'node:assert/strict';
import { importProgress, loadProgress, parseProgress, percent } from './exploration-progress.ts';

const store = new Map<string, string>();
globalThis.localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
} as Storage;

test('invalid import is rejected and keeps stored progress', () => {
  assert.equal(importProgress('{"mondstadt":["a"]}'), true);
  assert.equal(importProgress('{"mondstadt":"broken"}'), false);
  assert.equal(importProgress('not json'), false);
  assert.deepEqual(loadProgress(), { mondstadt: ['a'] });
});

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
