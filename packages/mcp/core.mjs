// Dashral's MCP server without a transport: the tools and the JSON-RPC methods, for the stdio server (index.mjs) and
// the hosted one at https://dashral.com/api/mcp alike, so both answer the same. It reads what dashral.com publishes
// (catalog.json, the Markdown docs, the agent skill, the shadcn registry), so it never goes stale between releases.
//
//   import { createDashralServer } from "@dashral/mcp/core"
//   const server = createDashralServer({ site: "https://dashral.com", licenseKey, proHint })
//   const reply = await server.handle(message) // a JSON-RPC message in, its answer out (null for a notification)

export const protocolVersions = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"]
const kinds = ["component", "pro-component", "motion", "block", "screen", "template"]
const guides = ["skill", "design", "motion", "checklist", "components", "blocks"]

const instructions = `Dashral is a React 19 kit on Tailwind CSS v4 and Radix UI: accessible components, their Motion editions (motion/react), blocks (whole sections of a page), screens (whole app pages) and templates. Search before you write UI: reuse a Dashral component or block instead of hand-rolling one. Read get_guide once for the rules, an item's docs for its props and examples, then install it with the shadcn CLI command the tools give (it brings the components it builds on, npm packages and theme tokens) or fetch its source. Free items are MIT; Pro items need a Dashral Pro license.`

const tools = [
  {
    name: "search",
    title: "Search Dashral",
    description:
      "Search Dashral's components, Motion editions, blocks, screens and templates by what you need (e.g. 'date range picker', 'pricing table', 'kanban'). Returns each match with its kind, edition (free or pro), when to use it and when not, its docs and its install command.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "What you're looking for, in plain words." },
        kind: { type: "string", enum: kinds, description: "Only this kind of item." },
        edition: { type: "string", enum: ["free", "pro"], description: "Only free or only Pro items." },
        limit: { type: "number", description: "How many results, 1 to 30 (default 10)." },
      },
      required: ["query"],
    },
  },
  {
    name: "get_docs",
    title: "Read an item's docs",
    description:
      "The docs of one Dashral item as Markdown: install, usage, examples, props (API), keyboard and accessibility, and the source. Give its slug or name from search, e.g. 'date-range-picker'. For a Motion edition pass kind 'motion'.",
    inputSchema: {
      type: "object",
      properties: {
        name: { type: "string", description: "The item's slug or name." },
        kind: { type: "string", enum: kinds, description: "Which kind, when a slug is both a component and a Motion edition." },
      },
      required: ["name"],
    },
  },
  {
    name: "get_source",
    title: "Get an item's source",
    description:
      "The files of one Dashral item from its shadcn registry entry, with the components and npm packages it depends on, to add it to a project by hand. Pro items need a Dashral Pro license. Prefer the install command from search when the project uses the shadcn CLI.",
    inputSchema: {
      type: "object",
      properties: {
        name: { type: "string", description: "The item's slug or name." },
        kind: { type: "string", enum: kinds, description: "Which kind, when a slug is both a component and a Motion edition." },
      },
      required: ["name"],
    },
  },
  {
    name: "get_guide",
    title: "Read Dashral's rules",
    description:
      "How to build with Dashral, from its agent skill: the workflow and rules (skill), tokens, variants and layout (design), durations and curves (motion), what to check before finishing (checklist), or every component or block by its job (components, blocks). Read 'skill' once before building a page.",
    inputSchema: {
      type: "object",
      properties: { topic: { type: "string", enum: guides, description: "Which guide (default skill)." } },
    },
  },
  {
    name: "list",
    title: "List Dashral items",
    description: "Every Dashral item of a kind, grouped by category, with its slug and edition. Use it to see what exists before choosing.",
    inputSchema: {
      type: "object",
      properties: {
        kind: { type: "string", enum: kinds, description: "Which kind to list (default component)." },
        edition: { type: "string", enum: ["free", "pro"], description: "Only free or only Pro items." },
      },
    },
  },
].map((tool) => ({ ...tool, annotations: { readOnlyHint: true, openWorldHint: true } }))

/** The registry name an item installs under: its slug, a Motion edition as motion-<slug>. */
const registryName = (item) => (item.kind === "motion" ? `motion-${item.slug}` : item.slug)
const isPro = (item) => item.edition === "pro"

/** The command that adds it: the shadcn CLI, or create-dashral for a template (a whole project). */
function installCommand(item) {
  // The catalog gives each template its create-dashral command; an older catalog had none, and only classic-dashboard,
  // inset-dashboard and saas-landing, whose --template is the first word of the slug.
  if (item.kind === "template") return item.install ?? `npx create-dashral@latest my-app ${isPro(item) ? "--pro " : ""}--template ${item.slug.replace(/-.*$/, "")}`
  return `npx shadcn@latest add ${isPro(item) ? "@dashral-pro" : "@dashral"}/${registryName(item)}`
}

const words = (text) => text.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, " ").trim().split(" ").filter(Boolean)

