# Contributing to Barnameh

For substantial changes, open an issue before implementation. Describe the workflow, current behavior, and proposed outcome. For smaller fixes, create a branch in your fork and submit a focused pull request.

1. Follow the [build instructions](README.md#development).
2. Add a regression test that reproduces the problem with synthetic records.
3. Run `npm run build` and `npm test`. Run `npm run release` for installer or website changes.
4. Describe the results and any remaining gaps. Include screenshots for visual changes.

Write documentation and pull requests in English. Keep the application interface in Persian. Check right-to-left layout, mixed-direction text, keyboard navigation, both themes, and narrow windows. Calendar tests should cover Saturday week boundaries and the transition between Persian calendar years.

For storage changes, test an upgrade and restore using a disposable profile. Preserve existing records and document any schema changes. Never commit a personal database, private assets, credentials, or build outputs.

By submitting a contribution, you agree to license it under the project's MIT license.
