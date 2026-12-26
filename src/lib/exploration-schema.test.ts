import { test } from 'node:test';
import assert from 'node:assert/strict';
import { regionSchema } from './exploration-schema.ts';

const fact = { text: 'Fact', source: 'https://example.com', verified: true };
const valid = {
  name: 'Test',
  order: 1,
  version: '1.0',
  accent: '#5fe0c4',
  overview: fact,
  unlock: [],
  areas: [{ ...fact, name: 'Area', version: '1.0', kind: 'area' }],
  mechanics: [],
  statue: [],
  characters: [],
  gadgets: [],
  checklist: [{ ...fact, id: 'a' }],
};

const fails = (data: unknown) => assert.equal(regionSchema.safeParse(data).success, false);

test('valid region parses', () => {
  assert.equal(regionSchema.safeParse(valid).success, true);
});

test('unverified fact may omit source', () => {
  assert.equal(regionSchema.safeParse({ ...valid, overview: { text: 'x', verified: false } }).success, true);
});

test('verified fact without source fails', () => {
  fails({ ...valid, overview: { text: 'x', verified: true } });
});

test('non-URL source fails', () => {
  fails({ ...valid, overview: { ...fact, source: 'the wiki' } });
});

test('duplicate checklist id fails', () => {
  fails({ ...valid, checklist: [{ ...fact, id: 'a' }, { ...fact, id: 'a' }] });
});

test('bad accent fails', () => {
  fails({ ...valid, accent: 'teal' });
});
