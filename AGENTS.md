# AGENTS.md

A map of this repository for agents and contributors; the detail is in the
files it points to. Workflow conventions — branches, pull requests, task
references, the version scheme — live in
[laugga/ops](https://github.com/laugga/ops).

## Commands

`make help` lists every target, and the make guide in
[laugga/ops-templates](https://github.com/laugga/ops-templates/blob/main/docs/make.md)
says what each means. **Run `make check test` before each push**; CI runs it on
every pull request into `dev` and `main`, as one job, `Build and test`, the
check _Require CI_ requires. Each step prints one line, and a step that fails
prints its errors and the path of its log in `build/logs/`.

## Where it came from

Generated from [laugga/ops-templates](https://github.com/laugga/ops-templates)
as the kind `web`; `.copier-answers.yml` is Copier's: edit it only through
Copier. A change every website should get is a pull request to ops-templates and
arrives with `copier update`; one only this repository needs is made here.

## This repository

`laugga-web` is the Practice website, served at [laug.ga](https://laug.ga): a
static Astro site whose one page is a grid of exercises, each an image or a
Vimeo video. Its tasks are `LAU-###`. Node 22.12 or newer; `.nvmrc` names what
CI runs.

- **No JavaScript ships.** `tests/unit/build.test.ts` fails if a page carries
  a `<script>` or `dist/_astro/` a `.js` file.
- **There is no CMS.** An exercise is a folder of Markdown and its image,
  changed by pull request (`docs/architecture.md` → _Content_).
- **A final tag `X.Y.Z` deploys production**, `laugga-45434`, and nothing
  else does (`docs/deployment.md`).

## Layout

| Path | What it is |
|---|---|
| `src/pages/` | One file per route: `/` and `/404.html` |
| `src/layouts/`, `src/components/` | The page shell and its `<head>`; the header, the footer, the Vimeo player |
| `src/content/exercise/`, `src/content.config.ts` | The exercises, one folder each, and their schema |
| `src/data/seo.ts` | What every page's `<head>` says about the site |
| `src/assets/`, `src/styles/` | The logo; `normalize.css`, then `global.css` |
| `public/` | Served as it is: `robots.txt`, the favicon |
| `tests/unit/`, `tests/ui/`, `tests/architecture/` | The tests, by kind. Add a page's route to `ROUTES` in `tests/unit/build.test.ts` with the page |
| `docs/` | How it is put together, deployed and checked |

## More

- [`docs/architecture.md`](docs/architecture.md): the parts, the content and
  its schema, the typefaces
- [`docs/deployment.md`](docs/deployment.md): the three deploys, how they sign
  in, what has to exist on Google's side
- [`docs/practice.md`](docs/practice.md): the checks, the baselines, and which
  files come from the template
