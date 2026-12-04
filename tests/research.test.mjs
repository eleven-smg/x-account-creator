import test from 'node:test';
import assert from 'node:assert/strict';
import { ratio, formatPost, dateInZone, summarize, sortedPosts, summarizePostingTimes, experimentPrompt } from '../research/analysis.mjs';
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
  assert.equal(dateInZone('bad','Africa/Lagos'), 'Unknown time'); assert.equal(dateInZone('2026-01-01T00:00:00Z','Bad/Zone'), 'Unknown time');
});
test('summary handles missing metrics and empty data without changing original data', () => {
  const input = [{media:[],likes:2},{media:[],likes:8},{media:[],likes:null},{media:[{type:'photo'}],likes:undefined}];
  assert.deepEqual(summarize(input), [{type:'Text only',postCount:3,measuredCount:2,medianValue:5},{type:'Photo',postCount:1,measuredCount:0,medianValue:null}]);
  assert.deepEqual(summarize([]), []); assert.deepEqual(input.map(x=>x.likes),[2,8,null,undefined]);
});
test('fixture counts, chronological order and median reconcile', () => {
  const posts = samples[0].posts;
  assert.equal(posts.length, 6); assert.equal(sortedPosts([...posts].reverse())[0].id, 'n6');
  assert.deepEqual(summarize(posts).find(r=>r.type==='Text only'), {type:'Text only',postCount:2,measuredCount:2,medianValue:32});
  assert.equal(summarize(posts).reduce((n,row)=>n+row.postCount,0),posts.length);
  assert.deepEqual(samples[1].posts.find(p=>p.id==='f3').media.map(m=>m.type),['video','photo']);
});

test('posting-time summary reconciles missing metrics, estimated and unknown timestamps', () => {
  const posts = [
    {createdAt:'2026-01-01T00:00:00Z',likes:2},
    {createdAt:'2026-01-01T05:59:00Z',likes:8,timeSource:'post-id'},
    {createdAt:'2026-01-01T06:00:00Z',likes:null},
    {createdAt:'2026-01-01T12:00:00Z',likes:0},
    {createdAt:'2026-01-01T18:00:00Z',likes:9},
    {createdAt:null,likes:100}, {createdAt:'bad',likes:10}
  ];
  const result = summarizePostingTimes(posts,'UTC');
  assert.deepEqual(result.rows.map(r=>r.postCount),[2,1,1,1]);
  assert.deepEqual(result.rows.map(r=>r.medianValue),[5,null,0,9]);
  assert.deepEqual(result.rows.map(r=>r.measuredCount),[2,0,1,1]);
  assert.equal(result.unknownCount,2); assert.equal(result.estimatedCount,1);
  assert.equal(result.rows.reduce((n,row)=>n+row.postCount,0)+result.unknownCount,posts.length);
  assert.deepEqual(summarizePostingTimes(posts,'Bad/Zone').rows.map(r=>r.postCount),[0,0,0,0]);
  assert.equal(summarizePostingTimes(posts,'Bad/Zone').unknownCount,posts.length);
});
test('posting-time summary uses selected timezone and DST boundaries', () => {
  const posts=[{createdAt:'2026-01-01T12:30:00Z',likes:1},{createdAt:'2026-07-01T12:30:00Z',likes:3}];
  assert.deepEqual(summarizePostingTimes(posts,'UTC').rows.map(r=>r.postCount),[0,0,2,0]);
  assert.deepEqual(summarizePostingTimes(posts,'Australia/Sydney').rows.map(r=>r.postCount),[0,0,0,2]);
  const crossing=[{createdAt:'2026-01-01T13:30:00Z',likes:1},{createdAt:'2026-07-01T13:30:00Z',likes:3}];
  assert.deepEqual(summarizePostingTimes(crossing,'Australia/Sydney').rows.map(r=>r.postCount),[1,0,0,1]);
  assert.deepEqual(summarizePostingTimes([],'UTC').rows.map(r=>r.medianValue),[null,null,null,null]);
});

test('experiment prompts require two measured posts in each known format', () => {
  assert.match(experimentPrompt([{media:[],mediaKnown:false,likes:8}]),/Not enough comparable/);
  const posts=[{media:[{type:'photo'}],likes:10},{media:[{type:'photo'}],likes:20},{media:[{type:'video'}],likes:4},{media:[{type:'video'}],likes:6},{media:[{type:'video'}],likes:null}];
  const prompt=experimentPrompt(posts);
  assert.match(prompt,/Photo and Video/); assert.match(prompt,/15 \(2 measured\)/); assert.match(prompt,/5 \(2 measured\)/);
  assert.match(prompt,/similarly aged posts/); assert.match(prompt,/does not establish a cause/);
});


test('observation metrics switch between likes, replies and reposts without treating missing as zero', () => {
  const posts=[{media:[{type:'photo'}],createdAt:'2026-01-01T12:00:00Z',likes:3,replies:0,reposts:1},{media:[{type:'photo'}],createdAt:'2026-01-01T12:30:00Z',likes:9,replies:null,reposts:3}];
  assert.equal(summarize(posts,'replies')[0].medianValue,0);
  assert.equal(summarize(posts,'replies')[0].measuredCount,1);
  assert.equal(summarize(posts,'reposts')[0].medianValue,2);
  assert.equal(summarizePostingTimes(posts,'UTC','reposts').rows[2].medianValue,2);
  assert.equal(summarize(posts,'not-a-metric')[0].medianValue,6);
  assert.match(experimentPrompt(posts,'replies'),/Not enough comparable/);
});
