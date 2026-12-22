#!/usr/bin/env node
// Dashral's MCP server over stdio, for clients that start it themselves: `npx -y @dashral/mcp`. One JSON-RPC message
// per line on stdin and stdout; logs go to stderr only. The tools live in core.mjs, shared with the hosted server at
// https://dashral.com/api/mcp. Pro source comes with a license key in DASHRAL_LICENSE_KEY, as in the shadcn CLI.
// No dependencies: Node 20 or later.

import { createInterface } from "node:readline"
import { readFileSync } from "node:fs"

import { createDashralServer } from "./core.mjs"

const { version } = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8"))

if (process.argv.includes("--version")) {
  console.log(version)
  process.exit(0)
}

const site = (process.env.DASHRAL_URL || "https://dashral.com").replace(/\/+$/, "")
const server = createDashralServer({
  site,
  version,
  licenseKey: process.env.DASHRAL_LICENSE_KEY?.trim() || "",
  proHint: `Make a license key in your Dashral account (${site}/account/billing, CLI access) and set DASHRAL_LICENSE_KEY in this MCP server's environment.`,
})

const send = (message) => message && process.stdout.write(`${JSON.stringify(message)}\n`)

const input = createInterface({ input: process.stdin })
input.on("line", (line) => {
  if (!line.trim()) return
  let message
  try {
    message = JSON.parse(line)
  } catch {
    return send({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } })
  }
  for (const one of Array.isArray(message) ? message : [message]) server.handle(one).then(send)
})
input.on("close", () => process.exit(0))
process.stderr.write(`Dashral MCP server ${version} reading ${site}\n`)
