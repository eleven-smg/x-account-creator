# X Account Creator

An open-source project exploring a visible, user-authorized X account signup assistant, with an emphasis on clear status, privacy, and testability.

> **Status: prototype.** A local simulated step map is available. The mock now includes in-memory email and username candidate vaults. Real X signup, Gmail integration, proxy routing, CAPTCHA handling, and external-browser takeover are not implemented.

## Try the local prototype

Requires Python 3. Start the local demo with:

```sh
python3 server.py
```

The command opens a browser at `http://127.0.0.1:8765/`; stop the server with Ctrl+C. Use **Start demo**, then **Take over** to interact with the simulated form. Verification is deliberately blocked for the demonstration: take over and enter the on-screen demo code, then choose **Continue automation**. **Cancel run** stops the demo.

Open **Email & username vaults** to paste or import text lists and configure fallback candidates. Both a Gmail base address and username base are required. Choose plus or dot fallback; Gmail aliases are checked for matching syntax, not ownership or delivery. The demo does not check username availability. Usage is held only in page memory and survives **Start again**, but reload clears it; do not rely on it for real account tracking. Cancellation reserves the chosen candidates for the session.

Open **After signup: your next steps** for an optional manual checklist. Mark each item done, skipped or not started; the checklist does not perform actions or assess account health. Choices are held only in the tab and are cleared on reload.

This is a single local mock page, not a live browser integration: it does not create accounts, access Gmail, use proxies, or solve real challenges. Its state exists only in memory and resets on reload. The full test suite requires Node.js, the project dependencies and Playwright Chromium:

```sh
node --test tests/*.test.mjs
```

## Experimental browser-based research

