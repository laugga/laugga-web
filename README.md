# laugga-web

The Practice website, [laug.ga](https://laug.ga): a grid of exercises — design
and interaction studies, each an image or a short video.

## What it does

- Shows every exercise on one page, newest first: its image, or its Vimeo video
  when it has one
- Ships no JavaScript: a static [Astro](https://astro.build) site, every page
  prerendered
- Keeps its content in this repository, as Markdown, with no CMS (_Adding an
  exercise_, below)

### Adding an exercise

Make a folder in `src/content/exercise/`, put the image in it, and write an
`index.md` beside it with `title`, `image`, `alt` and `date` — and
`video_url`, a Vimeo player URL, to show a video in place of the image.
`docs/architecture.md` → _Content_ has every field. Open a pull request: `make
build` fails on a field that is missing or wrong. A merge into `dev` is
published to `laugga-development`, and a final tag `X.Y.Z` to laug.ga.

## Getting started

Run `make` to see every command, and `make run` to start the dev server at
http://localhost:4321.

## Learn more

- [`AGENTS.md`](AGENTS.md): how to work in this repository, for people and agents
- [`docs/`](docs): how it is built and released
