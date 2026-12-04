import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { chromium } from 'playwright';
import { createResearchServer } from '../research/browser-server.mjs';

test('posting-time table updates with selected timezone and separates missing times', async (t) => {
  const account={name:'Fixture account',handle:'@fixture',bio:'Synthetic test only',followers:null,coverage:'3 visible fixture posts',snapshotAt:'2026-01-02T12:00:00Z',posts:[
    {id:'1',text:'First',createdAt:'2026-01-01T12:00:00Z',likes:12,reposts:null,replies:1,media:[],mediaKnown:false,timeSource:'page'},
    {id:'2',text:'Second',createdAt:'2026-01-01T13:30:00Z',likes:30,reposts:null,replies:0,media:[],mediaKnown:false,timeSource:'post-id'},
    {id:'3',text:'Unknown',createdAt:null,likes:15,reposts:null,replies:0,media:[],mediaKnown:false,timeSource:'unknown'}
  ]};
  const server=createResearchServer({lookupProfile:async()=>account});
  server.listen(0,'127.0.0.1'); await once(server,'listening');
  t.after(()=>new Promise(resolve=>server.close(resolve)));
  const browser=await chromium.launch({headless:true,...(process.env.TEST_CHROMIUM_PATH ? {executablePath:process.env.TEST_CHROMIUM_PATH}: {})});
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:1440,height:1000}});
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  await page.locator('#risk-consent').check(); await page.locator('#username').fill('fixture'); await page.locator('#lookup-button').click();
  await page.locator('#time-summary tr').first().waitFor();
  const rows=()=>page.locator('#time-summary tr').allTextContents();
  const sydney=await rows();
  assert.match(sydney[0],/00:00–05:59\s*1\s*30/); assert.match(sydney[3],/18:00–23:59\s*1\s*12/);
  assert.match(await page.locator('#time-quality').textContent(),/Unavailable times: 1 · Estimated from post ID: 1/);
  assert.match(await page.locator('#summary-window').textContent(),/1 Jan 2026, 12:00 – 1 Jan 2026, 13:30 UTC/);
  await page.locator('#timezone').selectOption('UTC');
  const utc=await rows(); assert.match(utc[2],/12:00–17:59\s*2\s*21 \(2 measured\)/);
  assert.match(await page.locator('#time-zone-summary').textContent(),/UTC \(selected timezone\)/);
  await page.locator('#observation-metric').selectOption('replies');
  assert.match(await page.locator('#observation-description').textContent(),/Median replies/);
  assert.match((await rows())[2],/12:00–17:59\s*2\s*0.5 \(2 measured\)/);
  assert.deepEqual(await page.locator('.observation-metric-heading').allTextContents(),['Median replies','Median replies']);
  await page.locator('#observation-metric').selectOption('reposts');
  assert.match((await rows())[2],/12:00–17:59\s*2\s*Not available/);
  await page.locator('#observation-metric').selectOption('likes');
  await page.locator('#timezone').selectOption('Africa/Lagos');
  assert.match(await page.locator('#time-zone-summary').textContent(),/Africa\/Lagos \(selected timezone\)/);
  assert.match((await rows())[2],/12:00–17:59\s*2\s*21 \(2 measured\)/);
  if (process.env.VISUAL_TEST_DIR) await page.screenshot({path:`${process.env.VISUAL_TEST_DIR}/research-time-desktop.png`,fullPage:true});
  await page.setViewportSize({width:390,height:844});
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth),true);
  if (process.env.VISUAL_TEST_DIR) await page.screenshot({path:`${process.env.VISUAL_TEST_DIR}/research-time-mobile.png`,fullPage:true});
  await page.setViewportSize({width:1440,height:1000}); await page.emulateMedia({colorScheme:'dark'});
  if (process.env.VISUAL_TEST_DIR) await page.screenshot({path:`${process.env.VISUAL_TEST_DIR}/research-time-dark.png`,fullPage:true});
});
