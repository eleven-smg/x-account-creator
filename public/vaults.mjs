// Local demo only. No provider availability or mailbox ownership is checked.
const emailKey = (s) => s.toLowerCase();
const userKey = (s) => s.toLowerCase();
const rows = (text) => text.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);

function gmailParts(address, allowPlus) {
  const match = /^([a-z0-9]+(?:\.[a-z0-9]+)*)(?:\+([a-z0-9._-]+))?@gmail\.com$/i.exec(address);
  if (!match || match[1].replaceAll(".", "").length > 30 || (!allowPlus && match[2])) throw new Error("Use a valid personal @gmail.com base address without a plus tag.");
  return { local: match[1].toLowerCase(), identity: match[1].replaceAll(".", "").toLowerCase() };
}

export class EmailVault {
  constructor(base, text = "", mode = "plus") {
    this.base = gmailParts(base.trim(), false);
    if (!['plus', 'dots'].includes(mode)) throw new Error("Choose a supported alias mode.");
    this.mode = mode;
    this.entries = [];
    this.used = new Set();
    this.cursor = 0;
    this.generated = 1;
    const seen = new Set();
    for (const entry of rows(text)) {
      let parts;
      try { parts = gmailParts(entry, true); } catch { throw new Error("The email list contains an invalid Gmail address."); }
      if (parts.identity !== this.base.identity) throw new Error("Every email must be an alias of the supplied Gmail base address.");
      const key = emailKey(entry);
      if (!seen.has(key)) { seen.add(key); this.entries.push(entry); }
    }
  }
  snapshot() { return { cursor: this.cursor, generated: this.generated, used: new Set(this.used) }; }
  restore(state) { this.cursor = state.cursor; this.generated = state.generated; this.used = new Set(state.used); }
  next() {
    while (this.cursor < this.entries.length) {
      const candidate = this.entries[this.cursor++];
      if (!this.used.has(emailKey(candidate))) { this.used.add(emailKey(candidate)); return candidate; }
    }
    const canonical = this.base.identity;
    const maxMask = 2 ** (canonical.length - 1);
    // Cap work even for long usernames; tell the caller if no unused candidate is found.
    for (let attempts = 0; attempts < 10000; attempts++) {
      let local;
      if (this.mode === "plus") local = `${this.base.local}+demo${this.generated++}`;
      else {
        if (this.generated >= maxMask) throw new Error("Dot variants are exhausted. Choose plus aliases or a new session.");
        const mask = this.generated++;
        local = canonical[0];
        for (let i = 1; i < canonical.length; i++) local += (Math.floor(mask / 2 ** (i - 1)) % 2 ? "." : "") + canonical[i];
      }
      const candidate = `${local}@gmail.com`;
      if (!this.used.has(emailKey(candidate))) { this.used.add(emailKey(candidate)); return candidate; }
    }
    throw new Error("Could not find an unused email variant.");
  }
}

export class UsernameVault {
  constructor(base, text = "", random = Math.random) {
    this.base = base.trim();
    if (!/^[a-z0-9_]{1,11}$/i.test(this.base)) throw new Error("Use a username base of 1–11 letters, numbers, or underscores.");
    this.random = random;
    this.entries = [];
    this.used = new Set();
    this.cursor = 0;
    const seen = new Set();
    for (const entry of rows(text)) {
      if (!/^[a-z0-9_]{1,15}$/i.test(entry)) throw new Error("Username entries must be 1–15 letters, numbers, or underscores.");
      const key = userKey(entry);
      if (!seen.has(key)) { seen.add(key); this.entries.push(entry); }
    }
  }
  snapshot() { return { cursor: this.cursor, used: new Set(this.used) }; }
  restore(state) { this.cursor = state.cursor; this.used = new Set(state.used); }
  next() {
    while (this.cursor < this.entries.length) {
      const candidate = this.entries[this.cursor++];
      if (!this.used.has(userKey(candidate))) { this.used.add(userKey(candidate)); return candidate; }
    }
    const alphabet = "abcdefghijklmnopqrstuvwxyz0123456789";
    for (let attempts = 0; attempts < 100; attempts++) {
      let suffix = "";
      for (let i = 0; i < 4; i++) suffix += alphabet[Math.floor(this.random() * alphabet.length)];
      const candidate = `${this.base}${suffix}`;
      if (!this.used.has(userKey(candidate))) { this.used.add(userKey(candidate)); return candidate; }
    }
    throw new Error("Could not find an unused username candidate.");
  }
}