function score(item, query) {
  const terms = words(query)
  if (!terms.length) return 0
  const name = words(`${item.name} ${item.slug}`)
  const rest = words(`${item.description} ${item.category ?? ""} ${(item.use ?? []).join(" ")}`)
  let total = 0
  for (const term of terms) {
    if (name.includes(term)) total += 4
    else if (name.some((word) => word.startsWith(term))) total += 3
    else if (rest.includes(term)) total += 1.5
    else if (rest.some((word) => word.startsWith(term) && term.length > 2)) total += 0.75
    else total -= 0.5
  }
  if (words(item.name).join(" ") === terms.join(" ")) total += 6
  // A plain component ahead of its Motion edition when both match equally.
  if (item.kind === "motion") total -= 0.25
  return total
}

const filter = (list, { kind, edition }) => list.filter((item) => (!kind || item.kind === kind) && (!edition || item.edition === edition))

function summary(item) {
  const lines = [`## ${item.name}  (${item.kind}, ${item.edition}${item.category ? `, ${item.category}` : ""})`, item.description]
  if (item.use?.length) lines.push(`Use for:\n${item.use.map((line) => `- ${line}`).join("\n")}`)
  if (item.avoid?.length) lines.push(`Not for:\n${item.avoid.map((line) => `- ${line}`).join("\n")}`)
  lines.push(`Slug: ${item.slug}`)
  lines.push(`Install: ${installCommand(item)}${isPro(item) && item.kind !== "template" ? " (needs a Dashral Pro license key)" : ""}`)
  lines.push(`Docs: ${item.markdown ?? item.url}`)
  return lines.join("\n")
}

/** Levenshtein distance, for typos in a slug. */
function distance(a, b) {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    let previous = row[0]
    row[0] = i
    for (let j = 1; j <= b.length; j++) {
      const kept = row[j]
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, previous + (a[i - 1] === b[j - 1] ? 0 : 1))
      previous = kept
    }
  }
  return row[b.length]
}

// The catalog per site, kept ten minutes and shared by every server in this process (the hosted one makes a server per
// request).
const catalogs = new Map()

/**
 * One Dashral MCP server. `licenseKey` opens Pro source (sent to the registry as the shadcn CLI sends it); `proHint`
 * says how to give one, in this transport's words; `version` names the server to the client.
 */
