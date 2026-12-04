import test from 'node:test';
import assert from 'node:assert/strict';
import { researchExport } from '../research/export.mjs';

test('export contains only sample fields, labels unavailable data and excludes secrets', () => {
  const input = {name:'A',handle:'@a',snapshotAt:'2026-11-08T00:00:00Z',source:'Browser page',coverage:'one visible post',password:'secret',posts:[{id:'123',text:'Hello',createdAt:'2026-11-07T18:35:13Z',timeSource:'page',likes:0,reposts:null,replies:2,mediaKnown:true,media:[{type:'photo',width:1200,height:1500,secret:'hidden'}]}]};
  const result=researchExport(input,'Australia/Sydney');
  assert.equal(result.profile.handle,'@a'); assert.equal(result.profile.location,null);
  assert.equal(result.posts[0].timeLagos,'7 Nov 2026, 19:35');
  assert.equal(result.posts[0].timeComparison,'8 Nov 2026, 05:35');
  assert.equal(result.posts[0].url,'https://x.com/i/web/status/123');
  assert.equal(result.posts[0].media[0].previewAspectRatio,'4:5');
  assert.equal(result.posts[0].likes,0); assert.equal(result.posts[0].reposts,null);
  assert.doesNotMatch(JSON.stringify(result),/secret|hidden/);
});
