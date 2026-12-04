import { dateInZone, formatPost, ratio, sortedPosts, summarize, summarizePostingTimes, experimentPrompt } from './analysis.mjs';
import { validatePlan, savePlan, loadPlan, deletePlan } from './plan-storage.mjs';
import { compareOutcomes } from './manual-outcomes.mjs';
import { researchExport, importResearch } from './export.mjs';

const $ = (s) => document.querySelector(s);
let liveAccount = null;
let generation = 0;
let importGeneration = 0;
const el = (tag, text, className) => { const node = document.createElement(tag); if (text !== null) node.textContent = text; if (className) node.className = className; return node; };
function addMedia(container, media) {
  if (!media.length) { container.append(el('span', 'Media not determined', 'media-tag')); return; }
  media.forEach((item, i) => {
    const size = ratio(item.width, item.height);
    const type = ({ photo: 'Photo', video: 'Video', animated_gif: 'GIF' })[item.type] || 'Media';
    const duration = Number.isFinite(item.durationMs) && item.durationMs >= 0 ? ` · ${item.durationMs / 1000}s` : '';
    const dimensions = size === 'Unknown' ? '' : ` (${item.width}×${item.height})`;
    container.append(el('span', `${i + 1}. ${type} · preview ${size}${dimensions}${duration}`, 'media-tag'));
  });
}
function render() {
  const account = liveAccount;
  $('#empty-state').hidden = Boolean(account);
  $('#results').hidden = !account;
  if (!account) {
    $('#mode-title').textContent = 'Waiting for a search'; $('#mode-note').textContent = 'No account has been loaded'; $('#clear-live').hidden = true; $('#export-status').textContent = '';
    $('#posts').replaceChildren(); $('#summary').replaceChildren(); $('#time-summary').replaceChildren(); $('#time-zone-summary').textContent = ''; $('#time-quality').textContent = ''; $('#experiment-prompt').textContent = '';
    for (const id of ['#account-name', '#account-handle', '#account-bio', '#avatar', '#followers', '#post-count', '#coverage', '#snapshot', '#summary-window']) $(id).textContent = '';
    return;
  }
  const isLive = !account.imported;
  $('#mode-title').textContent = isLive ? 'Public X data' : 'Saved snapshot';
  $('#profile-source').textContent = isLive ? 'PUBLIC X PROFILE' : 'IMPORTED PROFILE';
  $('#observation-tag').textContent = 'Exploratory only';
  $('#mode-note').textContent = isLive ? 'Visible posts only · not saved automatically' : 'Loaded locally · not verified or refreshed';
  $('#clear-live').hidden = false;
  $('#followers-label').textContent = 'followers unavailable';
  const zone = $('#timezone').value;
  const filter = $('#format-filter').value;
  const metric = ['likes', 'replies', 'reposts'].includes($('#observation-metric').value) ? $('#observation-metric').value : 'likes';
  $('#observation-description').textContent = `Median ${metric} by format across the entire selected sample.`;
  document.querySelectorAll('.observation-metric-heading').forEach((heading) => { heading.textContent = `Median ${metric}`; });
  $('#account-name').textContent = account.name;
  $('#account-handle').textContent = account.handle;
  $('#account-bio').textContent = account.bio;
  $('#avatar').textContent = account.name.split(' ').map((w) => w[0]).slice(0, 2).join('');
  $('#followers').textContent = Number.isFinite(account.followers) ? account.followers.toLocaleString('en-US') : 'Unknown';
  $('#post-count').textContent = account.posts.length;
  $('#coverage').textContent = account.coverage;
  $('#snapshot').textContent = `Metrics snapshot: ${dateInZone(account.snapshotAt, 'UTC')} UTC · ${isLive ? 'browser page' : 'imported file (not verified)'}`;
  const ordered = sortedPosts(account.posts);
  const dated = ordered.filter((post) => typeof post.createdAt === 'string' && Number.isFinite(Date.parse(post.createdAt)));
  $('#summary-window').textContent = dated.length ? `Window: ${dateInZone(dated.at(-1).createdAt, 'UTC')} – ${dateInZone(dated[0].createdAt, 'UTC')} UTC · snapshot: ${dateInZone(account.snapshotAt, 'UTC')} UTC` : 'No dated posts in sample.';
  const summary = $('#summary'); summary.replaceChildren();
  for (const row of summarize(account.posts, metric)) {
    const tr = document.createElement('tr');
    for (const value of [row.type, String(row.postCount), row.medianValue === null ? 'Not available' : `${row.medianValue.toLocaleString('en-US')} (${row.measuredCount} measured)`]) tr.append(el('td', value));
    summary.append(tr);
  }
  $('#experiment-prompt').textContent = experimentPrompt(account.posts, metric);
  const timeSummary = summarizePostingTimes(account.posts, zone, metric);
  $('#time-zone-summary').textContent = `All sampled posts · ${zone} (selected timezone)`;
  $('#time-quality').textContent = `Unavailable times: ${timeSummary.unknownCount} · Estimated from post ID: ${timeSummary.estimatedCount}`;
  const timeTable = $('#time-summary'); timeTable.replaceChildren();
  for (const row of timeSummary.rows) {
    const tr = document.createElement('tr');
    for (const value of [row.label, String(row.postCount), row.medianValue === null ? 'Not available' : `${row.medianValue.toLocaleString('en-US')} (${row.measuredCount} measured)`]) tr.append(el('td', value));
    timeTable.append(tr);
  }
  const posts = $('#posts'); posts.replaceChildren();
  const visible = sortedPosts(account.posts).filter((post) => filter === 'All' || formatPost(post.media, post.mediaKnown) === filter);
  if (!visible.length) { posts.append(el('div', 'No posts in this sample match that format.', 'empty panel')); return; }
  visible.forEach((post) => {
    const article = el('article', null, 'post-card panel');
    const top = el('div', null, 'post-top'); top.append(el('span', `${formatPost(post.media, post.mediaKnown)}${post.media.length ? ` · ${post.media.length} media` : ''}`, 'format-label'), el('span', isLive ? 'PUBLIC X POST' : 'IMPORTED POST', 'post-id')); article.append(top);
    article.append(el('p', post.text || 'Text unavailable', 'post-text'));
    if (/^\d{1,19}$/.test(post.id)) { const link = el('a', 'View original post', 'post-link'); link.href = `https://x.com/i/web/status/${post.id}`; link.target = '_blank'; link.rel = 'noopener noreferrer'; article.append(link); }
    const times = el('div', null, 'times');
    const first = el('div', null); first.append(el('span', 'LAGOS · WAT', 'time-label'), el('strong', dateInZone(post.createdAt, 'Africa/Lagos')));
    const second = el('div', null); second.append(el('span', `${zone.toUpperCase()} · SELECTED`, 'time-label'), el('strong', dateInZone(post.createdAt, zone)));
    if (post.timeSource === 'post-id') second.append(el('span', 'Time estimated from post ID', 'time-note'));
    times.append(first, second); article.append(times);
    const bottom = el('div', null, 'post-bottom'); const media = el('div', null, 'media-list'); addMedia(media, post.media); bottom.append(media);
    const count = (value) => Number.isFinite(value) && value >= 0 ? value.toLocaleString('en-US') : 'Not available';
    const metrics = el('div', null, 'metrics'); metrics.append(el('span', `${count(post.likes)} likes`), el('span', `${count(post.reposts)} reposts`), el('span', `${count(post.replies)} replies`)); bottom.append(metrics); article.append(bottom); posts.append(article);
  });
}
function clearOutcomes() { $('#outcomes-form').reset(); $('#outcomes-output').replaceChildren(); }
function clearPlan() { $('#planner-form').reset(); $('#plan-output').replaceChildren(); clearOutcomes(); }
function readPlan() {
  return { a: $('#plan-a').value, b: $('#plan-b').value, start: $('#plan-start').value, end: $('#plan-end').value, metric: $('#plan-metric').value, age: Number($('#plan-age').value) };
}
function getLocalStorage() { try { return window.localStorage; } catch { return null; } }
$('#planner-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const { a, b, start, end, age } = readPlan();
  const metric = $('#plan-metric').value.toLowerCase();
  const output = $('#plan-output'); output.replaceChildren();
  if (a === b) { output.textContent = 'Choose two different formats to compare.'; return; }
  if (!validatePlan(readPlan())) {
    output.textContent = 'Choose a valid date range and a comparison age from 1 to 365 days.'; return;
  }
  const heading = el('h3', 'Your plan');
  const list = el('ul', null);
  for (const line of [
    `Hypothesis: Your original ${a} posts may receive different ${metric} than your original ${b} posts.`,
    `Window: ${start} to ${end} (inclusive).`,
    `Compare the median ${metric} for each format after ${age} day${age === 1 ? '' : 's'}. Record how many posts and how many measured results each group has.`,
    'Keep topics and audiences as comparable as possible; note missing data, post age and other differences. Review the results manually.'
  ]) list.append(el('li', line));
  output.append(heading, list);
});
$('#planner-form').addEventListener('input', (event) => {
  $('#plan-output').replaceChildren();
  $('#outcomes-output').replaceChildren();
  if (['plan-a', 'plan-b', 'plan-metric'].includes(event.target.id)) clearOutcomes();
});
$('#outcomes-form').addEventListener('input', () => $('#outcomes-output').replaceChildren());
$('#outcomes-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const output = $('#outcomes-output'); output.replaceChildren();
  const plan = validatePlan(readPlan());
  if (!plan) { output.textContent = 'Complete a valid plan with two different formats first.'; return; }
  const result = compareOutcomes($('#outcomes-a').value, $('#outcomes-b').value);
  if (!result) { output.textContent = 'Enter 1–100 whole-number counts per format, separated by commas or new lines. Use ? for missing values.'; return; }
  output.append(el('h3', 'Observed results'));
  const list = el('ul', null);
  for (const [name, row] of [[plan.a, result.a], [plan.b, result.b]]) {
    const median = row.median === null ? 'not available' : row.median.toLocaleString('en-US');
    list.append(el('li', `${name}: ${row.posts} posts entered; ${row.measured} measured, ${row.missing} missing; median ${plan.metric.toLowerCase()}: ${median}.`));
  }
  output.append(list);
  output.append(el('p', result.comparable ? 'Descriptive comparison only. Counts are user-entered; post age and data quality are not verified. Differences do not establish cause or predict future results.' : 'Not enough measured data for a comparison. Enter at least two measured posts in each format; missing values are excluded from medians.'));
});
$('#clear-outcomes').addEventListener('click', clearOutcomes);
$('#clear-plan').addEventListener('click', clearPlan);
$('#save-plan').addEventListener('click', () => {
  const result = savePlan(getLocalStorage(), readPlan());
  $('#storage-status').textContent = ({ saved: 'Plan saved on this browser profile. Save again to replace it.', invalid: 'Choose different formats, valid dates and a comparison age before saving.', unavailable: 'Browser storage is unavailable. The plan was not saved.' })[result];
});
$('#load-plan').addEventListener('click', () => {
  const result = loadPlan(getLocalStorage());
  if (result.status === 'loaded') {
    for (const [key, id] of Object.entries({a:'plan-a',b:'plan-b',start:'plan-start',end:'plan-end',metric:'plan-metric',age:'plan-age'})) $(`#${id}`).value = result.plan[key];
    $('#plan-output').replaceChildren(); clearOutcomes();
  }
  $('#storage-status').textContent = ({ loaded: 'Saved plan loaded. Choose Create plan to review it.', missing: 'No saved plan was found in this browser profile.', invalid: 'The saved plan is invalid or unsupported. You can delete it.', unavailable: 'Browser storage is unavailable. The plan could not be loaded.' })[result.status];
});
$('#delete-plan').addEventListener('click', () => {
  const result = deletePlan(getLocalStorage());
  $('#storage-status').textContent = result === 'deleted' ? 'Saved plan deleted from this browser profile.' : 'Browser storage is unavailable. The saved plan could not be deleted.';
});

