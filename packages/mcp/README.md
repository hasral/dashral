# @dashral/mcp

Dashral's MCP server. Your coding agent (Claude Code, Cursor, VS Code, Claude Desktop, …) searches Dashral's
components, Motion editions, blocks, screens and templates, reads their docs and gets the install command or the
source, so it builds with Dashral instead of guessing.

It reads what [dashral.com](https://dashral.com) publishes (the catalog, the Markdown docs and the shadcn registry), so
it's always as new as the site. No dependencies; Node 20 or later.

## Tools

| Tool | What it does |
| --- | --- |
| `search` | Finds items by what you need ("date range picker", "pricing table"), with when to use each, its docs and install command |
| `get_docs` | One item's docs as Markdown: install, usage, examples, props, keyboard and accessibility |
| `get_source` | One item's files from the registry, with what it builds on and its npm packages |
| `list` | Every item of a kind, grouped by category |

Every tool only reads; nothing is written to your project. The agent installs with the shadcn CLI command it's given.

## Set it up

**Claude Code**

```bash
claude mcp add dashral -- npx -y @dashral/mcp
```

**Cursor** (`.cursor/mcp.json`), **Claude Desktop** (`claude_desktop_config.json`) and most other clients:

```json
{
  "mcpServers": {
    "dashral": { "command": "npx", "args": ["-y", "@dashral/mcp"] }
  }
}
```

**VS Code** (`.vscode/mcp.json`):

```json
{
  "servers": {
    "dashral": { "type": "stdio", "command": "npx", "args": ["-y", "@dashral/mcp"] }
  }
}
```

Then ask for the job, not the markup: "Add a settings page with a profile form and a danger zone, using Dashral."

## Dashral Pro

Pro items show up in `search` and `list` for everyone. Their source needs your license key: make one in your account
under [Billing → CLI access](https://dashral.com/account/billing) and give it to the server as `DASHRAL_LICENSE_KEY`:

```bash
claude mcp add dashral --env DASHRAL_LICENSE_KEY=your-key -- npx -y @dashral/mcp
```

```json
{
  "mcpServers": {
    "dashral": { "command": "npx", "args": ["-y", "@dashral/mcp"], "env": { "DASHRAL_LICENSE_KEY": "your-key" } }
  }
}
```

The key stays on your machine and goes only to dashral.com, the same way the shadcn CLI sends it.

## Options

| Variable | Default | |
| --- | --- | --- |
| `DASHRAL_LICENSE_KEY` | | Your Dashral Pro license key, for Pro source |
| `DASHRAL_URL` | `https://dashral.com` | Where to read from, e.g. a local copy of the site |

## License

MIT
