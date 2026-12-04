import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { chromium } from 'playwright';
import { createResearchServer } from '../research/browser-server.mjs';

test('compare user-entered outcomes, missing values, clearing and reload without search', async t => {
  const server=createResearchServer();server.listen(0,'127.0.0.1');await once(server,'listening');
  t.after(()=>new Promise(resolve=>{server.close(resolve);server.closeAllConnections();}));
  const browser=await chromium.launch({headless:true,...(process.env.TEST_CHROMIUM_PATH?{executablePath:process.env.TEST_CHROMIUM_PATH}:{})});t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:1440,height:1000}});await page.goto(`http://127.0.0.1:${server.address().port}/`);
  await page.locator('#outcomes-a').fill('10, 20, ?');await page.locator('#outcomes-b').fill('4, 6');await page.locator('#outcomes-form button[type=submit]').click();
  assert.match(await page.locator('#outcomes-output').textContent(),/valid plan/);
  await page.locator('#plan-start').fill('2026-12-01');await page.locator('#plan-end').fill('2026-12-20');
  await page.locator('#outcomes-form button[type=submit]').click();let text=await page.locator('#outcomes-output').textContent();
  assert.match(text,/Text only: 3 posts entered; 2 measured, 1 missing; median likes: 15/);assert.match(text,/Photo: 2 posts entered; 2 measured, 0 missing; median likes: 5/);assert.match(text,/do not establish cause/);
  if(process.env.VISUAL_TEST_DIR) await page.screenshot({path:`${process.env.VISUAL_TEST_DIR}/outcomes-desktop.png`,fullPage:true});
  await page.setViewportSize({width:390,height:844});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  if(process.env.VISUAL_TEST_DIR) await page.screenshot({path:`${process.env.VISUAL_TEST_DIR}/outcomes-mobile.png`,fullPage:true});
  await page.setViewportSize({width:1440,height:1000});await page.emulateMedia({colorScheme:'dark'});
  if(process.env.VISUAL_TEST_DIR) await page.screenshot({path:`${process.env.VISUAL_TEST_DIR}/outcomes-dark.png`,fullPage:true});
  await page.locator('#outcomes-a').fill('?, 2');await page.locator('#outcomes-form button[type=submit]').click();assert.match(await page.locator('#outcomes-output').textContent(),/Not enough measured data/);
  await page.locator('#plan-metric').selectOption('Replies');assert.equal(await page.locator('#outcomes-a').inputValue(),'');assert.equal(await page.locator('#outcomes-output').textContent(),'');
  await page.locator('#outcomes-a').fill('5');await page.locator('#outcomes-b').fill('7');assert.equal(await page.evaluate(()=>localStorage.length),0);
  await page.reload();assert.equal(await page.locator('#outcomes-a').inputValue(),'');assert.equal(await page.locator('#outcomes-b').inputValue(),'');
});
