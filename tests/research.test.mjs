import test from 'node:test';
import assert from 'node:assert/strict';
import { ratio, formatPost, dateInZone, summarize, sortedPosts } from '../research/analysis.mjs';
import { samples } from '../research/data.mjs';

test('aspect ratios reduce correctly; invalid or missing dimensions are unknown', () => {
  assert.equal(ratio(1920, 1080), '16:9'); assert.equal(ratio(1200, 1500), '4:5');
  for (const dimensions of [[null, 20], [0, 3], [-1, 9], [1.5, 9], [NaN, 4]]) assert.equal(ratio(...dimensions), 'Unknown');
});
test('format classification includes text, single and multiple media', () => {
  assert.equal(formatPost([]), 'Text only'); assert.equal(formatPost([{type:'photo'}]), 'Photo');
  assert.equal(formatPost([{type:'video'}, {type:'photo'}]), 'Multiple media');
  assert.equal(formatPost([{type:'animated_gif'}]), 'GIF'); assert.equal(formatPost([{type:'other'}]), 'Other media');
});
test('timezones account for DST and reject invalid dates or zones', () => {
  assert.equal(dateInZone('2026-01-02T12:00:00Z','Africa/Lagos'), '2 Jan 2026, 13:00');
  assert.equal(dateInZone('2026-01-02T12:00:00Z','Australia/Sydney'), '2 Jan 2026, 23:00');
  assert.equal(dateInZone('2026-07-02T12:00:00Z','Australia/Sydney'), '2 Jul 2026, 22:00');
  assert.equal(dateInZone('bad','Africa/Lagos'), 'Unknown time'); assert.equal(dateInZone(null,'Africa/Lagos'), 'Unknown time'); assert.equal(dateInZone('2026-01-01T00:00:00Z','Bad/Zone'), 'Unknown time');
});
test('summary handles missing metrics and empty data without changing original data', () => {
  const input = [{media:[],likes:2},{media:[],likes:8},{media:[],likes:null},{media:[{type:'photo'}],likes:undefined}];
  assert.deepEqual(summarize(input), [{type:'Text only',postCount:3,measuredCount:2,medianLikes:5},{type:'Photo',postCount:1,measuredCount:0,medianLikes:null}]);
  assert.deepEqual(summarize([]), []); assert.deepEqual(input.map(x=>x.likes),[2,8,null,undefined]);
});
test('fixture counts, chronological order and median reconcile', () => {
  const posts = samples[0].posts;
  assert.equal(posts.length, 6); assert.equal(sortedPosts([...posts].reverse())[0].id, 'n6');
  assert.deepEqual(summarize(posts).find(r=>r.type==='Text only'), {type:'Text only',postCount:2,measuredCount:2,medianLikes:32});
  assert.equal(summarize(posts).reduce((n,row)=>n+row.postCount,0),posts.length);
  assert.deepEqual(samples[1].posts.find(p=>p.id==='f3').media.map(m=>m.type),['video','photo']);
});
