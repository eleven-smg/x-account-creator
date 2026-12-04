import test from 'node:test';
import assert from 'node:assert/strict';
import { parseOutcomes, compareOutcomes } from '../research/manual-outcomes.mjs';
test('summarizes entered numbers, even median, zeros and missing values', () => {
  assert.deepEqual(parseOutcomes('18, 0, ?, 12'), {posts:4, measured:3, missing:1, median:12});
  assert.deepEqual(parseOutcomes('10\n20\n?'), {posts:3, measured:2, missing:1, median:15});
  assert.deepEqual(parseOutcomes('?, ?'), {posts:2, measured:0, missing:2, median:null});
  assert.equal(parseOutcomes('10,\n20').median,15);
  assert.equal(compareOutcomes('10,20','?,1').comparable,false);
  assert.equal(compareOutcomes('10,20','0,1').comparable,true);
});
test('rejects invalid, ambiguous, excessive or sensitive free text', () => {
  for(const s of ['', '1,,2','1.5,2','-1,2','1,2k','1000000001','1,secret','1,','x'.repeat(5001),Array(101).fill('1').join(',')]) assert.equal(parseOutcomes(s),null,s.slice(0,20));
  assert.equal(compareOutcomes('1,2','oops'),null);
});
