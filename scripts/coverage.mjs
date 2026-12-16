// From laugga/ops-templates: change it there.
import { existsSync, readFileSync, writeFileSync } from "node:fs"

const FLOOR = ".coverage-floor"

function percent(report) {
  const lines = JSON.parse(readFileSync(report, "utf8")).total.lines
  const value = Number(lines.pct)
  return lines.total === 0 || typeof lines.pct === "string" && !Number.isFinite(value) ? null : value
}

function check(report) {
  const value = percent(report)
  if (value === null) {
    console.log("coverage: no code to measure yet")
    return 0
  }
  const floor = existsSync(FLOOR) ? parseInt(readFileSync(FLOOR, "utf8"), 10) : 0
  if (value < floor) {
    console.log(`error: line coverage ${value.toFixed(1)}% is below its floor, ${floor}% in ${FLOOR}`)
    return 1
  }
  const hint = Math.trunc(value) > floor ? ", raise it: make coverage-floor-update" : ""
  console.log(`coverage: ${value.toFixed(1)}% (floor ${floor}%${hint})`)
  return 0
}

function floorUpdate(report) {
  const value = percent(report)
  if (value === null) {
    console.log("coverage: no code to measure yet")
    return 0
  }
  writeFileSync(FLOOR, `${Math.trunc(value)}\n`)
  console.log(`coverage: floor set to ${Math.trunc(value)}%`)
  return 0
}

const [command, report] = process.argv.slice(2)
const commands = { check, "floor-update": floorUpdate }
if (!commands[command] || !report || process.argv.length !== 4) {
  console.log("usage: coverage check|floor-update <report>")
  process.exit(2)
}
process.exit(commands[command](report))
