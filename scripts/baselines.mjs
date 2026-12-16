// From laugga/ops-templates: change it there.
import { existsSync, readFileSync } from "node:fs"
import { execFileSync } from "node:child_process"

function git(...args) {
  try {
    return execFileSync("git", args, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] })
  } catch {
    return ""
  }
}

function count(value) {
  if (Array.isArray(value)) return value.length
  if (value && typeof value === "object") {
    if (value.fingerprints && typeof value.fingerprints === "object" && !Array.isArray(value.fingerprints))
      return Object.keys(value.fingerprints).length
    if (Number.isInteger(value.count)) return value.count
    return Object.values(value).reduce((sum, v) => sum + count(v), 0)
  }
  return 1
}

function baselines(args) {
  const split = args.indexOf("--")
  const files = split >= 0 ? args.slice(0, split) : args
  const configs = split >= 0 ? args.slice(split + 1) : []
  const branch = process.env.GITHUB_BASE_REF || "dev"
  const base = git("merge-base", "HEAD", `origin/${branch}`).trim()
  if (!base) {
    console.log(`baselines: no origin/${branch} to compare with`)
    return 0
  }
  const changed = new Set(git("diff", "--name-only", base).split(/\s+/).filter(Boolean))
  const grew = []
  for (const file of files) {
    const before = git("show", `${base}:${file}`)
    const was = before.trim() ? count(JSON.parse(before)) : 0
    const now = existsSync(file) ? count(JSON.parse(readFileSync(file, "utf8"))) : 0
    if (now > was) grew.push(`${file}: ${was} → ${now}`)
  }
  if (grew.length && !configs.some((config) => changed.has(config))) {
    for (const line of grew) console.log(`error: ${line}, with no change to ${configs.join(", ")}`)
    console.log("baselines: a baseline grows only in the change that adds the rule")
    return 1
  }
  console.log("baselines: ok")
  return 0
}

const [command, ...rest] = process.argv.slice(2)
if (command !== "check") {
  console.log("usage: baselines check <baselines>... -- <configs>...")
  process.exit(2)
}
process.exit(baselines(rest))
