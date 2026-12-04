import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { chromium } from 'playwright';
import { createResearchServer } from '../research/browser-server.mjs';

test('saving an experiment plan is explicit, recoverable and deletable', async t => {
  const account={name:'Fixture profile',handle:'@fixture',bio:'Synthetic test',followers:null,coverage:'fixture only',snapshotAt:'2026-11-08T00:00:00Z',posts:[]};
  const server=createResearchServer({lookupProfile:async()=>account});server.listen(0,'127.0.0.1');await once(server,'listening');
  t.after(()=>new Promise(resolve=>{server.close(resolve);server.closeAllConnections();}));
  const browser=await chromium.launch({headless:true,...(process.env.TEST_CHROMIUM_PATH?{executablePath:process.env.TEST_CHROMIUM_PATH}:{})});t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:1440,height:1000}});
  const url=`http://127.0.0.1:${server.address().port}/`;
  async function lookup(){await page.locator('#risk-consent').check();await page.locator('#username').fill('fixture');await page.locator('#lookup-button').click();await page.locator('#planner-title').waitFor();}
  await page.goto(url);assert.equal(await page.locator('#empty-state').isVisible(),true);await page.locator('#load-plan').click();assert.match(await page.locator('#storage-status').textContent(),/No saved plan/);
  await page.locator('#plan-start').fill('2026-12-02');await page.locator('#plan-end').fill('2026-12-20');await page.locator('#plan-metric').selectOption('Replies');await page.locator('#plan-age').fill('3');
  assert.equal(await page.evaluate(()=>localStorage.length),0);await page.locator('#save-plan').click();assert.match(await page.locator('#storage-status').textContent(),/Plan saved/);
  const stored=await page.evaluate(()=>localStorage.getItem('research-lab.manual-plan.v1'));assert.doesNotMatch(stored,/fixture|account|caption|post/);assert.match(stored,/Replies/);
  if(process.env.VISUAL_TEST_DIR) await page.screenshot({path:`${process.env.VISUAL_TEST_DIR}/storage-desktop.png`,fullPage:true});
  await page.setViewportSize({width:390,height:844});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  if(process.env.VISUAL_TEST_DIR) await page.screenshot({path:`${process.env.VISUAL_TEST_DIR}/storage-mobile.png`,fullPage:true});
  await page.setViewportSize({width:1440,height:1000});await page.emulateMedia({colorScheme:'dark'});
  if(process.env.VISUAL_TEST_DIR) await page.screenshot({path:`${process.env.VISUAL_TEST_DIR}/storage-dark.png`,fullPage:true});
  await page.reload();assert.equal(await page.locator('#plan-start').inputValue(),'');await page.locator('#load-plan').click();
  assert.equal(await page.locator('#plan-start').inputValue(),'2026-12-02');assert.equal(await page.locator('#plan-metric').inputValue(),'Replies');
  await page.locator('#clear-plan').click();assert.notEqual(await page.evaluate(()=>localStorage.getItem('research-lab.manual-plan.v1')),null);
  await page.locator('#delete-plan').click();assert.equal(await page.evaluate(()=>localStorage.getItem('research-lab.manual-plan.v1')),null);
  assert.match(await page.locator('#storage-status').textContent(),/deleted/);
});
