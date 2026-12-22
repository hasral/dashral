/** A JSON-RPC 2.0 message as MCP sends it. */
export type JsonRpcMessage = { jsonrpc?: "2.0"; id?: string | number | null; method?: string; params?: Record<string, unknown> }
export type JsonRpcReply = { jsonrpc: "2.0"; id: string | number; result?: unknown; error?: { code: number; message: string } }

export type DashralServerOptions = {
  /** Where to read from. Default https://dashral.com */
  site?: string
  /** A Dashral Pro license key, for Pro source. */
  licenseKey?: string
  /** How to give a license key, in this transport's words, for when one is missing or refused. */
  proHint?: string
  /** The server's version, as the client sees it. */
  version?: string
  /** The fetch to use. Default the global one. */
  fetch?: typeof fetch
}

/** The MCP protocol versions this server speaks, newest first. */
export declare const protocolVersions: string[]

/** Dashral's MCP server without a transport: hand it each message and send back what it returns. */
export declare function createDashralServer(options?: DashralServerOptions): {
  /** One message in, its answer out; null for a notification. */
  handle(message: JsonRpcMessage): Promise<JsonRpcReply | null>
}
