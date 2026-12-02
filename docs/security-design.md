# Security and privacy design (proposal)

Status: design only. No secure storage, account integration, or production data handling is implemented. This document is not a security audit. Read the current [X Developer Policy](https://docs.x.com/developer-terms/policy) and [automation rules](https://help.x.com/en/rules-and-policies/x-automation) before development or deployment.

## Policy gate

X's developer policy says applications may not request or store X passwords or account credentials directly. The proposed product must not import, rotate, collect, or save X passwords, including in an encrypted store. Users manage passwords independently in a password manager of their own choice. Research approved OAuth/Sign in with X authorization separately. X's automation rules prohibit non-API website scripting; the earlier live-signup automation concept needs redesign and explicit verification of permitted alternatives. Do not assume an account-creation API exists.

## Data classification

- X passwords: out of scope; never requested or stored.
- Permitted OAuth tokens: secret; only if an authorized integration is approved. Use a well-maintained OS credential-store integration, scoped credentials and revocation; never log or export tokens in plaintext. Validate OS-specific behavior rather than assuming every keychain is encrypted or protected equally.
- Account metadata: username, display name, mailbox and alias are personal data. Date of birth is sensitive personal data in this context: collect only if genuinely necessary, with explicit consent; default to not storing it. Retention and deletion must be configurable and documented.
- Verification codes and inbox messages: ephemeral; no logs, analytics or persistence. Minimize Gmail scopes and obtain explicit authorization.

## Proposed architecture

1. Default to the existing fake-data, in-memory demo. Separate real provider interfaces and persistence from it; never copy fixture credentials to a real implementation.
2. Introduce a provider-neutral credential-store interface only after choosing and reviewing established OS libraries. Store permitted tokens by opaque reference, not in metadata records or logs. Do not write a custom cryptographic scheme.
3. Investigate a reviewed, maintained encrypted data-store solution for the personal metadata, with explicit lock/unlock and suitable platform support. Do not persist plaintext or silently fall back to it when encryption is unavailable. Select algorithms, key handling and recovery only with security review.
4. Allow deletion and explain what is removed, what may remain in system backups and how to revoke linked authorizations. Require explicit action for any backup/export, warn about risks, and verify the backup and recovery design before shipping.
5. Track a record as unknown until supported provider evidence confirms an outcome. Do not automatically retry when an account might already exist.

## Threats and limitations

This design aims to reduce accidental exposure through logs, source control, local files, error reports and lost backups. It does not protect an unlocked application or compromised operating system from malware, malicious browser extensions, a person with access to an unlocked session, or a hostile dependency. Avoid exposing sensitive fields to unrelated code. No security guarantee is implied without implementation and independent review.

## Required verification before production

- Review current platform policies, API capabilities, scopes, costs and OAuth flow; record decisions and dates.
- Threat-model access boundaries, application lock, operating-system permissions, crash reports, dependency supply chain, deletion, backups and account recovery.
- Test with dummy data only: redaction, unavailable storage, denial/revocation, lock state, cancellation, deletion, and no plaintext fallback.
- Perform independent security review and documented recovery testing. Never claim storage is secure solely because it uses encryption.

Tracking: [#4](https://github.com/eleven-smg/x-account-creator/issues/4), [#15](https://github.com/eleven-smg/x-account-creator/issues/15), [#16](https://github.com/eleven-smg/x-account-creator/issues/16).
