# @dashral/mcp

Dashral's MCP server. Your coding agent (Claude, Claude Code, Cursor, VS Code, Codex, Copilot CLI, Antigravity, v0,
…) searches Dashral's components, Motion editions, blocks, screens and templates, reads their docs and Dashral's
rules, and installs them with the shadcn CLI, so it builds with Dashral instead of guessing.

It reads what [dashral.com](https://dashral.com) publishes (the catalog, the Markdown docs, the agent skill and the
shadcn registry), so it's always as new as the site. No dependencies; Node 20 or later.

## Connect

The quickest way is the hosted server, with nothing to install:

```
https://dashral.com/api/mcp
```

| Client | Setup |
| --- | --- |
| Claude, Claude Desktop | Settings → Connectors → Add custom connector, and paste the URL |
| Claude Code | `claude mcp add --transport http dashral https://dashral.com/api/mcp` |
| Cursor | `.cursor/mcp.json`: `{ "mcpServers": { "dashral": { "url": "https://dashral.com/api/mcp" } } }` |
| VS Code | `.vscode/mcp.json`: `{ "servers": { "dashral": { "type": "http", "url": "https://dashral.com/api/mcp" } } }` |
| Codex | `~/.codex/config.toml`: `[mcp_servers.dashral]` then `url = "https://dashral.com/api/mcp"` |
| Copilot CLI | `copilot mcp add --transport http dashral https://dashral.com/api/mcp` |
| Antigravity | `~/.gemini/config/mcp_config.json`: `{ "mcpServers": { "dashral": { "serverUrl": "https://dashral.com/api/mcp" } } }` |
| v0 | Prompt form → **+** → **MCPs** → a custom MCP server with the URL, auth **No Auth** |

Or run this package on your machine, for clients that start a server themselves:

```bash
claude mcp add dashral -- npx -y @dashral/mcp
```

```json
{
  "mcpServers": {
    "dashral": { "command": "npx", "args": ["-y", "@dashral/mcp"] }
  }
}
```

Then ask for the job, not the markup: "Add a settings page with a profile form and a danger zone, using Dashral."
Every setup, with copy buttons: [dashral.com/docs/ai](https://dashral.com/docs/ai#mcp).

## Tools

| Tool | What it does |
| --- | --- |
| `search` | Finds items by what you need ("date range picker", "pricing table"), with when to use each and when not, its docs and install command |
| `get_docs` | One item's docs as Markdown: install, usage, examples, props, keyboard and accessibility |
| `get_source` | One item's files from the registry, with what it builds on and its npm packages |
| `get_guide` | Dashral's rules from its agent skill: the workflow, design, motion and the checklist before finishing |
| `list` | Every item of a kind, grouped by category |

Every tool only reads; nothing is written to your project.

## Dashral Pro

Pro items show up in `search` and `list` for everyone. For their source, the easiest way is to sign in: connect
`https://dashral.com/api/mcp/pro` instead, in Claude, Claude Code, Cursor, VS Code or any client that signs in to MCP
servers. It opens Dashral's sign-in, you allow the app, and your Pro opens, with no key to copy. Disconnect it any
time from Security → Connected apps in your account.

```bash
claude mcp add --transport http dashral https://dashral.com/api/mcp/pro
```

Or use your license key: make one in your account under [Billing → CLI access](https://dashral.com/account/billing).
Hosted, send it as a bearer token:

```bash
claude mcp add --transport http dashral https://dashral.com/api/mcp \
  --header "Authorization: Bearer $DASHRAL_LICENSE_KEY"
```

In v0, pick **Bearer Token** as the custom server's auth and paste the key. With this package, set it in the
server's environment:

```bash
claude mcp add dashral --env DASHRAL_LICENSE_KEY=your-key -- npx -y @dashral/mcp
```

The key goes only to dashral.com, the same way the shadcn CLI sends it.

## Options

| Variable | Default | |
| --- | --- | --- |
| `DASHRAL_LICENSE_KEY` | | Your Dashral Pro license key, for Pro source |
| `DASHRAL_URL` | `https://dashral.com` | Where to read from, e.g. a local copy of the site |

## In your own server

The tools without a transport, to serve them your own way (the hosted server does this):

```js
import { createDashralServer } from "@dashral/mcp"

const server = createDashralServer({ licenseKey: process.env.DASHRAL_LICENSE_KEY })
const reply = await server.handle(message) // a JSON-RPC message in, its answer out (null for a notification)
```

## License

MIT
