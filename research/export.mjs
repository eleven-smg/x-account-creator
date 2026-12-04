import { dateInZone, formatPost, ratio } from './analysis.mjs';

// Build an explicit allowlist: no browser session data, credentials or media files.
export function researchExport(account, comparisonZone) {
  return {
    schema: 'research-lab-export-v1',
    note: 'Visible sample only; attribution and preview media may be incomplete. Not a prediction of performance.',
    snapshotAt: account.snapshotAt,
    source: account.source,
    coverage: account.coverage,
    comparisonTimezone: comparisonZone,
    profile: { name: account.name, handle: account.handle, location: null },
    posts: account.posts.map((post) => ({
      id: post.id,
      url: /^\d{1,19}$/.test(post.id) ? `https://x.com/i/web/status/${post.id}` : null,
      text: post.text || null,
      createdAt: post.createdAt || null,
      timeSource: post.timeSource,
      timeLagos: post.createdAt ? dateInZone(post.createdAt, 'Africa/Lagos') : null,
      timeComparison: post.createdAt ? dateInZone(post.createdAt, comparisonZone) : null,
      format: formatPost(post.media, post.mediaKnown),
      mediaKnown: post.mediaKnown,
      media: post.media.map((item, index) => ({ position: index + 1, type: item.type, previewWidth: item.width ?? null, previewHeight: item.height ?? null, previewAspectRatio: ratio(item.width, item.height) })),
      likes: post.likes ?? null, reposts: post.reposts ?? null, replies: post.replies ?? null
    }))
  };
}
