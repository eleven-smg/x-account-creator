/**
 * Bounded, in-memory collection for an explicitly supplied test provider.
 * A provider returns { posts: [{ id, createdAt, ... }], nextCursor: string|null }.
 * Reaching the provider's end does not establish complete platform history.
 * This module performs no network requests or persistence by itself.
 */
export async function collectSample(fetchPage, { maxPages = 3, maxPosts = 100, signal } = {}) {
  if (typeof fetchPage !== 'function' || !Number.isInteger(maxPages) || maxPages < 1 || maxPages > 100 ||
      !Number.isInteger(maxPosts) || maxPosts < 1 || maxPosts > 1000) throw new TypeError('Invalid sampling options');
  const posts = [];
  const seenIds = new Set();
  const seenCursors = new Set();
  let cursor = null;
  let pages = 0;
  let reason = 'page_limit';
  const fetchWithCancellation = async () => {
    if (signal?.aborted) return { cancelled: true };
    let listener;
    const cancelled = new Promise(resolve => {
      if (signal) {
        listener = () => resolve({ cancelled: true });
        signal.addEventListener('abort', listener, { once: true });
      }
    });
    try {
      const result = await Promise.race([
        Promise.resolve().then(() => fetchPage({ cursor, signal })).then(page => ({ page }), () => ({ failed: true })),
        cancelled,
      ]);
      return signal?.aborted ? { cancelled: true } : result;
    } finally { if (listener) signal.removeEventListener('abort', listener); }
  };
  while (pages < maxPages) {
    const outcome = await fetchWithCancellation();
    if (outcome.cancelled) { reason = 'cancelled'; break; }
    if (outcome.failed) { reason = 'source_error'; break; }
    const page = outcome.page;
    if (!page || !Array.isArray(page.posts) || !(page.nextCursor === null || (typeof page.nextCursor === 'string' && page.nextCursor.length > 0)) ||
        page.posts.some(post => !post || typeof post.id !== 'string' || !post.id)) {
      reason = 'invalid_page'; break;
    }
    pages++;
    let truncated = false;
    for (const post of page.posts) {
      if (seenIds.has(post.id)) continue;
      if (posts.length === maxPosts) { truncated = true; break; }
      seenIds.add(post.id);
      posts.push(post);
    }
    if (truncated) { reason = 'post_limit'; break; }
    if (page.nextCursor === null) { reason = 'source_exhausted'; break; }
    if (posts.length === maxPosts) { reason = 'post_limit'; break; }
    if (seenCursors.has(page.nextCursor)) { reason = 'repeated_cursor'; break; }
    seenCursors.add(page.nextCursor);
    cursor = page.nextCursor;
  }
  // Stable newest-first order for valid timestamps; unavailable times last.
  const dateValue = post => {
    if (typeof post.createdAt !== 'string' || !/^\d{4}-\d\d-\d\dT.*(?:Z|[+-]\d\d:\d\d)$/.test(post.createdAt)) return null;
    const value = Date.parse(post.createdAt);
    return Number.isFinite(value) ? value : null;
  };
  posts.sort((a, b) => (dateValue(b) ?? -Infinity) - (dateValue(a) ?? -Infinity));
  const dates = posts.map(dateValue).filter(value => value !== null);
  return {
    posts, pages, reason,
    coverage: {
      earliest: dates.length ? new Date(Math.min(...dates)).toISOString() : null,
      latest: dates.length ? new Date(Math.max(...dates)).toISOString() : null,
      unknownTimes: posts.length - dates.length,
      sourceExhausted: reason === 'source_exhausted',
      // Even an exhausted provider may not expose all historical records.
      platformHistoryComplete: 'unknown',
    },
  };
}
