import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { chromium } from 'playwright';
import { createResearchServer } from '../research/browser-server.mjs';

test('manual experiment plan validates choices, renders safely and clears without saving', async t => {
  const account={name:'Fixture profile',handle:'@fixture',bio:'Synthetic test',followers:null,coverage:'fixture only',snapshotAt:'2026-11-08T00:00:00Z',posts:[]};
  const server=createResearchServer({lookupProfile:async()=>account});server.listen(0,'127.0.0.1');await once(server,'listening');
  t.after(()=>new Promise(resolve=>{server.close(resolve);server.closeAllConnections();}));
  const browser=await chromium.launch({headless:true,...(process.env.TEST_CHROMIUM_PATH?{executablePath:process.env.TEST_CHROMIUM_PATH}:{})});t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:1440,height:1000}});
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  await page.locator('#risk-consent').check();await page.locator('#username').fill('fixture');await page.locator('#lookup-button').click();await page.locator('#results').waitFor({state:'visible'});
  await page.locator('#plan-start').fill('2026-12-02');await page.locator('#plan-end').fill('2026-12-01');
  await page.locator('#planner-form button[type=submit]').click();assert.match(await page.locator('#plan-output').textContent(),/valid date range/);
  await page.locator('#plan-end').fill('2026-12-20');await page.locator('#plan-b').selectOption('Text only');await page.locator('#planner-form button[type=submit]').click();assert.match(await page.locator('#plan-output').textContent(),/two different formats/);
  await page.locator('#plan-b').selectOption('Photo');await page.locator('#plan-metric').selectOption('Replies');await page.locator('#plan-age').fill('3');await page.locator('#planner-form button[type=submit]').click();
  const output=await page.locator('#plan-output').textContent();assert.match(output,/Hypothesis/);assert.match(output,/2026-12-02 to 2026-12-20/);assert.match(output,/median replies.*3 days/);assert.match(output,/manually/);
  if(process.env.VISUAL_TEST_DIR) await page.screenshot({path:`${process.env.VISUAL_TEST_DIR}/planner-desktop.png`,fullPage:true});
  await page.setViewportSize({width:390,height:844});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  if(process.env.VISUAL_TEST_DIR) await page.screenshot({path:`${process.env.VISUAL_TEST_DIR}/planner-mobile.png`,fullPage:true});
  await page.setViewportSize({width:1440,height:1000});await page.emulateMedia({colorScheme:'dark'});
  if(process.env.VISUAL_TEST_DIR) await page.screenshot({path:`${process.env.VISUAL_TEST_DIR}/planner-dark.png`,fullPage:true});
  await page.locator('#clear-plan').click();assert.equal(await page.locator('#plan-output').textContent(),'');
  await page.reload();assert.equal(await page.locator('#plan-output').textContent(),'');
});
