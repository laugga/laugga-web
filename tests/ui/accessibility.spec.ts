// From laugga/ops-templates: change it there.
import AxeBuilder from "@axe-core/playwright"
import { expect, test } from "@playwright/test"
import { readdirSync } from "node:fs"
import { join, relative } from "node:path"

const DIST = join(import.meta.dirname, "../../dist")

function pages(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) return pages(path)
    return entry.name.endsWith(".html") ? ["/" + relative(DIST, path).replace(/index\.html$/, "")] : []
  })
}

for (const page of pages(DIST)) {
  test(`${page} has no accessibility violations`, async ({ page: browser }) => {
    await browser.goto(page)
    const results = await new AxeBuilder({ page: browser }).withTags(["wcag2a", "wcag2aa"]).analyze()
    expect(results.violations.map((v) => `${v.id}: ${v.nodes.length} × ${v.help}`)).toEqual([])
  })
}
