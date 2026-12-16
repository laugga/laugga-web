// From laugga/ops-templates: change it there.
import { existsSync, readdirSync, readFileSync } from "node:fs"
import { basename, dirname, join, normalize, relative } from "node:path"
import { spawnSync } from "node:child_process"

const DOC_LIMITS = [["CLAUDE.md", 5], ["AGENTS.md", 80], ["README.md", 80], ["docs/", 200]]
const SKIP_DIRS = new Set([".git", "build", "dist", "node_modules", ".astro", ".build"])
const PATH_LIKE = /^[\w.@-]+(\/[\w.@\-[\]]*)*$/
const EXTENSIONS = [".md", ".ts", ".js", ".mjs", ".cjs", ".json", ".yml", ".yaml", ".swift", ".py", ".sh", ".astro",
  ".plist", ".xcconfig", ".mk", ".html", ".css", ".xctestplan"]

const git = (...args) => spawnSync("git", args, { encoding: "utf8" }).stdout ?? ""
const normpath = (path) => {
  const result = normalize(path)
  return result.length > 1 && result.endsWith("/") ? result.slice(0, -1) : result
}

// For a directory that is not a git repository yet.
function onDisk(root = ".") {
  const files = []
  for (const entry of readdirSync(root, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) files.push(...onDisk(join(root, entry.name)))
    } else {
      files.push(relative(".", join(root, entry.name)))
    }
  }
  return files
}

function tracked() {
  // A file deleted but not staged is still in git's list.
  let files = git("ls-files", "--cached", "--others", "--exclude-standard").split(/\s+/).filter((f) => f && existsSync(f))
  if (!files.length) files = onDisk()
  let dirs = new Set(files.map((f) => (f.includes("/") ? dirname(f) : "")))
  while (!dirs.has("") && dirs.size) dirs = new Set([...dirs, ...[...dirs].map((d) => (d.includes("/") ? dirname(d) : ""))])
  return [new Set(files), new Set([...dirs].filter(Boolean).map((d) => `${d}/`)), new Set(files.map((f) => basename(f)))]
}

const ignored = (path) => spawnSync("git", ["check-ignore", "-q", "--no-index", path], { stdio: "ignore" }).status === 0

function targets(makefiles) {
  const names = new Set()
  for (const makefile of makefiles)
    for (const line of readFileSync(makefile, "utf8").split("\n")) {
      const match = line.match(/^([a-z][a-z-]*):/)
      if (match) names.add(match[1])
    }
  return names
}

function docs(makefiles) {
  const [files, dirs, basenames] = tracked()
  const makeTargets = targets(makefiles)
  const tops = new Set([...files].map((f) => f.split("/")[0]))
  const problems = []
  const markdown = [...files].filter((f) => f.endsWith(".md") && !f.startsWith("tests/") && !f.startsWith("Tests/")).sort()
  for (const doc of markdown) {
    const text = readFileSync(doc, "utf8")
    const lines = text.split("\n").length - 1
    const limit = DOC_LIMITS.find(([prefix]) => doc === prefix || (prefix.endsWith("/") && doc.startsWith(prefix)))?.[1]
    if (limit && lines > limit) problems.push(`${doc}: ${lines} lines, over its ${limit}`)
    const here = doc.includes("/") ? dirname(doc) : ""
    for (const [, link] of text.matchAll(/\]\(([^)\s]+)\)/g)) {
      if (/^(https?:|mailto:|#)/.test(link)) continue
      const path = normpath(join(here, link.split("#")[0]))
      if (!files.has(path) && !dirs.has(`${path}/`) && !existsSync(path))
        problems.push(`${doc}: links to ${link}, which does not exist`)
    }
    for (const [, span] of text.matchAll(/`([^`\n]+)`/g)) {
      for (const [, target] of span.matchAll(/^make ([a-z][a-z-]*)/g))
        if (!makeTargets.has(target)) problems.push(`${doc}: names \`make ${target}\`, which the Makefile does not have`)
      const token = span.replace(/:\d+$/, "")
      if (!PATH_LIKE.test(token) || !(token.includes("/") || EXTENSIONS.some((e) => token.endsWith(e)))) continue
      const first = token.split("/")[0]
      const bare = token.replace(/\/+$/, "")
      if (bare.includes("/") && !tops.has(first) && !existsSync(join(here, first))) continue // not a path here, such as `application/json`
      let found
      if (!bare.includes("/")) {
        found = [...basenames].some((name) => name.endsWith(token)) || dirs.has(token) || existsSync(token)
      } else {
        const joined = normpath(join(here, token)) + (token.endsWith("/") ? "/" : "")
        found = [token, joined].some((p) => files.has(p) || dirs.has(p) || existsSync(p))
      }
      if (!found && !ignored(token)) problems.push(`${doc}: names \`${span}\`, which does not exist`)
    }
  }
  for (const problem of problems) console.log(`error: ${problem}`)
  console.log(`docs: ${problems.length ? `${problems.length} problems` : "ok"}`)
  return problems.length ? 1 : 0
}

const [command, ...makefiles] = process.argv.slice(2)
if (command !== "check" || !makefiles.length) {
  console.log("usage: docs check <makefile>...")
  process.exit(2)
}
process.exit(docs(makefiles))
