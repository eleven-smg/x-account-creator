// Descriptive comparison of user-entered counts; no network or storage.
export function parseOutcomes(input) {
  if (typeof input !== 'string' || input.length > 5000 || !input.trim()) return null;
  const tokens = input.trim().split(/(?:,\s*\n|\n|,)/).map(token => token.trim());
  if (tokens.length > 100 || tokens.some(token => !/^(?:\?|\d{1,10})$/.test(token))) return null;
  const measured = tokens.filter(token => token !== '?').map(Number);
  if (measured.some(n => !Number.isSafeInteger(n) || n > 1000000000)) return null;
  measured.sort((a,b) => a-b);
  const middle = Math.floor(measured.length / 2);
  const median = measured.length === 0 ? null : measured.length % 2 ? measured[middle] : (measured[middle-1] + measured[middle]) / 2;
  return { posts: tokens.length, measured: measured.length, missing: tokens.length - measured.length, median };
}
export function compareOutcomes(first, second) {
  const a = parseOutcomes(first), b = parseOutcomes(second);
  if (!a || !b) return null;
  return { a, b, comparable: a.measured >= 2 && b.measured >= 2 };
}
