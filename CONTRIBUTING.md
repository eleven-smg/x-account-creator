# Contributing

Thanks for helping build the signup assistant and Research Lab!

1. Check the [roadmap](ROADMAP.md), open issues and [draft stack](docs/stack-review.md); discuss substantial changes before starting.
2. Fork the repository and create a focused branch. Explain scope, dependencies, known gaps and tests in your pull request. Do not imply that draft or simulated work is live.
3. Install Node.js and run `npm install`, `npx playwright install chromium`, and `npm test`. For the headed local-fixture smoke test, use `npm run test:headed` on a graphical desktop or `xvfb-run -a npm run test:headed` on Linux with Xvfb.
4. Use synthetic fixtures only in tests and CI. Never commit passwords, verification codes, tokens, cookies or personal data. Never create real accounts in CI.
5. Follow applicable service rules and privacy requirements. X prohibits website scripting; the no-API browser experiment is explicitly risk-labeled and is not a policy-compliant substitute. Do not implement login/challenge bypasses, spam or deceptive engagement.
6. If you change data handling, review [the storage plan](docs/research-storage-plan.md) and explain permissions, deletion and retention. No persistence of collected X data is currently implemented.

The signup assistant is a local simulation. Research search is experimental, returns initially rendered posts only, and is not guaranteed to work against X. See the README for setup and limitations.
