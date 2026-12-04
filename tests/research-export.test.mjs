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

test('imports bounded untrusted snapshots using only validated fields', async () => {
  const {importResearch}=await import('../research/export.mjs');
  const raw={name:'<img src=x onerror=alert(1)>',handle:'@sample',snapshotAt:'2026-11-08T00:00:00Z',source:'Browser page',coverage:'sample',posts:[{id:'123',text:'Example',createdAt:null,timeSource:'unknown',likes:null,reposts:2,replies:0,mediaKnown:false,media:[]}]};
  const payload=researchExport(raw,'UTC'); payload.password='do not retain'; payload.posts[0].url='https://evil.invalid/';
  const loaded=importResearch(payload);
  assert.equal(loaded.imported,true); assert.equal(loaded.posts[0].text,'Example');
  assert.equal(loaded.posts[0].createdAt,null); assert.equal(loaded.posts[0].likes,null);
  assert.doesNotMatch(JSON.stringify(loaded),/do not retain|evil.invalid/);
  assert.equal(importResearch({...payload,profile:{...payload.profile,handle:'@../../x'}}),null);
  assert.equal(importResearch({...payload,posts:Array(11).fill(payload.posts[0])}),null);
  assert.equal(importResearch({...payload,posts:[payload.posts[0],payload.posts[0]]}),null);
  assert.equal(importResearch({...payload,posts:[{...payload.posts[0],likes:-1}]}),null);
  assert.equal(importResearch({...payload,posts:[{...payload.posts[0],media:[{type:'photo',previewWidth:'bad',previewHeight:2}]}]}),null);
  assert.equal(importResearch({...payload,snapshotAt:'not a time'}),null);
});
