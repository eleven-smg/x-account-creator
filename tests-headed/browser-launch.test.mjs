import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { once } from 'node:events';
import { createPublicLookup, createResearchServer } from '../research/browser-server.mjs';

// This test uses the production headed launcher and only loopback HTTP fixtures.
// It is run explicitly on a graphical desktop or a virtual display, never in npm test.
async function listen(t, server) {
  server.listen(0,'127.0.0.1'); await once(server,'listening');
  t.after(()=>new Promise(resolve=>{server.close(resolve);server.closeAllConnections();}));
  return `http://127.0.0.1:${server.address().port}`;
}
test('production headed Chromium launch completes a local lookup', {timeout:30000}, async(t)=>{
  const fixture=http.createServer((req,res)=>{
    res.writeHead(200,{'content-type':'text/html; charset=utf-8'});
    res.end('<h1>Local fixture</h1><article><a href="/fixture/status/2119136607009734978">Post</a><div data-testid="tweetText">Local fixture post</div><time datetime="2026-11-07T18:35:13Z"></time><div role="group" aria-label="2 replies, 5 reposts, 12 likes"></div></article>');
  });
  const profileBase=await listen(t,fixture);
  // launch is intentionally omitted: this uses the unmodified production default.
  const app=await listen(t,createResearchServer({lookupProfile:createPublicLookup({profileBase})}));
  const response=await fetch(`${app}/api/lookup`,{method:'POST',headers:{origin:app,'content-type':'application/json'},body:JSON.stringify({username:'fixture',confirmed:true})});
  const result=await response.json();
  assert.equal(response.status,200,`Lookup failed: ${result.error || 'unknown error'}`);
  assert.equal(result.account.handle,'@fixture');
  assert.equal(result.account.posts.length,1);
  assert.equal(result.account.posts[0].text,'Local fixture post');
  assert.equal(result.account.posts[0].likes,12);
});
