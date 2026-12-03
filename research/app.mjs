import { samples } from './data.mjs';
import { dateInZone, formatPost, ratio, sortedPosts, summarize } from './analysis.mjs';

const $ = (s) => document.querySelector(s);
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
  const account = samples.find((s) => s.id === $('#account-select').value) || samples[0];
  const zone = $('#timezone').value;
  const filter = $('#format-filter').value;
  $('#account-name').textContent = account.name;
  $('#account-handle').textContent = account.handle;
  $('#account-bio').textContent = account.bio;
  $('#avatar').textContent = account.name.split(' ').map((w) => w[0]).slice(0, 2).join('');
  $('#followers').textContent = account.followers.toLocaleString('en-US');
  $('#post-count').textContent = account.posts.length;
  $('#coverage').textContent = account.coverage;
  $('#snapshot').textContent = `Metrics snapshot: ${dateInZone(account.snapshotAt, 'UTC')} UTC · fixture only`;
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
    const top = el('div', null, 'post-top'); top.append(el('span', `${formatPost(post.media)}${post.media.length ? ` · ${post.media.length} media` : ''}`, 'format-label'), el('span', 'FICTIONAL POST', 'post-id')); article.append(top);
    article.append(el('p', post.text, 'post-text'));
    const times = el('div', null, 'times');
    const first = el('div', null); first.append(el('span', 'LAGOS · WAT', 'time-label'), el('strong', dateInZone(post.createdAt, 'Africa/Lagos')));
    const second = el('div', null); second.append(el('span', `${zone.toUpperCase()} · SELECTED`, 'time-label'), el('strong', dateInZone(post.createdAt, zone)));
    times.append(first, second); article.append(times);
    const bottom = el('div', null, 'post-bottom'); const media = el('div', null, 'media-list'); addMedia(media, post.media); bottom.append(media);
    const metrics = el('div', null, 'metrics'); metrics.append(el('span', `${post.likes} likes`), el('span', `${post.reposts} reposts`), el('span', `${post.replies} replies`)); bottom.append(metrics); article.append(bottom); posts.append(article);
  });
}
$('#account-select').addEventListener('change', render);
$('#timezone').addEventListener('change', render);
$('#format-filter').addEventListener('change', render);
render();
