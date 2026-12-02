// Experimental in-memory model for local fake-data tests. Not a secure vault.
// Passwords, verification codes and tokens are deliberately not accepted.
const fields = ['username', 'displayName', 'dateOfBirth', 'mailbox', 'alias'];
function validDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
}

export class DemoAccountRecords {
  #records = new Map();
  #nextId = 1;

  add(input) {
    if (!input || typeof input !== 'object' || Array.isArray(input) || Object.keys(input).some((key) => !fields.includes(key))) {
      throw new Error('Only the supported demo account fields are accepted.');
    }
    if (fields.some((key) => typeof input[key] !== 'string' || !input[key].trim())) {
      throw new Error('All demo account fields are required.');
    }
    if (!validDate(input.dateOfBirth)) throw new Error('Date of birth must be a valid YYYY-MM-DD date.');
    // No account existence, mailbox ownership, alias routing or username availability is asserted.
    const id = String(this.#nextId++);
    const record = Object.fromEntries(fields.map((key) => [key, input[key].trim()]));
    this.#records.set(id, { id, ...record, signupStatus: 'unknown', accountStatus: 'unknown' });
    return this.get(id);
  }
  get(id) {
    const record = this.#records.get(id);
    return record ? { ...record } : null;
  }
  list() { return [...this.#records.values()].map((record) => ({ ...record })); }
  remove(id) { return this.#records.delete(id); }
}
