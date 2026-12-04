# Bounded sample collection (offline groundwork)

`research/sampling.mjs` is a provider-independent, in-memory helper exercised only with synthetic fixtures. It is not connected to the Research Lab UI or X and does not fetch or save content on its own. A real source must be separately reviewed for platform permissions, privacy, access conditions, retention and deletion before integration. In particular, this helper does not authorize website scripting.

A supplied provider accepts `{ cursor, signal }` and returns `{ posts, nextCursor }`; every post needs a nonempty string `id`. A null cursor signifies only that the provider says there are no more pages. This is **not** proof that the account's earliest post was reached or that the provider exposed every post. Filters, pinned posts, replies, deletions and source-specific omissions need explicit verification when an authorized source is selected.

The helper deduplicates IDs, sorts valid offset-bearing timestamps newest first, puts unknown times last, and reports the observed date range and unknown-time count. It bounds page and post counts, detects repeated cursors and malformed pages, and reports cancellation, limits or source errors without exposing provider error details. Cancel is signaled to a provider; the helper stops waiting even if a provider ignores the signal, but it cannot force an uncooperative provider to stop its own work. No continuation token or sample is persisted.

Run `node --test tests/research-sampling.test.mjs`. These tests do not verify actual source ordering, pagination behavior, complete history, authentication or a live X connection. The current browser experiment remains initial-page-only.
