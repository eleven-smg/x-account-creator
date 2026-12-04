# Project roadmap

This roadmap separates the signup assistant from the independently runnable Research Lab. Issues describe requested or proposed work, not finished features. Policy review can change or block a proposed feature. Follow [#32](https://github.com/eleven-smg/x-account-creator/issues/32) for this roadmap.

## Current state

- **Signup assistant:** local fake-data step map, takeover/resume, candidate vault demo and optional user-directed checklist; no real signup, Gmail inbox, proxy routing, challenge solving or persistent account records. See draft [#13](https://github.com/eleven-smg/x-account-creator/pull/13), [#14](https://github.com/eleven-smg/x-account-creator/pull/14), and [#19](https://github.com/eleven-smg/x-account-creator/pull/19).
- **Research Lab:** [#28](https://github.com/eleven-smg/x-account-creator/pull/28) is an API-free experiment that opens a visible browser to read the initially rendered public posts. Results are temporary and incomplete; the production headed launcher passed a local-fixture test under a virtual display; an unmodified live X lookup on a desktop remains unverified. X prohibits website scripting and warns of account restrictions: [X automation rules](https://help.x.com/en/rules-and-policies/x-automation). It does not bypass login or challenges.
- **Additional draft [#38](https://github.com/eleven-smg/x-account-creator/pull/38):** manual experiment planner, user-directed onboarding checklist, bounded sampling groundwork, research reliability and review documentation. The planner is manual, can compare user-entered outcomes in memory, and offers opt-in local saving of settings only; the manual checklist remains temporary. Sampling is not connected to X.
- **Branches:** the above PRs are drafts in a dependency chain, not merged into `main`. PR #28 builds on #25, which builds on #24, #19, #14 and #13. PR #26 is a separate API-based alternative that the user has not selected. This roadmap and CI draft builds on #28. Refer to the branch README for local setup.

## Stage 1 — foundation and safe delivery

- Review supported signup approach and platform policies [#1](https://github.com/eleven-smg/x-account-creator/issues/1).
- Minimize and redact sensitive data [#4](https://github.com/eleven-smg/x-account-creator/issues/4), establish tests and CI [#6](https://github.com/eleven-smg/x-account-creator/issues/6), and document setup and limitations [#7](https://github.com/eleven-smg/x-account-creator/issues/7). The offline CI draft does not validate a live X search.

## Stage 2 — signup assistant

- Workflow, accessibility, safe takeover and resume: [#2](https://github.com/eleven-smg/x-account-creator/issues/2), [#5](https://github.com/eleven-smg/x-account-creator/issues/5), [#11](https://github.com/eleven-smg/x-account-creator/issues/11).
- Authorized Gmail inbox and address/username candidates: [#3](https://github.com/eleven-smg/x-account-creator/issues/3), [#8](https://github.com/eleven-smg/x-account-creator/issues/8), [#9](https://github.com/eleven-smg/x-account-creator/issues/9). Alias acceptance and delivery are not guaranteed.
- Proxy distribution and VPN feasibility [#10](https://github.com/eleven-smg/x-account-creator/issues/10); challenge handling and manual fallback [#12](https://github.com/eleven-smg/x-account-creator/issues/12).
- Account metadata and credential design [#15](https://github.com/eleven-smg/x-account-creator/issues/15), [#16](https://github.com/eleven-smg/x-account-creator/issues/16). The requested X password file/rotation is not planned as originally described because [X's developer policy](https://docs.x.com/developer-terms/policy) prohibits applications from requesting or storing X credentials. Use an independent password manager.
- **Gate:** X prohibits website scripting; do not interpret earlier signup-automation ideas as approved or implemented. Investigate permitted alternatives first.

## Stage 3 — account status and onboarding

- Research evidence-based account status [#17](https://github.com/eleven-smg/x-account-creator/issues/17) and a user-directed onboarding checklist [#18](https://github.com/eleven-smg/x-account-creator/issues/18). Do not infer a shadow ban from a failed search, promise a reliable health score or automate engagement.

## Stage 4 — Research Lab

- Research design and fixture dashboard [#20](https://github.com/eleven-smg/x-account-creator/issues/20), [#23](https://github.com/eleven-smg/x-account-creator/issues/23); post times and media metadata [#22](https://github.com/eleven-smg/x-account-creator/issues/22).
- Compare supported account-sampling options [#21](https://github.com/eleven-smg/x-account-creator/issues/21) with the user's preferred no-API browser experiment [#27](https://github.com/eleven-smg/x-account-creator/issues/27). Both have access and policy constraints; the browser option is not a policy-compliant substitute for an approved integration.
- Design consent-based sample saving [#29](https://github.com/eleven-smg/x-account-creator/issues/29), investigate broader history and coverage [#30](https://github.com/eleven-smg/x-account-creator/issues/30), and develop evidence-backed research reports and experiments [#31](https://github.com/eleven-smg/x-account-creator/issues/31).
- Do not claim to reconstruct the full live algorithm or guarantee virality. The comparison timezone is user-selected, not a verified creator location. Media dimensions may describe previews rather than originals.

## Stage 5 — review and release

Review each stacked PR and its checks in dependency order; do not merge or close issues merely because a demo exists. Verify clean install, local headed-browser behavior, accessibility, permissions and policy choices. Clearly separate fixture tests, limited live checks, known gaps and release readiness. Do not silence failing tests to appear ready.
