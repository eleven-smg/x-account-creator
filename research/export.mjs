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

// Imported files are untrusted. Validate bounds, then rebuild only the fields used by the UI.
export function importResearch(value) {
  const fail = () => null;
  const string = (s, max) => typeof s === 'string' && s.length <= max;
  const date = (s) => s === null || (string(s, 64) && Number.isFinite(Date.parse(s)));
  const number = (n) => n === null || (Number.isSafeInteger(n) && n >= 0);
  if (!value || typeof value !== 'object' || value.schema !== 'research-lab-export-v1' ||
      !value.profile || !string(value.profile.name, 200) || !/^@[a-z0-9_]{1,15}$/i.test(value.profile.handle || '') ||
      !date(value.snapshotAt) || value.snapshotAt === null || !Array.isArray(value.posts) || value.posts.length > 10) return fail();
  const ids = new Set();
  const posts = [];
  for (const post of value.posts) {
    if (!post || typeof post !== 'object' || typeof post.id !== 'string' || !/^\d{1,19}$/.test(post.id) || ids.has(post.id) ||
        !(post.text === null || string(post.text, 10000)) || !date(post.createdAt) ||
        !['page','post-id','unknown'].includes(post.timeSource) ||
        ![post.likes,post.reposts,post.replies].every(number) || typeof post.mediaKnown !== 'boolean' ||
        !Array.isArray(post.media) || post.media.length > 20) return fail();
    const media = [];
    for (const item of post.media) {
      if (!item || !['photo','video','animated_gif'].includes(item.type) || !number(item.previewWidth) || !number(item.previewHeight)) return fail();
      media.push({type:item.type, width:item.previewWidth, height:item.previewHeight});
    }
    ids.add(post.id);
    posts.push({id:post.id, text:post.text || '', createdAt:post.createdAt, timeSource:post.timeSource,
      likes:post.likes, reposts:post.reposts, replies:post.replies, media, mediaKnown:post.mediaKnown});
  }
  return {name:value.profile.name,handle:value.profile.handle,bio:'Imported snapshot; profile details not verified.',followers:null,
    snapshotAt:value.snapshotAt,comparisonTimezone:string(value.comparisonTimezone, 100) ? value.comparisonTimezone : null,source:'Imported JSON snapshot',coverage:`${posts.length} saved posts · not full history`,posts,imported:true};
}