$('#import-results').addEventListener('change', async (event) => {
  const file = event.target.files?.[0];
  event.target.value = '';
  if (!file) return;
  const requestImport = ++importGeneration;
  const status = $('#import-status');
  if (file.size > 256 * 1024) { status.textContent = 'File is too large. Choose a Research Lab JSON file under 256 KB.'; return; }
  try {
    const account = importResearch(JSON.parse(await file.text()));
    if (requestImport !== importGeneration) return;
    if (!account) throw new Error('Invalid sample');
    generation++; liveAccount = account;
    if ([...$('#timezone').options].some((option) => option.value === account.comparisonTimezone)) $('#timezone').value = account.comparisonTimezone;
    $('#lookup-status').textContent = 'Saved sample loaded. No search was performed; data is not verified or refreshed.';
    $('#export-status').textContent = '';
    status.textContent = 'Saved sample loaded in this tab. The file remains on your device.';
    render();
  } catch { if (requestImport === importGeneration) status.textContent = 'Could not open this file. Choose a valid Research Lab sample JSON; previous results remain unchanged.'; }
});
$('#export-results').addEventListener('click', () => {
  if (!liveAccount) return;
  try {
    const payload = researchExport(liveAccount, $('#timezone').value);
    const blob = new Blob([JSON.stringify(payload, null, 2)], {type:'application/json'});
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `research-${liveAccount.handle.replace(/[^a-z0-9_]/gi, '') || 'sample'}.json`;
    document.body.append(link); link.click(); link.remove();
    // Allow the browser to begin the download before releasing the object URL.
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    $('#export-status').textContent = 'Download requested. The file is unencrypted and will not update automatically.';
  } catch { $('#export-status').textContent = 'The download could not be prepared. Please try again.'; }
});
$('#clear-live').addEventListener('click', () => { generation++; importGeneration++; liveAccount = null; $('#username').value = ''; $('#lookup-status').textContent = 'Results cleared from this tab.'; render(); });
$('#lookup-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const username = $('#username').value.trim();
  if (!/^@?[A-Za-z0-9_]{1,15}$/.test(username)) { $('#lookup-status').textContent = 'Enter a valid username (1–15 letters, numbers or underscores).'; return; }
  importGeneration++;
  const requestGeneration = ++generation;
  const button = $('#lookup-button'); button.disabled = true;
  $('#lookup-status').textContent = 'Looking up the account and its first page of posts…';
  try {
    const response = await fetch('/api/lookup', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username, confirmed: $('#risk-consent').checked }) });
    const result = await response.json();
    if (requestGeneration !== generation) return;
    if (!response.ok) throw new Error(result.error || 'Lookup failed.');
    liveAccount = result.account;
    $('#export-status').textContent = '';
    $('#lookup-status').textContent = 'Lookup complete. Only visible posts are shown; results are not saved automatically.';
    render();
  } catch (error) {
    if (requestGeneration === generation) {
      const note = liveAccount ? ` Previous results for ${liveAccount.handle} are still shown.` : '';
      $('#lookup-status').textContent = (error.message || 'Lookup failed.') + note;
    }
  }
  finally { button.disabled = false; }
});
$('#timezone').addEventListener('change', render);
$('#observation-metric').addEventListener('change', render);
$('#format-filter').addEventListener('change', render);
clearOutcomes();
render();
