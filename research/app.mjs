import { samples } from './data.mjs';
import { dateInZone, formatPost, ratio, sortedPosts, summarize } from './analysis.mjs';

const $ = (s) => document.querySelector(s);
let liveAccount = null;
let generation = 0;
const el = (tag, text, className) => { const node = document.createElement(tag); if (text !== null) node.textContent = text; if (className) node.className = className; return node; };
for (const account of samples) { const option = el('option', account.name); option.value = account.id; $('#account-select').append(option); }
function addMedia(container, media) {
  if (!media.length) { container.append(el('span', 'No media', 'media-tag')); return; }
  media.forEach((item, i) => {
    const size = ratio(item.width, item.height);
    const type = ({ photo: 'Photo', video: 'Video', animated_gif: 'GIF' })[item.type] || 'Media';
    const duration = Number.isFinite(item.durationMs) && item.durationMs >= 0 ? ` · ${item.durationMs / 1000}s` : '';
    const dimensions = size === 'Unknown' ? '' : ` (${item.width}×${item.height})`;
    container.append(el('span', `${i + 1}. ${type} · ${size}${dimensions}${duration}`, 'media-tag'));
  });
}
function render() {
  const account = liveAccount || samples.find((s) => s.id === $('#account-select').value) || samples[0];
  const isLive = Boolean(account.live);
  $('#mode-title').textContent = isLive ? 'Public X data' : 'Demo data selected';
  $('#profile-source').textContent = isLive ? 'PUBLIC X PROFILE' : 'SAMPLE PROFILE';
  $('#observation-tag').textContent = isLive ? 'Exploratory only' : 'Illustrative only';
  $('#mode-note').textContent = isLive ? 'First page only · not saved' : 'X is contacted only when you search';
  $('#clear-live').hidden = !isLive;
  $('#followers-label').textContent = isLive ? 'X followers at lookup' : 'fictional followers';
  const zone = $('#timezone').value;
  const filter = $('#format-filter').value;
  $('#account-name').textContent = account.name;
  $('#account-handle').textContent = account.handle;
  $('#account-bio').textContent = account.bio;
  $('#avatar').textContent = account.name.split(' ').map((w) => w[0]).slice(0, 2).join('');
  $('#followers').textContent = Number.isFinite(account.followers) ? account.followers.toLocaleString('en-US') : 'Unknown';
  $('#post-count').textContent = account.posts.length;
  $('#coverage').textContent = account.coverage;
  $('#snapshot').textContent = `Metrics snapshot: ${dateInZone(account.snapshotAt, 'UTC')} UTC · ${isLive ? 'X API' : 'fixture only'}`;
  const ordered = sortedPosts(account.posts);
  $('#summary-window').textContent = ordered.length ? `Window: ${dateInZone(ordered.at(-1).createdAt, 'UTC')} – ${dateInZone(ordered[0].createdAt, 'UTC')} UTC · snapshot: ${dateInZone(account.snapshotAt, 'UTC')} UTC` : 'No posts in sample.';
  const summary = $('#summary'); summary.replaceChildren();
  for (const row of summarize(account.posts)) {
    const tr = document.createElement('tr');
    for (const value of [row.type, String(row.postCount), row.medianLikes === null ? 'Not available' : `${row.medianLikes.toLocaleString('en-US')} (${row.measuredCount} measured)`]) tr.append(el('td', value));
    summary.append(tr);
  }
  const posts = $('#posts'); posts.replaceChildren();
  const visible = sortedPosts(account.posts).filter((post) => filter === 'All' || formatPost(post.media) === filter);
  if (!visible.length) { posts.append(el('div', 'No posts in this sample match that format.', 'empty panel')); return; }
  visible.forEach((post) => {
    const article = el('article', null, 'post-card panel');
    const top = el('div', null, 'post-top'); top.append(el('span', `${formatPost(post.media)}${post.media.length ? ` · ${post.media.length} media` : ''}`, 'format-label'), el('span', isLive ? 'PUBLIC X POST' : 'FICTIONAL POST', 'post-id')); article.append(top);
    article.append(el('p', post.text, 'post-text'));
    if (isLive && /^\d{1,19}$/.test(post.id)) { const link = el('a', 'View original post', 'post-link'); link.href = `https://x.com/i/web/status/${post.id}`; link.target = '_blank'; link.rel = 'noopener noreferrer'; article.append(link); }
    const times = el('div', null, 'times');
    const first = el('div', null); first.append(el('span', 'LAGOS · WAT', 'time-label'), el('strong', dateInZone(post.createdAt, 'Africa/Lagos')));
    const second = el('div', null); second.append(el('span', `${zone.toUpperCase()} · SELECTED`, 'time-label'), el('strong', dateInZone(post.createdAt, zone)));
    times.append(first, second); article.append(times);
    const bottom = el('div', null, 'post-bottom'); const media = el('div', null, 'media-list'); addMedia(media, post.media); bottom.append(media);
    const count = (value) => Number.isFinite(value) && value >= 0 ? value.toLocaleString('en-US') : 'Not available';
    const metrics = el('div', null, 'metrics'); metrics.append(el('span', `${count(post.likes)} likes`), el('span', `${count(post.reposts)} reposts`), el('span', `${count(post.replies)} replies`)); bottom.append(metrics); article.append(bottom); posts.append(article);
  });
}
$('#account-select').addEventListener('change', () => { generation++; liveAccount = null; render(); });
$('#clear-live').addEventListener('click', () => { generation++; liveAccount = null; $('#lookup-status').textContent = 'Returned to the fictional sample. Search results were cleared from this view.'; render(); });
$('#lookup-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const username = $('#username').value.trim();
  if (!/^@?[A-Za-z0-9_]{1,15}$/.test(username)) { $('#lookup-status').textContent = 'Enter a valid username (1–15 letters, numbers or underscores).'; return; }
  const requestGeneration = ++generation;
  const button = $('#lookup-button'); button.disabled = true;
  $('#lookup-status').textContent = 'Looking up the account and its first page of posts…';
  try {
    const response = await fetch('/api/lookup', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username }) });
    const result = await response.json();
    if (requestGeneration !== generation) return;
    if (!response.ok) throw new Error(result.error || 'Lookup failed.');
    liveAccount = result.account;
    $('#lookup-status').textContent = 'Lookup complete. Only the first page is shown; results are not saved.';
    render();
  } catch (error) { if (requestGeneration === generation) $('#lookup-status').textContent = error.message || 'Lookup failed.'; }
  finally { button.disabled = false; }
});
$('#timezone').addEventListener('change', render);
$('#format-filter').addEventListener('change', render);
render();
