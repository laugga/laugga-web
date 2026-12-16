# Architecture

How Laugga's website is put together. Keep it to what a newcomer
needs before changing it: the parts, which may use which, and the patterns
used, each named.

## The parts

A static [Astro](https://astro.build) site: every page is prerendered into
`dist/`, with no server and no UI framework.

| Part | Is | May use |
|---|---|---|
| `src/pages/` | one file per route | layouts, components |
| `src/layouts/` | the pages' shell | components |
| `src/components/` | what pages share | nothing above it |

## Patterns

None yet.
