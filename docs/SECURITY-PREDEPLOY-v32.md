# Security / dependency notes — v32

## Changes in this revision

- Added an npm override to use `glob@13.0.6` instead of deprecated `glob@10.x` / `glob@11.x` transitive versions.
- Added a version-pinned `allowScripts` approval for `esbuild@0.28.2`. Its postinstall is needed to select/install the binary for the current platform and must be allowed intentionally, not by approving every package script.
- No `--force` upgrade was applied.

## Important audit limitation

The supplied installation log contains only the summary `7 high severity vulnerabilities`; it does not identify the affected packages/advisories or whether fixes require semver-major upgrades. The workspace could not reach `registry.npmjs.org` (`EAI_AGAIN`), and the supplied archive contains no `package-lock.json`, so a fresh install, `npm audit`, build, and a reliable resolution of those seven advisories could not be performed here. This revision **must not be described as having cleared all seven high-severity advisories**.

Run from the project root in the deployment environment and retain the generated report:

```bash
npm install
npm audit --json > npm-audit.json
npm audit --audit-level=high
```

For advisories that npm can resolve within current semver ranges, review and run:

```bash
npm audit fix
npm audit --json > npm-audit-after.json
```

Do not run `npm audit fix --force` blindly. Any remaining advisories should be fixed from the exact `npm-audit.json` report, then verify with the project checks and a production build.

## Reproducible deploy recommendation

Commit the `package-lock.json` generated after reviewing the dependency updates, then use `npm ci` in CI/deploy. The provided v31 archive did not include a lockfile, so v32 intentionally does not fabricate one.
