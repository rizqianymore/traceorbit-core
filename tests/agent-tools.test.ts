import { describe, expect, it } from "vitest"

import {
  AGENT_TOOL_DEFINITIONS,
  executeAgentTool,
} from "~/lib/agent-tools.server"

const REQUIRED_TOOLS = [
  "get_live_signals",
  "get_economy_snapshot",
  "search_live_news",
  "get_city_weather",
  "plan_red_zone",
]

describe("AGENT_TOOL_DEFINITIONS", () => {
  it("memakai format OpenAI function calling yang lengkap", () => {
    expect(AGENT_TOOL_DEFINITIONS.length).toBeGreaterThanOrEqual(
      REQUIRED_TOOLS.length
    )

    for (const definition of AGENT_TOOL_DEFINITIONS) {
      expect(definition.type).toBe("function")
      expect(definition.function.name).toMatch(/^[a-z][a-z0-9_]+$/)
      expect(definition.function.description.length).toBeGreaterThan(20)
      expect(definition.function.parameters).toMatchObject({
        type: "object",
      })
      expect(definition.function.parameters.required).toBeInstanceOf(Array)
    }
  })

  it("mendaftarkan seluruh tool yang diwajibkan", () => {
    const names = AGENT_TOOL_DEFINITIONS.map(
      (definition) => definition.function.name
    )
    expect(names).toEqual(expect.arrayContaining(REQUIRED_TOOLS))
  })

  it("tidak mendaftarkan nama tool ganda", () => {
    const names = AGENT_TOOL_DEFINITIONS.map(
      (definition) => definition.function.name
    )
    expect(new Set(names).size).toBe(names.length)
  })
})

describe("executeAgentTool", () => {
  it("mengembalikan trace error untuk tool tidak dikenal tanpa melempar", async () => {
    const execution = await executeAgentTool("tool_tidak_ada", "{}")

    expect(execution.trace).toMatchObject({
      tool: "tool_tidak_ada",
      status: "error",
    })
    expect(execution.trace.summary).toContain("tidak dikenal")
    expect(execution.trace.args).toEqual({})
    expect(typeof execution.trace.durationMs).toBe("number")
    expect(execution.trace.durationMs).toBeGreaterThanOrEqual(0)
    expect(execution.result).toMatchObject({ error: expect.any(String) })
  })

  it("menolak argumen yang tidak lolos skema", async () => {
    const execution = await executeAgentTool("search_live_news", {
      query: "",
    })

    expect(execution.trace.status).toBe("error")
    expect(execution.trace.tool).toBe("search_live_news")
    expect(execution.trace.summary).toContain("Argumen tidak valid")
    expect(execution.trace.args).toEqual({ query: "" })
    expect(execution.result).toMatchObject({ error: expect.any(String) })
  })

  it("menolak tipe argumen yang salah sebelum memanggil jaringan", async () => {
    const execution = await executeAgentTool("get_live_signals", {
      limit: "banyak",
    })

    expect(execution.trace.status).toBe("error")
    expect(execution.trace.summary).toContain("limit")
  })

  it("menolak string argumen yang bukan JSON valid", async () => {
    const execution = await executeAgentTool("get_city_weather", "{bukan json")

    expect(execution.trace.status).toBe("error")
    expect(execution.trace.summary).toContain("JSON")
    expect(execution.trace.args).toEqual({})
  })

  it("menjaga bentuk trace tetap stabil", async () => {
    const execution = await executeAgentTool("search_live_news", {})

    expect(Object.keys(execution.trace).sort()).toEqual(
      ["args", "durationMs", "status", "summary", "tool"].sort()
    )
    expect(execution.trace.status).toMatch(/^(ok|error)$/)
    expect(typeof execution.trace.summary).toBe("string")
  })
})
