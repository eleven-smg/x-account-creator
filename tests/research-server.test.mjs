import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { once } from 'node:events';
import { createResearchServer } from '../research/browser-server.mjs';

async function start(t, lookupProfile) {
  const server = createResearchServer({lookupProfile});
  server.listen(0, '127.0.0.1'); await once(server, 'listening');
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const host = `127.0.0.1:${server.address().port}`;
  const request = (method, path, body, overrides={}) => new Promise((resolve, reject) => {
    const headers = {host, origin:`http://${host}`, 'content-type':'application/json', ...overrides};
    const req = http.request({host:'127.0.0.1', port:server.address().port, method, path, headers}, (res) => {
      let text=''; res.setEncoding('utf8'); res.on('data',(chunk)=>{text+=chunk});
      res.on('end',()=>resolve({status:res.statusCode,headers:res.headers,text}));
    });
    req.on('error',reject); if(body !== undefined) req.write(body); req.end();
  });
  return request;
}
const valid = JSON.stringify({username:'@Example',confirmed:true});

test('local server rejects untrusted or invalid requests before lookup', async (t) => {
  let calls=0; const request=await start(t, async()=>{calls++; return {}});
  const page=await request('GET','/'); assert.equal(page.status,200);
  assert.equal(page.headers['cache-control'],'no-store');
  assert.match(page.headers['content-security-policy'], /frame-ancestors 'none'/);
  assert.equal((await request('GET','/../package.json')).status,404);
  assert.equal((await request('POST','/api/lookup',valid,{host:'evil.invalid'})).status,403);
  assert.equal((await request('POST','/api/lookup',valid,{origin:'http://evil.invalid'})).status,403);
  assert.equal((await request('POST','/api/lookup',valid,{'sec-fetch-site':'cross-site'})).status,403);
  assert.equal((await request('POST','/api/lookup',valid,{'content-type':'text/plain'})).status,415);
  for (const body of ['{', JSON.stringify({username:'a',confirmed:false}), JSON.stringify({username:'../bad',confirmed:true}), JSON.stringify({username:'a',confirmed:true,extra:1}), 'x'.repeat(1025)]) {
    assert.equal((await request('POST','/api/lookup',body)).status,400);
  }
  assert.equal(calls,0);
});

test('local server normalizes a valid handle and returns the injected fixture', async (t) => {
  let seen; const request=await start(t, async (name)=>{seen=name; return {handle:`@${name}`,posts:[]}});
  const result=await request('POST','/api/lookup',valid);
  assert.equal(result.status,200); assert.equal(seen,'Example');
  assert.deepEqual(JSON.parse(result.text),{account:{handle:'@Example',posts:[]}});
});

test('concurrent lookups are rejected and an error releases the busy lock without leaking details', async (t) => {
  let release, markEntered; let calls=0;
  const blocked=new Promise((resolve)=>{release=resolve});
  const entered=new Promise((resolve)=>{markEntered=resolve});
  const request=await start(t, async()=>{calls++; if(calls===1) {markEntered(); await blocked; throw new Error('secret failure details');} return {handle:'@Example'};});
  const first=request('POST','/api/lookup',valid);
  // Wait for the first injected lookup to start before sending the second request.
  await entered;
  try { assert.equal((await request('POST','/api/lookup',valid)).status,409); } finally { release(); }
  const failure=await first; assert.equal(failure.status,502); assert.doesNotMatch(failure.text,/secret failure details/);
  assert.equal((await request('POST','/api/lookup',valid)).status,200);
});

test('search UI labels previous results if a new lookup fails', async (t) => {
  const {chromium} = await import('playwright');
  const browser = await chromium.launch({headless:true, ...(process.env.TEST_CHROMIUM_PATH ? {executablePath:process.env.TEST_CHROMIUM_PATH} : {})});
  t.after(()=>browser.close());
  const account={name:'Example',handle:'@example',bio:'',followers:null,posts:[],coverage:'0 visible posts',snapshotAt:'2026-11-01T12:00:00Z'};
  const server=createResearchServer({lookupProfile:async(name)=>{if(name==='example') return account; throw new Error('private failure');}});
  server.listen(0,'127.0.0.1'); await once(server,'listening');
  t.after(()=>new Promise((resolve)=>server.close(resolve)));
  const page=await browser.newPage();
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  await page.locator('#risk-consent').check();
  await page.locator('#username').fill('example'); await page.locator('#lookup-button').click();
  await page.locator('#account-handle').waitFor({state:'visible'});
  assert.equal(await page.locator('#account-handle').textContent(),'@example');
  await page.locator('#username').fill('other'); await page.locator('#lookup-button').click();
  await page.waitForFunction(()=>document.querySelector('#lookup-status').textContent.includes('Previous results'));
  assert.match(await page.locator('#lookup-status').textContent(),/Previous results for @example are still shown/);
  assert.equal(await page.locator('#account-handle').textContent(),'@example');
  await page.locator('#clear-live').click();
  assert.equal(await page.locator('#account-handle').textContent(),'');
  assert.equal(await page.locator('#empty-state').isVisible(),true);
});
