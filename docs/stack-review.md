# Draft PR review and release path

This is a review snapshot, not an instruction to merge. Current draft branches build in this order:

1. [#13](https://github.com/eleven-smg/x-account-creator/pull/13) → [#14](https://github.com/eleven-smg/x-account-creator/pull/14) → [#19](https://github.com/eleven-smg/x-account-creator/pull/19): signup mock, candidate vaults and fake account record model.
2. [#24](https://github.com/eleven-smg/x-account-creator/pull/24) → [#25](https://github.com/eleven-smg/x-account-creator/pull/25): privacy/research plan and synthetic research prototype.
3. [#28](https://github.com/eleven-smg/x-account-creator/pull/28) → [#33](https://github.com/eleven-smg/x-account-creator/pull/33) → [#34](https://github.com/eleven-smg/x-account-creator/pull/34) → [#35](https://github.com/eleven-smg/x-account-creator/pull/35) → [#36](https://github.com/eleven-smg/x-account-creator/pull/36) → [#37](https://github.com/eleven-smg/x-account-creator/pull/37): experimental browser lookup, CI, reliability, time analysis and headed smoke test.

The current head commit of each branch above was checked as a descendant of the preceding base; this verifies the current commit ancestry, not future mergeability or an approval. [#26](https://github.com/eleven-smg/x-account-creator/pull/26) is a separate API-based alternative based on #25, not a dependency of the no-API experiment and not selected by the user. None of these drafts should be assumed to be on `main`.

## Before merging

- Review the changes and check statuses in dependency order. Check for updated commits, conflicts and protections again at merge time; ancestry can change. Get the required review/approval and do not silence failures.
- Confirm the chosen release scope and policy position. X prohibits website scripting; the browser experiment is not a compliant substitute for the API. Do not imply that the signup mock creates accounts or that the research module has full history or reliable virality predictions.
- Run `npm test`, then `npm run test:headed` on a desktop (or `xvfb-run -a npm run test:headed` with Xvfb). Both use test fixtures. Separately record any real-site check, its coverage and how the browser was launched.
- Document what is and isn't validated, including missing location, partial metadata, no saved results, and user desktop setup. Review contribution/license notices and avoid real personal data or credentials in fixtures, logs and examples.
