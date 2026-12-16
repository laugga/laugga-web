// From laugga/ops-templates: change it there.
import { defineConfig, devices } from "@playwright/test"

// `astro preview` detaches from the process that starts it, so node serves dist/ itself.
const serveDist = `
const { createServer } = require("node:http")
const { readFile, stat } = require("node:fs/promises")
const { extname, join } = require("node:path")
const types = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".mjs": "text/javascript",
  ".json": "application/json", ".svg": "image/svg+xml", ".txt": "text/plain", ".xml": "application/xml" }
createServer(async (req, res) => {
  let file = join("dist", decodeURIComponent(req.url.split("?")[0]))
  if ((await stat(file).catch(() => null))?.isDirectory()) file = join(file, "index.html")
  const body = await readFile(file).catch(() => null)
  res.writeHead(body ? 200 : 404, { "content-type": types[extname(file)] ?? "application/octet-stream" })
  res.end(body)
}).listen(4322, "127.0.0.1")
`

export default defineConfig({
  testDir: ".",
  outputDir: "../../build/playwright",
  reporter: [["list"]],
  use: { baseURL: "http://127.0.0.1:4322" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "phone", use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    command: `node - <<'SERVE'\n${serveDist}SERVE`,
    cwd: "../..",
    url: "http://127.0.0.1:4322",
    reuseExistingServer: false,
  },
})
