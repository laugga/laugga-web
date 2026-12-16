# The practice

How this repository is checked, and which of its files come from the template.
From the template: change it there.

## Which files are whose

The repository was generated with Copier from
[laugga/ops-templates](https://github.com/laugga/ops-templates), as the kind
`web`; `.copier-answers.yml` records the version and the answers.

- **The template's**: `CLAUDE.md`, `CODEOWNERS`, `make/common.mk`,
  `make/deploy.mk`, `docs/practice.md` (this file),
  the workflows in `.github/workflows/`,
  `scripts/` (the files the template put there),
  `eslint.practice.js`, `.prettierrc.yaml`, `vitest.config.ts`,
  `tests/ui/playwright.config.ts`, `tests/ui/accessibility.spec.ts`,
  `tests/architecture/practice.cjs`. Never edited here:
  `copier update` brings each new version in, and one that differs from its
  kind's is reported as a warning. A change every repository of this kind needs
  is a pull request to ops-templates.
- **The repository's**: everything else, and the only files a change made for
  this repository alone goes in. The template wrote a first version
  once, such as `Makefile`, `eslint.config.js`, `knip.json`, `package.json`
  and the baselines, and never writes it again.

A repository extends the template's files instead of editing them: the
`Makefile` includes `make/common.mk` and adds targets, `eslint.config.js`
spreads `eslint.practice.js`, `tests/architecture/dependency-cruiser.cjs`
extends `practice.cjs`. A rule of its own has a message that
says what it holds and why, after the rule's name (`no-gtag: …`), and
a failing and a passing file, in
`tests/lint/<rule>/fails/` and `tests/lint/<rule>/passes/`: without both, `make lint` fails.

To take a new template version: `copier update --defaults`, then
`npm install` when it changed a dependency, then `make check`.

## The checks

`make check` runs before each push, and CI runs `make check test` as the one
job `Build and test` the branch rules require. `make logs` prints the log of a
step that failed.

`make lint` and `make analyze` fail on any finding, and `make lint` reads the
tests as it reads the source. What each target holds is in the files it reads,
never in this one:

| Target | Its rules are in |
|---|---|
| `make lint` | `eslint.practice.js` and `eslint.config.js`, `.prettierrc.yaml`, `tsconfig.json`, `scripts/docs.mjs` for the documents |
| `make analyze` | `knip.json`, and `PAGE_WEIGHT_KB`, which the `Makefile` may set |
| `make test-unit` | `vitest.config.ts`, `.coverage-floor` |
| `make test-ui` | `tests/ui/` |
| `make test-architecture` | `tests/architecture/` |

## Baselines and floors

Old code meets a new rule through a baseline: `eslint-suppressions.json` and
`.jscpd-baseline.json`, written by `make lint-baseline-update`. A baseline only
shrinks: `make lint` fails when one grows in a change that does not also change
the lint configuration. `.coverage-floor` only rises: `make test-unit` fails
below it, and `make coverage-floor-update` raises it.

## Versioning

`scripts/version.sh` comes from ops-templates' `base/scripts/`: never edit it here.
`make version` prints `LANE`, `VERSION`, `BUILD_NUMBER`, `FULL_VERSION` and
`COMMIT` lines, and is how anything outside the repository asks; every `deploy-*` target
lists `check-deployable` as a prerequisite, so nothing uncommitted or unpushed
is deployed. `make help` lists the targets, and the make guide in
[laugga/ops-templates](https://github.com/laugga/ops-templates/blob/main/docs/make.md)
says what each means. A working branch's full version is its task id and commit,
`LM-611+a1b2c3d`. `VERSION_TASK_PREFIXES` in the `Makefile` sets the prefixes looked
for, separated by spaces; the default is `LM OPS`.

