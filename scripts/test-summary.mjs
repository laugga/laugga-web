// From laugga/ops-templates: change it there.
import { readFileSync } from "node:fs"

const firstLine = (text) => text?.split("\n")[0]

function playwright(suites) {
  const tests = []
  const walk = (suite) => {
    for (const spec of suite.specs ?? [])
      for (const test of spec.tests) {
        const error = firstLine(test.results.at(-1)?.error?.message) ?? test.status
        tests.push({ passed: test.status === "expected", name: `[${test.projectName}] ${spec.title}: ${error}` })
      }
    for (const child of suite.suites ?? []) walk(child)
  }
  suites.forEach(walk)
  return tests
}

function vitest(testResults) {
  return testResults
    .flatMap((suite) => suite.assertionResults)
    .filter((test) => test.status !== "skipped" && test.status !== "pending")
    .map((test) => ({
      passed: test.status === "passed",
      name: `${test.fullName}: ${firstLine(test.failureMessages[0])}`,
    }))
}

const args = process.argv.slice(2)
if (args.length !== 2) {
  console.log("usage: test-summary <name> <results-file>")
  process.exit(2)
}
const [name, file] = args
let tests
try {
  const results = JSON.parse(readFileSync(file, "utf8"))
  tests = results.stats ? playwright(results.suites) : vitest(results.testResults)
} catch {
  console.log(`test-summary: cannot read ${file}`)
  process.exit(1)
}
const failures = tests.filter((test) => !test.passed)

console.log(tests.length ? `${name}: ${tests.length - failures.length} passed, ${failures.length} failed` : `${name}: no tests ran`)
for (const failure of failures) console.log(`  ✘ ${failure.name}`)