**Platform warning:** [X prohibits non-API website scripting and warns it can lead to account restrictions or suspension](https://help.x.com/en/rules-and-policies/x-automation). This experiment is not a policy-compliant substitute for the X API. Review the risks before deciding whether to use it.

This independent, no-API experiment opens a visible browser and attempts to read up to ten initially rendered public posts for a user-provided handle. It does not log in, solve challenges, bypass restrictions, scroll for older posts, or use proxies. If X requires login or blocks access, lookup stops. It makes external requests to X only when the user explicitly searches; it does not require a paid API key, but availability is not guaranteed.

Requires Node.js 18+ and a local graphical desktop. In the repository directory:

```sh
npm install
npx playwright install chromium
npm run research
```

Open `http://127.0.0.1:8766/`, enter a username and acknowledge the policy warning. The experimental extractor was checked on X’s public profile in a shared browser and tested offline with fixtures. On 4 Dec 2026, that extractor-only check selected four posts from six visible articles; this does not establish complete or correct coverage. **The production headed-browser launcher has passed a local-fixture test under a virtual display; a live X lookup using that exact launch path has not yet been verified end to end.** If Chromium fails to install, refer to the official Playwright installation documentation; the program will not automatically bypass site restrictions. If a visible browser cannot start, run on a machine with a graphical desktop (on Linux, check the display session). If the profile cannot load or no posts are visible, check connectivity and whether X allows access; the tool cannot bypass login or challenges.

Only currently rendered posts are shown, not full history. Attribution uses page-structure heuristics and may miss or misidentify posts; ambiguous quoted text, media and metrics may be omitted. The dashboard groups sampled posts into four posting-time windows in your selected timezone, with counts, median available likes, and counts of missing and post-ID-estimated times. When at least two formats have two measured posts each, it offers a simple original-content experiment to compare them; these small samples are descriptive, not a recommended posting time or a prediction. Media may be missed and dimensions describe loaded previews, not necessarily original files. Posting time may be estimated from the post ID if not shown in the page; the app labels this. The second timezone is user-selected, not the creator's verified timezone. Metrics can be unavailable, and small samples cannot reveal the full X algorithm or predict virality. Location, credentials and sessions are not collected; results remain in the browser tab until cleared or reloaded unless you explicitly download them; no media files are saved by the app. Respect content rights and applicable platform rules.

The optional **Download sample (JSON)** button exports all posts in the current visible sample, regardless of the format filter, with captions, post links, observed metrics, timestamps in UTC and the selected comparison timezone, and available media preview dimensions. It does not save credentials, sessions, media files, later updates or the full account history. The downloaded file is unencrypted: keep or delete it yourself, and respect content rights and platform rules. You can later use **Open a sample** to load a version-1 Research Lab JSON file into the tab without contacting X. Imported snapshots are not verified or refreshed; malformed or overly large files are rejected. Clearing the tab does not delete the downloaded file.

The **Plan an original-content test** section lets you choose two formats, a date window, a metric and a common measurement age. The planner is available even without a search. It never posts. You can optionally enter your own numeric outcomes to compare measured counts and medians; those outcomes remain in the tab and are not saved. You may explicitly save one plan in browser local storage and load or delete it later; saving replaces the prior plan. Only the selected formats, dates, metric and comparison age are stored—not profiles or posts. Storage is unencrypted, accessible to the browser profile and may be cleared; use caution on shared devices. The separate [bounded sampling helper](docs/bounded-sampling.md) is fixture-tested groundwork, not connected to this UI or to X.

Run `npm test` after the Chromium installation to execute offline fixture tests. To exercise the production headed launcher against a local fixture, run `npm run test:headed` in a graphical desktop session (on Linux CI, `xvfb-run -a npm run test:headed`). No test needs credentials or contacts X. A virtual-display fixture test does not prove that a live X lookup or your own desktop setup will work.

## Experimental account-record model

The test-only `DemoAccountRecords` model represents a username, display name, date of birth, mailbox and alias as separate fields, with signup and account status initially unknown. It is not connected to the interface and holds data in memory only. It deliberately rejects passwords and tokens. It does not persist or encrypt data, verify account status, or provide a credential vault; do not use it for real account details. See the issues for the proposed secure storage, status checks and user-directed onboarding work.

## Earlier proposed workflow — policy review required

The following describes earlier ideas, not approved or implemented functionality. X’s current automation rules prohibit scripting the X website and its developer policy prohibits applications from requesting or storing X passwords. The workflow must be redesigned around permitted capabilities before implementation. See [security design](docs/security-design.md).

1. The user starts a visible signup run and can watch the automation. A step map shows progress and provides a **Take over** action for each active step. Taking over pauses automation and hands control to the user; once the step is complete, the user can choose **Continue automation**. Resume should verify the current state rather than assume a step succeeded.
2. Choose an address from an email vault containing user-provided Gmail aliases for one authorized mailbox. When the vault is exhausted, generate plus-address or dot variants if applicable and supported by both Gmail and the signup service.
3. Retrieve the correct verification message from the connected Gmail inbox and enter its code. The user authorizes mailbox access; account secrets and codes must not be logged.
4. Select a username from a user-provided vault. Handle unavailable names by moving to the next candidate; when the vault is exhausted, generate candidates from a user-supplied base name plus random characters. The retry point depends on whether an account may already have been created.
5. Offer an optional proxy toggle and a user-supplied proxy pool. Allocate proxies across accounts as evenly as possible: one proxy can serve the whole run; 10 proxies for 20 accounts would allocate two accounts per proxy. Define stable assignments and prevent unintended direct connections if a configured proxy fails. VPN support is a separate feasibility question because system-wide VPNs are not automatically isolated per account.
6. Evaluate a CAPTCHA-solving extension or integration only where permitted by the service. If a challenge cannot be handled, expose the blocked step so the user can take over. Facial verification remains a user-performed action where required.
7. Show progress, cancellation, failures, and unknown outcomes without exposing passwords, verification codes, or session tokens. Bound retries and stop safely rather than loop indefinitely or duplicate completed work.

Alias acceptance, inbox delivery, username availability, proxy routing, challenge handling, browser profile limits, and live signup behavior depend on the services and have not been verified. Gmail address variations do not guarantee that a signup provider will accept them as distinct accounts.

This project is not affiliated with X or Google. Use it only with permission and in compliance with applicable platform terms and laws. Do not use it to evade verification, create deceptive accounts, or send spam.

## Roadmap

See the proposed [security design](docs/security-design.md) and separately runnable [research-module plan](docs/research-module-plan.md). Development tasks and proposed acceptance criteria live in [GitHub Issues](https://github.com/eleven-smg/x-account-creator/issues). For branch dependencies see the [draft stack review](docs/stack-review.md); for the decision not to save collected X data yet see the [research storage plan](docs/research-storage-plan.md). The workflow, technology stack, and integration details are subject to change.

## Contributing

Contributions are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md), discuss substantial changes in an issue, and avoid committing credentials or personal information.

## License

[MIT](LICENSE)
