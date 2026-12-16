// From laugga/ops-templates: change it there.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs"
import { join, relative } from "node:path"

function pageWeight(dist, limit) {
  const pages = []
  for (const entry of readdirSync(dist, { recursive: true })) {
    if (!entry.endsWith(".html")) continue
    const page = join(dist, entry)
    const html = readFileSync(page, "utf8")
    let size = statSync(page).size
    for (const ref of new Set([...html.matchAll(/(?:src|href)="(\/[^"#?]+\.(?:js|css))"/g)].map((m) => m[1]))) {
      const asset = join(dist, ref.slice(1))
      size += existsSync(asset) ? statSync(asset).size : 0
    }
    pages.push([Math.floor(size / 1024), relative(dist, page)])
  }
  const over = pages.filter(([kb]) => kb > limit).sort((a, b) => b[0] - a[0] || (a[1] < b[1] ? 1 : a[1] > b[1] ? -1 : 0))
  for (const [kb, page] of over)
    console.log(`error: ${page} weighs ${kb} KB of HTML, scripts and styles, over ${limit} KB`)
  const heaviest = pages.reduce((a, b) => (b[0] > a[0] || (b[0] === a[0] && b[1] > a[1]) ? b : a), [0, "no page"])
  console.log(`page-weight: ${over.length ? "FAILED" : "ok"}, heaviest ${heaviest[1]} at ${heaviest[0]} KB`)
  return over.length ? 1 : 0
}

const [command, dist, kb] = process.argv.slice(2)
if (command !== "check" || !dist || !/^\d+$/.test(kb ?? "") || process.argv.length !== 5) {
  console.log("usage: page-weight check <dist> <kb>")
  process.exit(2)
}
process.exit(pageWeight(dist, Number(kb)))
