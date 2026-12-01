# X Account Creator

An open-source project exploring a visible, user-authorized X account signup assistant, with an emphasis on clear status, privacy, and testability.

> **Status: planning.** Signup, Gmail integration, vaults, network routing, CAPTCHA handling, the step map, and the interface have not been implemented or tested. A script, extension, or other form has not yet been selected.

## Proposed workflow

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

Development tasks and proposed acceptance criteria live in [GitHub Issues](https://github.com/eleven-smg/x-account-creator/issues). The workflow, technology stack, and integration details are subject to change.

## Contributing

Contributions are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md), discuss substantial changes in an issue, and avoid committing credentials or personal information.

## License

[MIT](LICENSE)
