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

This is a single local mock page, not a live browser integration: it does not create accounts, access Gmail, use proxies, or solve real challenges. Its state exists only in memory and resets on reload. Node.js is needed only for the coordinator unit tests:

```sh
node --test tests/*.test.mjs
```

## Try the research demo

Run `python3 -m http.server 8766 --bind 127.0.0.1 --directory research` and open `http://127.0.0.1:8766/`. This independent dashboard uses fictional fixtures only; it does not look up real accounts, call X, download media, or post anything. Select a sample account, compare timezones, filter posts, and inspect illustrative format summaries. The comparison timezone is user-selected, not the creator’s verified timezone. Metrics are synthetic snapshots, not evidence about the X algorithm. Stop the server with Ctrl+C.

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

See the proposed [security design](docs/security-design.md) and separately runnable [research-module plan](docs/research-module-plan.md). Development tasks and proposed acceptance criteria live in [GitHub Issues](https://github.com/eleven-smg/x-account-creator/issues). The workflow, technology stack, and integration details are subject to change.

## Contributing

Contributions are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md), discuss substantial changes in an issue, and avoid committing credentials or personal information.

## License

[MIT](LICENSE)
