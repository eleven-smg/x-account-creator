// Experimental loopback-only server. Public pages only; no login or bypass logic.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import { chromium } from 'playwright';
import { extractVisiblePosts, inferredPostTime } from './extract.mjs';

const root = path.dirname(fileURLToPath(import.meta.url));
const allowed = new Map([['/','index.html'],['/index.html','index.html'],['/styles.css','styles.css'],['/app.mjs','app.mjs'],['/analysis.mjs','analysis.mjs'],['/plan-storage.mjs','plan-storage.mjs'],['/manual-outcomes.mjs','manual-outcomes.mjs'],['/export.mjs','export.mjs']]);
const types = {'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.mjs':'text/javascript; charset=utf-8'};
function headers(res, type) {
  res.setHeader('Content-Type', type); res.setHeader('Cache-Control','no-store'); res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Content-Security-Policy',"default-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'");
}
function json(res, status, body) { res.statusCode=status;headers(res,'application/json; charset=utf-8');res.end(JSON.stringify(body)); }
async function readBody(req) {
  const chunks = []; let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 1024) throw new Error('Request too large.');
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}
// Only messages explicitly created by this server are shown to users.
class LookupError extends Error {}
// Parameters are injectable by local tests only, never by a request.
export function createPublicLookup({launch = () => chromium.launch({headless:false}), profileBase = 'https://x.com', navigationTimeout = 30000, visibleTimeout = 15000} = {}) {
return async function lookup(username) {
  let browser;
  try { browser = await launch(); }
  catch (error) {
    const message = String(error?.message || '');
    if (/XServer|X server|missing X server|DISPLAY/i.test(message)) throw new LookupError('Visible browser could not start: no graphical display was found. Use a desktop session or check the display setup.');
    if (/executable (doesn.t exist|not found)|browser.*not installed/i.test(message)) throw new LookupError('Chromium is not installed. Run npx playwright install chromium and try again.');
    throw new LookupError('Visible browser could not start. Check Playwright and Chromium installation.');
  }
  try {
    const context = await browser.newContext();
    const page = await context.newPage();
    let response;
    try { response = await page.goto(`${profileBase}/${username}`, {waitUntil:'domcontentloaded',timeout:navigationTimeout}); }
    catch { throw new LookupError('The profile page could not be loaded. Check your connection and whether X is accessible.'); }
    if (response && response.status() >= 400) throw new LookupError(`X returned HTTP ${response.status()}.`);
    try { await page.locator('article').first().waitFor({state:'visible', timeout:visibleTimeout}); }
    catch { throw new LookupError('No public posts were visible. X may require login, block access, or the account may be unavailable.'); }
    const extracted = await page.evaluate(extractVisiblePosts, username);
    for (const post of extracted.posts) {
      if (!post.createdAt) { post.createdAt = inferredPostTime(post.id); post.timeSource = post.createdAt ? 'post-id' : 'unknown'; }
      else post.timeSource = 'page';
    }
    if (!extracted.posts.length) throw new LookupError('No matching public posts could be read. The page layout may have changed.');
    return {id:username, name:extracted.name, handle:'@'+username, bio:'Profile bio not collected.', followers:null,
      live:true, snapshotAt:new Date().toISOString(), posts:extracted.posts,
      coverage:`${extracted.posts.length} visible posts · not full history`, source:'Browser page'};
  } finally { await browser.close(); }
};
}
const lookup = createPublicLookup();
// Injection is only available to local test code, not to HTTP clients.
export function createResearchServer({lookupProfile = lookup} = {}) {
  let busy = false;
  const server = http.createServer(async(req,res)=>{
    try {
      const port = server.address()?.port;
      const host=req.headers.host || '';
      if (![ `127.0.0.1:${port}`, `localhost:${port}` ].includes(host)) return json(res,403,{error:'Only local requests are allowed.'});
      if (req.method==='GET' && allowed.has(req.url)) {
        const filename=allowed.get(req.url); const bytes=await readFile(path.join(root,filename)); headers(res,types[path.extname(filename)]); return res.end(bytes);
      }
      if (req.method!=='POST' || req.url!=='/api/lookup') return json(res,404,{error:'Not found.'});
      if (req.headers.origin !== `http://${host}` || (req.headers['sec-fetch-site'] && req.headers['sec-fetch-site'] !== 'same-origin')) return json(res,403,{error:'Only same-origin requests are allowed.'});
      if (req.headers['content-type'] !== 'application/json') return json(res,415,{error:'JSON required.'});
      let data; try {data=await readBody(req)} catch {return json(res,400,{error:'Invalid request.'});}
      const username=typeof data?.username==='string' ? data.username.trim().replace(/^@/,'') : '';
      if (Object.keys(data || {}).sort().join(',') !== 'confirmed,username' || data.confirmed !== true || !/^[a-z0-9_]{1,15}$/i.test(username)) return json(res,400,{error:'Enter a valid username and acknowledge the platform risk.'});
      if (busy) return json(res,409,{error:'A lookup is already in progress.'});
      busy = true;
      try {return json(res,200,{account:await lookupProfile(username)});} catch (error) {
        const safe = error instanceof LookupError ? error.message : 'Browser could not complete the lookup. Check Playwright installation and visible X access.';
        return json(res,502,{error:safe});
      } finally { busy = false; }
    } catch { if(!res.headersSent) json(res,500,{error:'The local server could not complete the request.'}); else res.end(); }
  });
  return server;
}
if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const port = Number(process.env.PORT || 8766);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Invalid PORT.');
  createResearchServer().listen(port,'127.0.0.1',()=>console.log(`Research Lab: http://127.0.0.1:${port}/ (Ctrl+C to stop)`));
}
