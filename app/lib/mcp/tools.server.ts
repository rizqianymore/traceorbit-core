export type McpToolDefinition = {
  name: string
  description: string
  endpoint: string
  method: "GET" | "POST"
  authRequired: boolean
}

export const TRACEORBIT_MCP_TOOLS: readonly McpToolDefinition[] = [
  {
    name: "get_live_snapshot",
    description: "Ambil snapshot sinyal live (gempa, cuaca, pesawat, berita).",
    endpoint: "/api/live",
    method: "GET",
    authRequired: true,
  },
  {
    name: "get_economy_snapshot",
    description: "Ambil snapshot pasar, valas, komoditas, dan indikator makro.",
    endpoint: "/api/ekonomi",
    method: "GET",
    authRequired: true,
  },
  {
    name: "search_economy_news",
    description: "Cari berita ekonomi berdasarkan kata kunci.",
    endpoint: "/api/berita-ekonomi",
    method: "GET",
    authRequired: true,
  },
  {
    name: "get_audit_logs",
    description: "Baca jejak audit keputusan manusia dan aktivitas agent.",
    endpoint: "/api/audit",
    method: "GET",
    authRequired: true,
  },
] as const

export function getMcpTool(name: string): McpToolDefinition | undefined {
  return TRACEORBIT_MCP_TOOLS.find((tool) => tool.name === name)
}
