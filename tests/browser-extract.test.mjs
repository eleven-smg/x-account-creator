import test from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { extractVisiblePosts, inferredPostTime } from '../research/extract.mjs';
import { formatPost } from '../research/analysis.mjs';

test('post ID time is bounded, safe and only used as a fallback', () => {
  assert.equal(inferredPostTime('2119136607009734978', Date.parse('2026-11-30T00:00:00Z')), '2026-11-07T18:35:13.422Z');
  assert.equal(inferredPostTime('42'), null); assert.equal(inferredPostTime('not-a-number'), null);
  assert.equal(inferredPostTime('2119136607009734978', Date.parse('2020-01-01T00:00:00Z')), null);
  assert.equal(formatPost([], false), 'Not determined');
});
test('visible extraction separates primary posts from nested quoted posts', async () => {
  const browser = await chromium.launch({ headless:true, ...(process.env.TEST_CHROMIUM_PATH ? {executablePath:process.env.TEST_CHROMIUM_PATH} : {}) });
  try {
    const page = await browser.newPage();
    await page.setContent(`<h1>Test account</h1><article><a href="/Tester/status/2119136607009734978">Date</a><div lang="en" dir="auto">Test post</div><div role="group" aria-label="12 replies, 1,234 reposts, 56 likes"></div><article><a href="/Other/status/2119136607009734999">Quote</a><div lang="en" dir="auto">Other author</div><video></video></article></article><article><a href="/Tester/status/2119136607009734988">Date</a><div lang="en" dir="auto">Another</div><time datetime="2026-11-06T12:00:00Z"></time><video></video></article>`);
    const result=await page.evaluate(extractVisiblePosts, 'Tester');
    assert.equal(result.name,'Test account'); assert.equal(result.posts.length,2);
    assert.equal(result.posts[0].text,'Test post'); assert.equal(result.posts[0].replies,12); assert.equal(result.posts[0].reposts,1234); assert.equal(result.posts[0].likes,56);
    assert.equal(result.posts[0].media.length,0); assert.equal(result.posts[0].mediaKnown,false); assert.equal(result.posts[0].createdAt,null);
    assert.equal(result.posts[1].createdAt,'2026-11-06T12:00:00Z'); assert.equal(result.posts[1].media[0].type,'video');
    assert.equal(result.posts[1].likes,null);
  } finally { await browser.close(); }
});

test('extractor ignores hidden articles, accepts query links and leaves ambiguous metrics unknown', async () => {
  const browser = await chromium.launch({headless:true,...(process.env.TEST_CHROMIUM_PATH ? {executablePath:process.env.TEST_CHROMIUM_PATH} : {})});
  try {
    const page = await browser.newPage();
    await page.setContent(`<h1>Fixture</h1><article style="display:none"><a href="/tester/status/1111111111111111">Hidden</a><div data-testid="tweetText">hidden</div></article><article><a href="/tester/status/2119136607009734978?s=20">Date</a><div data-testid="tweetText">Visible</div><div role="group" aria-label="1.2 likes, 2.5K reposts, 4 replies"></div></article>`);
    const result = await page.evaluate(extractVisiblePosts,'tester');
    assert.equal(result.posts.length,1); assert.equal(result.posts[0].text,'Visible');
    assert.equal(result.posts[0].likes,null); assert.equal(result.posts[0].reposts,null); assert.equal(result.posts[0].replies,4);
  } finally { await browser.close(); }
});

test('primary timestamp permalink prevents attributed quoted or reposted content', async () => {
  const browser = await chromium.launch({headless:true,...(process.env.TEST_CHROMIUM_PATH ? {executablePath:process.env.TEST_CHROMIUM_PATH} : {})});
  try {
    const page=await browser.newPage();
    await page.setContent(`<h1>Fixture</h1>
      <article><a href="/Other/status/1111111111111111"><time datetime="2026-01-01T00:00:00Z">Other</time></a><div data-testid="tweetText">Not ours</div><div><a href="/Tester/status/2222222222222222">Quoted tester</a></div></article>
      <article><a href="/Tester/status/3333333333333333"><time datetime="2026-01-02T00:00:00Z">Our original</time></a><div data-testid="tweetText">Our post</div><div><a href="/Other/status/4444444444444444">Quoted other</a><video></video><div data-testid="tweetText">Quoted text</div><div role="group" aria-label="400 likes"></div></div></article>
      <article><a href="/Other/status/5555555555555555">Other no clock</a><div><a href="/Tester/status/6666666666666666">Ambiguous quote</a></div></article>
      <article><a href="/Tester/status/7777777777777777">Unambiguous without time</a><div data-testid="tweetText">Safe fallback</div></article>
      <article><a href="/Tester/status/7777777777777777">Duplicate</a></article>
      <article><a href="/Tester/status/8888888888888888"><time datetime="2026-01-03T00:00:00Z">Our quote-only post</time></a><div><a href="/Other/status/9999999999999999">Quote</a><div data-testid="tweetText">Only quoted text</div></div></article>`);
    const result=await page.evaluate(extractVisiblePosts,'Tester');
    assert.deepEqual(result.posts.map(post=>post.id),['3333333333333333','7777777777777777','8888888888888888']);
    assert.equal(result.posts[0].text,'Our post');assert.equal(result.posts[0].createdAt,'2026-01-02T00:00:00Z');
    assert.equal(result.posts[0].media.length,0);assert.equal(result.posts[0].mediaKnown,false);assert.equal(result.posts[0].likes,null);
    assert.equal(result.posts[1].text,'Safe fallback');assert.equal(result.posts[1].createdAt,null);
    assert.equal(result.posts[2].text,'');
  } finally { await browser.close(); }
});
