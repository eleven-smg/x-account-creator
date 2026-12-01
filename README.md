# X Account Creator

An open-source project exploring a visible, user-authorized X account signup assistant, with an emphasis on clear status, privacy, and testability.

> **Status: planning.** This repository is a starting point. Signup, Gmail integration, vaults, network routing, and the interface have not been implemented or tested. A script, extension, or other form has not yet been selected.

## Proposed workflow

1. The user starts a visible signup run. The requested design does not include manually taking over the automated browser; its behavior when a service requires a human challenge remains an open design question.
2. Choose an address from an email vault containing user-provided Gmail aliases for one authorized mailbox. When the vault is exhausted, generate plus-address or dot variants if applicable and supported by both Gmail and the signup service.
3. Retrieve the correct verification message from the connected Gmail inbox and enter its code in the signup flow. The user authorizes mailbox access; account secrets and codes must not be logged.
4. Select a username from a user-provided vault. Handle unavailable names by moving to the next candidate; when the vault is exhausted, generate candidates from a user-supplied base name plus random characters. The exact retry point depends on the signup flow and whether an account may already have been created.
5. Support a configurable proxy or VPN routing option per account where technically feasible. Per-account VPN isolation is not assumed; validate routing and prevent accidental use of the wrong connection.
6. Show progress, cancellation, failures, and an unknown result without exposing passwords, verification codes, or session tokens.

Alias acceptance, inbox delivery, username availability, per-account routing, and live signup behavior depend on the services and have not been verified. Gmail address variations do not guarantee that a signup provider will accept them as distinct accounts.

This project is not affiliated with X or Google. Use it only with permission and in compliance with applicable platform terms and laws. Do not use it to evade verification, create deceptive accounts, or send spam.

## Roadmap

Development tasks and proposed acceptance criteria live in [GitHub Issues](https://github.com/eleven-smg/x-account-creator/issues). The workflow, technology stack, and integration details are subject to change.

## Contributing

Contributions are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md), discuss substantial changes in an issue, and avoid committing credentials or personal information.

## License

[MIT](LICENSE)
