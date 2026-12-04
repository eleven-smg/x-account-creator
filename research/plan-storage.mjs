// Optional one-slot storage for user-chosen experiment settings only.
// Researched accounts, posts, captions, metrics and credentials are never accepted.
export const PLAN_KEY = 'research-lab.manual-plan.v1';
const formats = new Set(['Text only', 'Photo', 'Video', 'Multiple media']);
const metrics = new Set(['Likes', 'Replies', 'Reposts']);
const keys = ['a', 'b', 'start', 'end', 'metric', 'age'];
function validDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const time = Date.parse(`${value}T00:00:00Z`);
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value;
}
export function validatePlan(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input) ||
      Object.keys(input).sort().join(',') !== [...keys].sort().join(',')) return null;
  const { a, b, start, end, metric, age } = input;
  if (!formats.has(a) || !formats.has(b) || a === b || !metrics.has(metric) ||
      !validDate(start) || !validDate(end) || start > end || !Number.isInteger(age) || age < 1 || age > 365) return null;
  return { a, b, start, end, metric, age };
}
export function savePlan(storage, input) {
  const plan = validatePlan(input);
  if (!plan) return 'invalid';
  try { storage.setItem(PLAN_KEY, JSON.stringify({ version: 1, plan })); return 'saved'; }
  catch { return 'unavailable'; }
}
export function loadPlan(storage) {
  try {
    const raw = storage.getItem(PLAN_KEY);
    if (raw === null) return { status: 'missing' };
    if (typeof raw !== 'string' || raw.length > 4096) return { status: 'invalid' };
    const record = JSON.parse(raw);
    if (!record || Object.keys(record).sort().join(',') !== 'plan,version' || record.version !== 1) return { status: 'invalid' };
    const plan = validatePlan(record.plan);
    return plan ? { status: 'loaded', plan } : { status: 'invalid' };
  } catch (error) {
    return { status: error instanceof SyntaxError ? 'invalid' : 'unavailable' };
  }
}
export function deletePlan(storage) {
  try { storage.removeItem(PLAN_KEY); return 'deleted'; }
  catch { return 'unavailable'; }
}
