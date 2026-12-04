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
const metricName = (metric) => ['likes', 'reposts', 'replies'].includes(metric) ? metric : 'likes';
export function summarize(posts, metric = 'likes') {
  metric = metricName(metric);
  const groups = new Map();
  for (const post of posts) {
    const type = formatPost(post.media, post.mediaKnown);
    if (!groups.has(type)) groups.set(type, []);
    if (Number.isFinite(post[metric]) && post[metric] >= 0) groups.get(type).push(post[metric]);
  }
  return [...groups.entries()].map(([type, values]) => {
    values.sort((a, b) => a - b);
    const middle = Math.floor(values.length / 2);
    const medianValue = values.length ? (values.length % 2 ? values[middle] : (values[middle - 1] + values[middle]) / 2) : null;
    const postCount = posts.filter((p) => formatPost(p.media, p.mediaKnown) === type).length;
    return { type, postCount, measuredCount: values.length, medianValue };
  });
}
export function sortedPosts(posts) {
  const timestamp = (value) => { const n = typeof value === 'string' ? Date.parse(value) : NaN; return Number.isFinite(n) ? n : -Infinity; };
  return [...posts].sort((a, b) => timestamp(b.createdAt) - timestamp(a.createdAt));
}

// Descriptive only: compare posting-time buckets in the user's selected timezone.
export function summarizePostingTimes(posts, zone, metric = 'likes') {
  metric = metricName(metric);
  const groups = ['00:00–05:59', '06:00–11:59', '12:00–17:59', '18:00–23:59']
    .map((label) => ({label, postCount:0, values:[]}));
  let formatter;
  try { formatter = new Intl.DateTimeFormat('en-GB', {timeZone:zone, hour:'2-digit', hourCycle:'h23'}); }
  catch { formatter = null; }
  let unknownCount = 0; let estimatedCount = 0;
  for (const post of posts) {
    const stamp = typeof post.createdAt === 'string' && post.createdAt.trim() ? Date.parse(post.createdAt) : NaN;
    if (!formatter || !Number.isFinite(stamp)) { unknownCount++; continue; }
    const hour = Number(formatter.format(new Date(stamp)));
    if (!Number.isInteger(hour) || hour < 0 || hour > 23) { unknownCount++; continue; }
    const group = groups[Math.floor(hour / 6)];
    group.postCount++;
    if (post.timeSource === 'post-id') estimatedCount++;
    if (Number.isFinite(post[metric]) && post[metric] >= 0) group.values.push(post[metric]);
  }
  const rows = groups.map(({label, postCount, values}) => {
    values.sort((a, b) => a - b);
    const middle = Math.floor(values.length / 2);
    return {label, postCount, measuredCount:values.length, medianValue:values.length ? (values.length % 2 ? values[middle] : (values[middle - 1] + values[middle]) / 2) : null};
  });
  return {rows, unknownCount, estimatedCount};
}

// A comparison prompt, not a prediction or a posting recommendation.
export function experimentPrompt(posts, metric = 'likes') {
  metric = metricName(metric);
  const groups = summarize(posts, metric).filter((r) => r.type !== 'Not determined' && r.measuredCount >= 2);
  if (groups.length < 2) return 'Not enough comparable format data yet. Collect at least two measured posts in each of two formats before comparing.';
  groups.sort((a, b) => b.medianValue - a.medianValue || a.type.localeCompare(b.type));
  const [a, b] = groups;
  return `Try an original-content experiment comparing ${a.type} and ${b.type}. In this sample, median ${metric} were ${a.medianValue} (${a.measuredCount} measured) and ${b.medianValue} (${b.measuredCount} measured). Compare similarly aged posts over a set period; the difference does not establish a cause.`;
}
