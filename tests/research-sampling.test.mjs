import test from 'node:test';
import assert from 'node:assert/strict';
import { collectSample } from '../research/sampling.mjs';
const post = (id, createdAt = '2026-01-01T00:00:00Z') => ({ id, createdAt });

test('collects bounded fixture pages, deduplicates IDs, sorts dates, reports unknown times', async () => {
  const pages = { first: { posts: [post('older'), post('unknown', null)], nextCursor: 'next' }, next: { posts: [post('older'), post('newer', '2026-01-02T00:00:00Z')], nextCursor: null } };
  const result = await collectSample(async ({ cursor }) => pages[cursor ?? 'first']);
  assert.deepEqual(result.posts.map(p => p.id), ['newer', 'older', 'unknown']);
  assert.equal(result.pages, 2);
  assert.equal(result.reason, 'source_exhausted');
  assert.deepEqual(result.coverage, { earliest: '2026-01-01T00:00:00.000Z', latest: '2026-01-02T00:00:00.000Z', unknownTimes: 1, sourceExhausted: true, platformHistoryComplete: 'unknown' });
});
test('reports page and post limits without claiming complete history', async () => {
  const source = async () => ({ posts: [post('a'), post('b')], nextCursor: 'more' });
  assert.equal((await collectSample(source, { maxPages: 1 })).reason, 'page_limit');
  const capped = await collectSample(source, { maxPosts: 1 });
  assert.equal(capped.reason, 'post_limit'); assert.equal(capped.posts.length, 1);
  assert.equal(capped.coverage.sourceExhausted, false);
});
test('detects repeated cursors and malformed pages, retains only previously valid data', async () => {
  const repeated = await collectSample(async () => ({ posts: [post('a')], nextCursor: 'same' }));
  assert.equal(repeated.reason, 'repeated_cursor'); assert.equal(repeated.posts.length, 1);
  let count = 0;
  const malformed = await collectSample(async () => ++count === 1 ? { posts: [post('a')], nextCursor: 'next' } : { posts: [{ id: '' }], nextCursor: null });
  assert.equal(malformed.reason, 'invalid_page'); assert.equal(malformed.posts.length, 1);
});
test('cancels a hanging provider without waiting or exposing errors', async () => {
  const controller = new AbortController();
  const result = collectSample(() => new Promise(() => {}), { signal: controller.signal });
  controller.abort();
  assert.equal((await result).reason, 'cancelled');
  assert.equal((await collectSample(async () => { throw new Error('sensitive provider detail'); })).reason, 'source_error');
});
test('requires valid bounds and never calls provider if already cancelled', async () => {
  await assert.rejects(collectSample(async () => ({}), { maxPosts: 0 }), TypeError);
  const controller = new AbortController(); controller.abort();
  const result = await collectSample(() => { throw Error('must not run'); }, { signal: controller.signal });
  assert.equal(result.reason, 'cancelled'); assert.equal(result.pages, 0);
});
