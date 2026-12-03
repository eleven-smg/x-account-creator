// Pure helpers for synthetic data. No provider or networking code.
const gcd = (a, b) => b === 0 ? a : gcd(b, a % b);
export function ratio(width, height) {
  if (!Number.isSafeInteger(width) || !Number.isSafeInteger(height) || width <= 0 || height <= 0) return 'Unknown';
  const divisor = gcd(width, height);
  return `${width / divisor}:${height / divisor}`;
}
export function formatPost(media, mediaKnown = true) {
  if (!Array.isArray(media) || media.length === 0) return mediaKnown === false ? 'Not determined' : 'Text only';
  if (media.length > 1) return 'Multiple media';
  return ({photo: 'Photo', video: 'Video', animated_gif: 'GIF'})[media[0]?.type] || 'Other media';
}
export function dateInZone(instant, zone) {
  if (typeof instant !== 'string' || !instant.trim()) return 'Unknown time';
  const date = new Date(instant);
  if (!Number.isFinite(date.valueOf())) return 'Unknown time';
  try { return new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: zone }).format(date); }
  catch { return 'Unknown time'; }
}
export function summarize(posts) {
  const groups = new Map();
  for (const post of posts) {
    const type = formatPost(post.media, post.mediaKnown);
    if (!groups.has(type)) groups.set(type, []);
    if (Number.isFinite(post.likes) && post.likes >= 0) groups.get(type).push(post.likes);
  }
  return [...groups.entries()].map(([type, values]) => {
    values.sort((a, b) => a - b);
    const middle = Math.floor(values.length / 2);
    const medianLikes = values.length ? (values.length % 2 ? values[middle] : (values[middle - 1] + values[middle]) / 2) : null;
    const postCount = posts.filter((p) => formatPost(p.media, p.mediaKnown) === type).length;
    return { type, postCount, measuredCount: values.length, medianLikes };
  });
}
export function sortedPosts(posts) {
  const timestamp = (value) => { const n = typeof value === 'string' ? Date.parse(value) : NaN; return Number.isFinite(n) ? n : -Infinity; };
  return [...posts].sort((a, b) => timestamp(b.createdAt) - timestamp(a.createdAt));
}
