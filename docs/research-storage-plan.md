# Research sample saving: assessment and plan

Status: **design only**; the browser experiment keeps results in memory and does not save research samples. The separate manual experiment planner can optionally save its own format/date/metric settings in browser storage; it does not save collected accounts or posts. Tracked in [#29](https://github.com/eleven-smg/x-account-creator/issues/29).

## Findings and decision

- X's [automation rules](https://help.x.com/en/rules-and-policies/x-automation) prohibit scripting its website and warn of account suspension. The current no-API browser experiment is not a policy-compliant access method; a consent checkbox does not make it compliant.
- X's [Developer Policy, Content compliance](https://docs.x.com/developer-terms/policy) says that stored X Content must reflect modifications and deletions, including removal within 24 hours of a request by X or an applicable account owner. It also restricts redistribution. This policy is relevant to applications using X's developer platform; it does not establish permission to collect or store data from the current website-scripting experiment.
- The current prototype has no reliable refresh, deletion notification or rights review and cannot guarantee compliance. **Do not add persistence or export for collected X content to this experiment yet.** Check applicable terms for the actual acquisition method and intended use before any live data is saved. User consent alone is not a substitute for this review.

## Proposed future design, contingent on review

1. Default to temporary results; explain source, collected fields, collection time, coverage and retention before an explicit opt-in. No background capture.
2. Define a minimal versioned record: account/post identifiers, links, UTC timestamps, observation time and only content/metadata the approved source permits. Do not store media files, passwords, verification codes, session cookies, or inferred locations.
3. Provide visible list, per-sample delete, clear-all, and clear states for unsaved, saved, stale and removed content. Design deletion and updates from the source before committing data to disk.
4. Document encryption and operating-system protections accurately; offer backup/export only after a separate redistribution and privacy review. A locally stored copy is not automatically compliant or secure.
5. Test creation, refresh, deletion, corruption, missing fields and schema migration using synthetic data. Confirm whether a source permits reliable status refresh; when it cannot, don't claim that deletion requirements are satisfied.

Alternatives such as user-supplied files require their own rights, retention and source review; they are not automatically authorized. This plan does not require an API key and does not add a live storage implementation.
