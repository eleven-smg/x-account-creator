// All extraction is limited to the rendered public profile. No private API calls,
// cookie extraction, login or challenge solving. Mark anything uncertain unknown.
export function extractVisiblePosts(username) {
  const visible = (node) => Boolean(node && node.getClientRects().length && getComputedStyle(node).visibility === 'visible');
  const own = (node, article) => node && node.closest('article') === article && visible(node);
  const posts = [];
  const seen = new Set();
  for (const article of document.querySelectorAll('article')) {
    if (!visible(article)) continue;
    const links = [...article.querySelectorAll('a[href*="/status/"]')].filter((node) => own(node, article));
    const parseLink = (node) => node?.getAttribute('href')?.match(/^\/([a-z0-9_]{1,15})\/status\/(\d+)(?:[/?#]|$)/i);
    const timestamp = [...article.querySelectorAll('time[datetime]')].find((node) => own(node, article));
    // The timestamp's permalink identifies the primary post. A matching handle in a
    // quoted post must not turn someone else's article into the requested user's post.
    const permalink = timestamp?.closest('a[href*="/status/"]');
    const timed = own(permalink, article) ? parseLink(permalink) : null;
    const candidates = links.map(parseLink).filter(Boolean);
    const unique = new Map(candidates.map((match) => [`${match[1].toLowerCase()}/${match[2]}`, match]));
    // If there is no usable timestamp permalink, accept only an unambiguous status.
    const primary = timed || (unique.size === 1 ? unique.values().next().value : null);
    if (!primary || primary[1].toLowerCase() !== username.toLowerCase() || seen.has(primary[2])) continue;
    const postId = primary[2];
    seen.add(postId);
    const candidateText = [...article.querySelectorAll('[data-testid="tweetText"], div[lang][dir="auto"]')].find((node) => own(node, article));
    const otherLink = links.find((node) => { const item = parseLink(node); return item && (item[1].toLowerCase() !== primary[1].toLowerCase() || item[2] !== postId); });
    // When quote structure is ambiguous, do not borrow quote text or media.
    const text = !otherLink || (candidateText && (candidateText.compareDocumentPosition(otherLink) & Node.DOCUMENT_POSITION_FOLLOWING)) ? candidateText : null;
    // A quote can carry its own metrics; omit ambiguous counts rather than misattribute them.
    const group = otherLink ? null : [...article.querySelectorAll('[role="group"][aria-label]')].find((node) => own(node, article));
    const label = group?.getAttribute('aria-label') || '';
    const count = (kind) => { const m = label.match(new RegExp(`(?<![0-9.,-])([0-9]{1,3}(?:,[0-9]{3})+|[0-9]+)\\s+${kind}\\b`, 'i')); return m ? Number(m[1].replaceAll(',', '')) : null; };
    const media = [];
    for (const element of otherLink ? [] : article.querySelectorAll('img[src*="pbs.twimg.com/media/"], video')) {
      if (!own(element, article)) continue;
      if (element.tagName.toLowerCase() === 'video') media.push({type:'video', width:element.videoWidth || null, height:element.videoHeight || null});
      else media.push({type:'photo', width:element.naturalWidth || null, height:element.naturalHeight || null});
    }
    posts.push({id:postId, text:text?.innerText || '', createdAt:timestamp?.getAttribute('datetime') || null,
      likes:count('likes?'), reposts:count('reposts?'), replies:count('replies|reply'), media, mediaKnown: false});
    if (posts.length >= 10) break;
  }
  const heading = document.querySelector('h1');
  return {name:heading?.innerText?.trim() || username, posts};
}

// X Snowflake IDs encode creation time. Old IDs and implausible dates are unknown.
export function inferredPostTime(id, now = Date.now()) {
  if (typeof id !== 'string' || !/^[0-9]{15,19}$/.test(id)) return null;
  const ms = Number((BigInt(id) >> 22n) + 1288834974657n);
  if (!Number.isSafeInteger(ms) || ms < 1288834974657 || ms > now + 86400000) return null;
  return new Date(ms).toISOString();
}
