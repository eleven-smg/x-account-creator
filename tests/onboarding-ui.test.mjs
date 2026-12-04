import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { chromium } from 'playwright';

test('optional manual checklist tracks done/skipped and resets on reload', async t => {
  const server=spawn('python3',['-u','server.py','--port','0','--no-browser']);
  t.after(()=>server.kill());
  const url=await new Promise((resolve,reject)=>{server.stdout.once('data',data=>{const m=data.toString().match(/http:\/\/127\.0\.0\.1:\d+\//);m?resolve(m[0]):reject(Error('No server URL'));});server.once('error',reject);server.once('exit',()=>reject(Error('Server exited')));});
  const browser=await chromium.launch({headless:true,...(process.env.TEST_CHROMIUM_PATH?{executablePath:process.env.TEST_CHROMIUM_PATH}:{})});t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:1440,height:1000}});await page.goto(url);await page.locator('.onboarding summary').click();
  assert.match(await page.locator('#onboarding-status').textContent(),/0 done · 0 skipped · 3 not started/);
  await page.locator('#profile-check').selectOption('done');await page.locator('#security-check').selectOption('skipped');
  assert.match(await page.locator('#onboarding-status').textContent(),/1 done · 1 skipped · 1 not started/);
  if(process.env.VISUAL_TEST_DIR) await page.screenshot({path:`${process.env.VISUAL_TEST_DIR}/onboarding-desktop.png`,fullPage:true});
  await page.setViewportSize({width:390,height:844});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  if(process.env.VISUAL_TEST_DIR) await page.screenshot({path:`${process.env.VISUAL_TEST_DIR}/onboarding-mobile.png`,fullPage:true});
  await page.setViewportSize({width:1440,height:1000});await page.emulateMedia({colorScheme:'dark'});
  if(process.env.VISUAL_TEST_DIR) await page.screenshot({path:`${process.env.VISUAL_TEST_DIR}/onboarding-dark.png`,fullPage:true});
  await page.locator('#onboarding-reset').click();assert.match(await page.locator('#onboarding-status').textContent(),/0 done · 0 skipped · 3 not started/);
  await page.locator('#profile-check').selectOption('done');await page.reload();await page.locator('.onboarding summary').click();assert.equal(await page.locator('#profile-check').inputValue(),'not-started');
});
