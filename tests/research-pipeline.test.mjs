import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { once } from 'node:events';
import { chromium } from 'playwright';
import { createPublicLookup, createResearchServer } from '../research/browser-server.mjs';

const chromiumOptions={headless:true,...(process.env.TEST_CHROMIUM_PATH ? {executablePath:process.env.TEST_CHROMIUM_PATH}:{})};
async function listen(t,server) {
  server.listen(0,'127.0.0.1'); await once(server,'listening');
  t.after(()=>new Promise(resolve=>{server.close(resolve);server.closeAllConnections();}));
  return `http://127.0.0.1:${server.address().port}`;
}

test('full search pipeline renders a local fixture and updates timezone analysis', async(t)=>{
  const fixture=http.createServer((req,res)=>{
    if(req.url!=='/fixture') {res.writeHead(404);return res.end();}
    res.writeHead(200,{'content-type':'text/html; charset=utf-8'});
    res.end(`<h1>Fixture profile</h1><article><a href="/fixture/status/2119136607009734978">Post</a><div data-testid="tweetText">Fixture post</div><time datetime="2026-11-07T18:35:13Z"></time><div role="group" aria-label="2 replies, 5 reposts, 12 likes"></div></article><article><a href="/fixture/status/2119136607009734988"><time datetime="2026-11-07T06:00:00Z">Time</time></a><div><a href="/other/status/1111111111111111">Quote</a><div data-testid="tweetText">Quoted text should not appear</div><video></video><div role="group" aria-label="400 likes"></div></div></article>`);
  });
  const fixtureOrigin=await listen(t,fixture);
  const lookupProfile=createPublicLookup({launch:()=>chromium.launch(chromiumOptions),profileBase:fixtureOrigin});
  const appOrigin=await listen(t,createResearchServer({lookupProfile}));
  const browser=await chromium.launch(chromiumOptions); t.after(()=>browser.close());
  const page=await browser.newPage();
  await page.goto(appOrigin); await page.locator('#risk-consent').check(); await page.locator('#username').fill('fixture'); await page.locator('#lookup-button').click();
  await page.waitForFunction(()=>document.querySelector('#lookup-status').textContent.includes('Lookup complete'),null,{timeout:15000});
  assert.equal(await page.locator('#account-handle').textContent(),'@fixture');
  assert.equal(await page.locator('#post-count').textContent(),'2');
  const texts=await page.locator('.post-text').allTextContents();
  assert.deepEqual(new Set(texts),new Set(['Fixture post','Text unavailable']));
  assert.doesNotMatch(await page.locator('#posts').textContent(),/Quoted text should not appear|400 likes/);
  assert.match(await page.locator('#summary').textContent(),/12 \(1 measured\)/);
  await page.locator('#format-filter').selectOption('Photo');
  const downloadPromise=page.waitForEvent('download');
  await page.locator('#export-results').click();
  const download=await downloadPromise;
  assert.equal(download.suggestedFilename(),'research-fixture.json');
  let chunks=''; for await (const chunk of await download.createReadStream()) chunks+=chunk;
  const exported=JSON.parse(chunks);
  assert.equal(exported.profile.handle,'@fixture'); assert.equal(exported.posts.length,2);
  assert.equal(exported.posts.find(post=>post.text===null).likes,null);
  assert.doesNotMatch(chunks,/Quoted text should not appear|400 likes/);
  await page.locator('#timezone').selectOption('Africa/Lagos');
  assert.match(await page.locator('#time-summary tr').nth(3).textContent(),/18:00–23:59\s*1\s*12 \(1 measured\)/);
  assert.match(await page.locator('#time-quality').textContent(),/Unavailable times: 0 · Estimated from post ID: 0/);
  await page.locator('#clear-live').click(); assert.equal(await page.locator('#empty-state').isVisible(),true);
});

test('browser startup problems return helpful messages without leaking raw errors',async(t)=>{
  const messages=[
    ['Looks like you launched a headed browser without having a XServer running. SECRET',/no graphical display/],
    ["Executable doesn't exist at /private/path SECRET",/npx playwright install chromium/],
    ['unknown raw detail SECRET',/Check Playwright and Chromium installation/]
  ];
  for(const [message,expected] of messages) {
    const app=createResearchServer({lookupProfile:createPublicLookup({launch:async()=>{throw new Error(message);}})});
    const origin=await listen(t,app);
    const response=await fetch(`${origin}/api/lookup`,{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify({username:'fixture',confirmed:true})});
    assert.equal(response.status,502);
    const json=await response.json(); assert.match(json.error,expected); assert.doesNotMatch(json.error,/SECRET|private\/path/);
  }
});

test('unavailable profile returns a clear error and closes the browser',async(t)=>{
  const fixture=http.createServer((req,res)=>{res.writeHead(404,{'content-type':'text/html'});res.end('<h1>Not found</h1>');});
  const fixtureOrigin=await listen(t,fixture);
  let browser;
  const lookup=createPublicLookup({profileBase:fixtureOrigin,launch:async()=>{browser=await chromium.launch(chromiumOptions);return browser;}});
  const origin=await listen(t,createResearchServer({lookupProfile:lookup}));
  const response=await fetch(`${origin}/api/lookup`,{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify({username:'fixture',confirmed:true})});
  assert.equal(response.status,502); assert.match((await response.json()).error,/X returned HTTP 404/);
  assert.equal(browser.isConnected(),false);
});

test('an empty page stops safely and explains that access may be blocked',async(t)=>{
  const fixture=http.createServer((req,res)=>{res.writeHead(200,{'content-type':'text/html'});res.end('<h1>No public posts</h1>');});
  const fixtureOrigin=await listen(t,fixture);
  let browser;
  const lookup=createPublicLookup({profileBase:fixtureOrigin,visibleTimeout:250,launch:async()=>{browser=await chromium.launch(chromiumOptions);return browser;}});
  const origin=await listen(t,createResearchServer({lookupProfile:lookup}));
  const response=await fetch(`${origin}/api/lookup`,{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify({username:'fixture',confirmed:true})});
  assert.equal(response.status,502); assert.match((await response.json()).error,/No public posts were visible/);
  assert.equal(browser.isConnected(),false);
});