export function createDashralServer({ site = "https://dashral.com", licenseKey = "", proHint, version = "0.0.0", fetch: get = fetch } = {}) {
  site = site.replace(/\/+$/, "")
  const userAgent = `dashral-mcp/${version}`
  const hint = proHint ?? `Make a license key in your Dashral account (${site}/account/billing, CLI access) and give it to this MCP server.`

  async function items() {
    const cached = catalogs.get(site)
    if (cached && Date.now() - cached.at < 10 * 60_000) return cached.items
    const res = await get(`${site}/catalog.json`, { headers: { "user-agent": userAgent } })
    if (!res.ok) throw new Error(`Couldn't load ${site}/catalog.json (HTTP ${res.status}).`)
    const list = (await res.json()).items
    catalogs.set(site, { items: list, at: Date.now() })
    return list
  }

  async function resolve(name, kind) {
    const list = await items()
    const wanted = String(name ?? "").trim().toLowerCase()
    if (!wanted) throw new Error("Give the item's slug or name.")
    const bare = wanted.replace(/^@dashral(-pro)?\//, "")
    const slug = bare.replace(/^motion-/, (prefix) => (kind ? prefix : ""))
    const matches = list.filter((item) => item.slug === slug || item.name.toLowerCase() === wanted || registryName(item) === bare)
    const pick = (kind ? matches.filter((item) => item.kind === kind) : matches).sort((a, b) => (a.kind === "motion") - (b.kind === "motion"))[0]
    if (pick) return pick
    // A typo ("buton") still finds its item: the closest slugs by edit distance, then the best search matches.
    const close = list.filter((item) => distance(item.slug, slug) <= Math.max(1, Math.floor(slug.length / 4))).map((item) => ({ item, s: 10 }))
    const near = [...close, ...list.map((item) => ({ item, s: score(item, wanted) })).filter((x) => x.s > 0)]
      .sort((a, b) => b.s - a.s)
      .filter((x, i, all) => all.findIndex((y) => y.item === x.item) === i)
      .slice(0, 5)
    throw new Error(`No Dashral item named "${name}".${near.length ? ` Did you mean: ${near.map((x) => `${x.item.slug} (${x.item.kind})`).join(", ")}?` : " Try the search tool."}`)
  }

  async function search({ query, kind, edition, limit = 10 }) {
    const count = Math.min(30, Math.max(1, Math.round(Number(limit) || 10)))
    const found = filter(await items(), { kind, edition })
      .map((item) => ({ item, s: score(item, String(query ?? "")) }))
      .filter((x) => x.s > 0)
      .sort((a, b) => b.s - a.s)
      .slice(0, count)
    if (!found.length) return `Nothing in Dashral matches "${query}". Try other words, or the list tool.`
    return [`${found.length} result${found.length === 1 ? "" : "s"} for "${query}":`, ...found.map((x) => summary(x.item))].join("\n\n")
  }

  async function getDocs({ name, kind }) {
    const item = await resolve(name, kind)
    if (!item.markdown) return `${summary(item)}\n\nThis item has no Markdown docs yet; its page is ${item.url}.`
    const res = await get(item.markdown, { headers: { "user-agent": userAgent } })
    if (!res.ok) return `${summary(item)}\n\nCouldn't load its docs (HTTP ${res.status}); its page is ${item.url}.`
    return await res.text()
  }

  async function getSource({ name, kind }) {
    const item = await resolve(name, kind)
    if (item.kind === "template") return `${item.name} is a whole app, not a registry item. Start one with:\n\n${installCommand(item)}\n\n${item.url}`
    const pro = isPro(item)
    if (pro && !licenseKey) return `${item.name} is part of Dashral Pro, so its source needs a license. ${hint} Get Pro: ${site}/pricing\n\n${summary(item)}`
    const url = `${site}/r/${pro ? "pro/" : ""}${registryName(item)}.json`
    const res = await get(url, { headers: { "user-agent": userAgent, ...(pro ? { authorization: `Bearer ${licenseKey}` } : {}) } })
    if (res.status === 401 || res.status === 403 || res.status === 429) {
      // The registry says why (a replaced key, a paused one, today's limit reached): pass that on as it is.
      const reason = await res.json().then((body) => body?.message, () => null)
      return `Dashral refused ${item.name}'s source (HTTP ${res.status}). ${reason || `The key may be revoked or mistyped. ${hint}`}`
    }
    if (!res.ok) throw new Error(`Couldn't load ${url} (HTTP ${res.status}).`)
    const entry = await res.json()
    const parts = [`# ${item.name} source`, `Install instead: ${installCommand(item)}`]
    if (entry.dependencies?.length) parts.push(`npm packages: ${entry.dependencies.join(", ")}`)
    if (entry.registryDependencies?.length) parts.push(`Builds on (add these too): ${entry.registryDependencies.join(", ")}`)
    for (const file of entry.files ?? []) parts.push(`## ${file.target || file.path}\n\n\`\`\`tsx\n${file.content ?? ""}\n\`\`\``)
    return parts.join("\n\n")
  }

  async function getGuide({ topic = "skill" }) {
    const name = guides.includes(topic) ? topic : "skill"
    const url = `${site}/skills/dashral/${name === "skill" ? "SKILL" : name}.md`
    const res = await get(url, { headers: { "user-agent": userAgent } })
    if (!res.ok) throw new Error(`Couldn't load ${url} (HTTP ${res.status}).`)
    const text = await res.text()
    return name === "skill" ? `${text}\n\nThe files it names are this tool's other topics: ${guides.slice(1).join(", ")}.` : text
  }

  async function list({ kind = "component", edition }) {
    const found = filter(await items(), { kind, edition })
    if (!found.length) return `No ${edition ? `${edition} ` : ""}${kind} items.`
    const groups = new Map()
    for (const item of found) {
      const key = item.category || "Other"
      if (!groups.has(key)) groups.set(key, [])
      groups.get(key).push(`${item.slug}${item.edition === "pro" ? " (pro)" : ""}`)
    }
    return [`${found.length} ${edition ? `${edition} ` : ""}${kind} items:`, ...[...groups].map(([group, slugs]) => `${group}: ${slugs.join(", ")}`)].join("\n")
  }

  const handlers = { search, get_docs: getDocs, get_source: getSource, get_guide: getGuide, list }
  const reply = (id, body) => ({ jsonrpc: "2.0", id, ...body })

  /** One JSON-RPC message in, its answer out; null for a notification, which has none. */
  async function handle(message) {
    const { id, method, params } = message ?? {}
    if (id === undefined || id === null) return null
    try {
      if (method === "initialize") {
        const asked = params?.protocolVersion
        return reply(id, {
          result: {
            protocolVersion: protocolVersions.includes(asked) ? asked : protocolVersions[0],
            capabilities: { tools: { listChanged: false } },
            serverInfo: { name: "dashral", title: "Dashral", version, websiteUrl: site },
            instructions,
          },
        })
      }
      if (method === "ping") return reply(id, { result: {} })
      if (method === "tools/list") return reply(id, { result: { tools } })
      if (method === "tools/call") {
        const handler = handlers[params?.name]
        if (!handler) return reply(id, { error: { code: -32602, message: `Unknown tool: ${params?.name}` } })
        try {
          return reply(id, { result: { content: [{ type: "text", text: await handler(params.arguments ?? {}) }] } })
        } catch (error) {
          return reply(id, { result: { content: [{ type: "text", text: error instanceof Error ? error.message : String(error) }], isError: true } })
        }
      }
      if (method === "resources/list") return reply(id, { result: { resources: [] } })
      if (method === "prompts/list") return reply(id, { result: { prompts: [] } })
      return reply(id, { error: { code: -32601, message: `Method not found: ${method}` } })
    } catch (error) {
      return reply(id, { error: { code: -32603, message: error instanceof Error ? error.message : String(error) } })
    }
  }

  return { handle }
}
