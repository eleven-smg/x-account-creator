import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { chromium } from 'playwright';
import { createResearchServer } from '../research/browser-server.mjs';

test('experiment idea is descriptive and rendered without copying post text',async(t)=>{
  const post=(id,type,likes)=>({id,text:'Fixture text',createdAt:'2026-11-07T18:35:13Z',likes,reposts:null,replies:30-likes,media:[{type,width:100,height:100}],mediaKnown:true,timeSource:'page'});
  const account={name:'Fixture profile',handle:'@fixture',bio:'Synthetic test',followers:null,coverage:'4 fixture posts',snapshotAt:'2026-11-08T00:00:00Z',posts:[post('1','photo',10),post('2','photo',20),post('3','video',4),post('4','video',6)]};
  const server=createResearchServer({lookupProfile:async()=>account});server.listen(0,'127.0.0.1');await once(server,'listening');
  t.after(()=>new Promise(resolve=>{server.close(resolve);server.closeAllConnections();}));
  const browser=await chromium.launch({headless:true,...(process.env.TEST_CHROMIUM_PATH?{executablePath:process.env.TEST_CHROMIUM_PATH}:{})});t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:1440,height:1000}});
  await page.goto(`http://127.0.0.1:${server.address().port}/`);await page.locator('#risk-consent').check();await page.locator('#username').fill('fixture');await page.locator('#lookup-button').click();
  await page.locator('#experiment-prompt').waitFor({state:'visible'});
  const text=await page.locator('#experiment-prompt').textContent();
  assert.match(text,/original-content experiment comparing Photo and Video/);assert.match(text,/15 \(2 measured\)/);assert.doesNotMatch(text,/Fixture text/);assert.match(text,/does not establish a cause/);
  await page.locator('#observation-metric').selectOption('replies');
  const replies=await page.locator('#experiment-prompt').textContent();
  assert.match(replies,/comparing Video and Photo/);assert.match(replies,/median replies were 25/);
  await page.locator('#observation-metric').selectOption('reposts');
  assert.match(await page.locator('#experiment-prompt').textContent(),/Not enough comparable/);
  await page.locator('#observation-metric').selectOption('likes');
  if(process.env.VISUAL_TEST_DIR) await page.screenshot({path:`${process.env.VISUAL_TEST_DIR}/insight-desktop.png`,fullPage:true});
  await page.setViewportSize({width:390,height:844});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  if(process.env.VISUAL_TEST_DIR) await page.screenshot({path:`${process.env.VISUAL_TEST_DIR}/insight-mobile.png`,fullPage:true});
  await page.setViewportSize({width:1440,height:1000});await page.emulateMedia({colorScheme:'dark'});
  if(process.env.VISUAL_TEST_DIR) await page.screenshot({path:`${process.env.VISUAL_TEST_DIR}/insight-dark.png`,fullPage:true});
});
