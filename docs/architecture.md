# Architecture

How the Practice website is put together. Keep it to what a newcomer needs
before changing it: the parts, which may use which, and the patterns used,
each named.

## The parts

A static [Astro](https://astro.build) site: every page is prerendered into
`dist/`, with no server, no adapter, no rendering at request time and no UI
framework. `astro.config.mjs` is Astro's defaults plus `site`,
`https://laug.ga`. It has one page of exercises and a 404 page, both in one
layout.

| Part | Is | May use |
|---|---|---|
| `src/pages/` | one file per route | layouts, components, the content collection |
| `src/layouts/` | the page shell and its `<head>` | components, `src/data/` |
| `src/components/` | the header, the footer, the Vimeo player | nothing above it |
| `src/content/exercise/` | the exercises | — |
| `src/data/seo.ts` | the site's name, title, description and keywords | — |

**No JavaScript ships**, and nothing here needs any. A site that adds an island
adds the framework with it, and says so in its pull request.

## Content

**There is no CMS.** Content is Markdown and TypeScript in this repository,
changed by pull request like everything else.

**An exercise is a folder**, `src/content/exercise/<slug>/`, holding an
`index.md` and the image it names. The folder's name is the exercise's id. The
`index.md` is frontmatter only:

```yaml
---
title: myorun watch regularity
image: myorun-watch-regularity.png
alt: myotest regularity graph changes
video_url: https://player.vimeo.com/video/821430576?h=66d4428382
date: 2023-04-26T20:35:01.398Z
---
```

| Field | |
|---|---|
| `title` | The exercise's name. The video player's `title` |
| `image` | A file name in the exercise's own folder. Required, even with a video |
| `alt` | The image's alt text |
| `description` | Optional. Nothing shows it yet |
| `video_url` | Optional. A Vimeo player URL; when it is set, the home page shows the video in place of the image |
| `date` | Its place on the home page: newest first |

`src/content.config.ts` is the schema. A missing field or a `video_url` that is
not a URL fails `make lint` and `make build`; an `image` that is not in the
folder fails `make build`. Neither gets as far as a page.

**Images go through `astro:assets`**: the home page serves each at 250px wide,
as WebP with a PNG fallback, at 63, 125 and 250 pixels.

## The `<head>`

What every page's `<head>` says about the site — its name, title, description
and keywords, as `og:` and `twitter:` tags too — is `src/data/seo.ts`, written
by `src/layouts/Layout.astro`. The favicon is `public/laugga-icon.png`.

## Typefaces

Montserrat for headings and Merriweather for the body are npm packages
(`@fontsource-variable/montserrat`, `@fontsource/merriweather`) that
`src/layouts/Layout.astro` imports, so they are served from `dist/` with
everything else, and no page asks a font service for anything.

## What the tests hold

`tests/unit/build.test.ts` reads `dist/`:

- every route in its `ROUTES` list is there, `public/` was copied through, no
  page links to a route that was not built, and `firebase.json` publishes the
  directory all of that was built into
- the home page has one item per exercise, newest `date` first: the Vimeo
  player, with its parameters, when the exercise has a `video_url`, and its
  image with its `alt` otherwise
- every page's `<head>` carries what `src/data/seo.ts` says, and the favicon
- no JavaScript ships

`tests/ui/` opens the built site on desktop and phone, and runs axe on every
page.

## Patterns

None yet.
