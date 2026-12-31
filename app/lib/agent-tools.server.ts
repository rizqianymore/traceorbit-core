import { z } from "zod"

import { getEconomySnapshot } from "~/lib/economy-data.server"
import { fetchJson, TtlCache } from "~/lib/http-client.server"
import { getLiveSnapshot } from "~/lib/live-data.server"
import { formatWib, type LiveSignal } from "~/lib/live-types"
import { filterSnapshotNews, searchNews } from "~/lib/news-search.server"
import { buildRedZonePlan, planRedZone } from "~/lib/red-zone.server"

/**
 * Bukti eksekusi tool calling yang dikembalikan ke UI dan dicatat di audit.
 * `args` sengaja disimpan apa adanya setelah validasi agar analis bisa melihat
 * parameter yang benar-benar dipakai agent.
 */
export type AgentToolTrace = {
  tool: string
  args: Record<string, unknown>
  status: "ok" | "error"
  summary: string
  durationMs: number
}

export type AgentToolExecution = {
  trace: AgentToolTrace
  /** Payload JSON yang dikirim balik ke model sebagai isi pesan `tool`. */
  result: unknown
}

const TOOL_TIMEOUT_MS = 25_000

const LIVE_CATEGORIES = [
  "gempa",
  "cuaca",
  "siber",
  "berita",
  "pasar",
  "penerbangan",
  "semua",
] as const

export const AGENT_TOOL_DEFINITIONS = [
  {
    type: "function",
    function: {
      name: "get_live_signals",
      description:
        "Ambil sinyal live terbaru (gempa BMKG, cuaca Open-Meteo, kerentanan CISA KEV, berita RSS/GDACS, kurs pasar, posisi pesawat) dari snapshot server. Gunakan sebelum menyebut kejadian atau angka apa pun.",
      parameters: {
        type: "object",
        properties: {
          category: {
            type: "string",
            enum: [...LIVE_CATEGORIES],
            description: "Filter kategori sinyal. Default: semua.",
          },
          limit: {
            type: "integer",
            minimum: 1,
            maximum: 12,
            description: "Jumlah sinyal maksimum yang dikembalikan (1-12).",
          },
        },
        required: [],
        additionalProperties: false,
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_economy_snapshot",
      description:
        "Ambil snapshot ekonomi real-time: kuotasi pasar (IHSG, saham IDX, valas, obligasi, komoditas), kurs FX, indikator makro Indonesia, pembanding ASEAN, kripto, dan berita ekonomi.",
      parameters: {
        type: "object",
        properties: {},
        required: [],
        additionalProperties: false,
      },
    },
  },
  {
    type: "function",
    function: {
      name: "search_live_news",
      description:
        "Cari berita terkini on-demand (Google News RSS + Bing News RSS) untuk kata kunci tertentu, lalu gabungkan dengan berita yang sudah ada di snapshot live.",
      parameters: {
        type: "object",
        properties: {
          query: {
            type: "string",
            minLength: 2,
            maxLength: 120,
            description:
              "Kata kunci berita, mis. 'banjir Jakarta' atau 'BI rate'.",
          },
        },
        required: ["query"],
        additionalProperties: false,
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_city_weather",
      description:
        "Ambil prakiraan cuaca real-time Open-Meteo untuk satu kota (geocoding + kondisi saat ini + 3 hari ke depan).",
      parameters: {
        type: "object",
        properties: {
          city: {
            type: "string",
            minLength: 2,
            maxLength: 40,
            description: "Nama kota, mis. 'Jakarta' atau 'Bandung'.",
          },
        },
        required: ["city"],
        additionalProperties: false,
      },
    },
  },
  {
    type: "function",
    function: {
      name: "plan_red_zone",
      description:
        "Susun estimasi visual zona merah (tiga lapis radius risiko) di sekitar lokasi dan ancaman yang disebut pengguna. Hasilnya berupa rencana radius, bukan batas resmi.",
      parameters: {
        type: "object",
        properties: {
          query: {
            type: "string",
            minLength: 3,
            maxLength: 200,
            description:
              "Permintaan zona merah, mis. 'zona merah banjir Jakarta'.",
          },
        },
        required: ["query"],
        additionalProperties: false,
      },
    },
  },
] as const

const liveSignalsSchema = z.object({
  category: z.enum(LIVE_CATEGORIES).optional(),
  limit: z.number().int().min(1).max(12).optional(),
})

const economySchema = z.object({})

const newsSchema = z.object({
  query: z.string().trim().min(2).max(120),
})

const weatherSchema = z.object({
  city: z.string().trim().min(2).max(40),
})

const redZoneSchema = z.object({
  query: z.string().trim().min(3).max(200),
})

function signalAge(occurredAt: string | null, referenceAt: string) {
  if (!occurredAt) {
    return { umurJam: null as number | null, umurHari: null as number | null }
  }
  const diffMs =
    new Date(referenceAt).getTime() - new Date(occurredAt).getTime()
  if (!Number.isFinite(diffMs)) {
    return { umurJam: null as number | null, umurHari: null as number | null }
  }
  const hours = Math.max(0, diffMs / 3_600_000)
  return {
    umurJam: Number(hours.toFixed(1)),
    umurHari: Number((hours / 24).toFixed(1)),
  }
}

function compactSignal(signal: LiveSignal, referenceAt: string) {
  return {
    id: signal.id,
    kategori: signal.category,
    judul: signal.title,
    metrik: signal.metric,
    sumber: signal.source,
    waktu: formatWib(signal.occurredAt),
    tingkat: signal.severity,
    ...signalAge(signal.occurredAt, referenceAt),
    detail: signal.detail.slice(0, 240),
    tautan: signal.url,
    koordinat:
      signal.longitude !== null && signal.latitude !== null
        ? [signal.longitude, signal.latitude]
        : null,
  }
}

async function runLiveSignals(rawArgs: unknown) {
  const args = liveSignalsSchema.parse(rawArgs)
  const category = args.category ?? "semua"
  const limit = args.limit ?? 8
  const snapshot = await getLiveSnapshot({ includeNews: true })
  const pool =
    category === "semua"
      ? snapshot.signals
      : snapshot.signals.filter((signal) => signal.category === category)
  return {
    snapshotDibuat: formatWib(snapshot.generatedAt, { second: "2-digit" }),
    filterKategori: category,
    ringkasan: snapshot.summary,
    jumlah: Math.min(pool.length, limit),
    item: pool
      .slice(0, limit)
      .map((signal) => compactSignal(signal, snapshot.generatedAt)),
  }
}

async function runEconomySnapshot(rawArgs: unknown) {
  economySchema.parse(rawArgs)
  const economy = await getEconomySnapshot()
  return {
    dibuat: formatWib(economy.generatedAt, { second: "2-digit" }),
    ringkasan: economy.summary,
    kuotasi: economy.quotes.slice(0, 30).map((quote) => ({
      simbol: quote.symbol,
      nama: quote.name,
      grup: quote.group,
      nilai: quote.value,
      perubahanPersen:
        quote.changePercent !== null
          ? Number(quote.changePercent.toFixed(2))
          : null,
      mataUang: quote.currency,
      sumber: quote.source,
      delayDetik: quote.delaySeconds,
    })),
    fx: {
      tanggal: economy.fxDate,
      kurs: economy.fx.map((rate) => ({
        kode: rate.code,
        nama: rate.name,
        idrPerUnit: rate.idrPerUnit,
      })),
    },
    makroIndonesia: economy.macro,
    pembandingAsean: economy.peers,
    kripto: economy.crypto
      ? {
          kapitalisasiPasarUsd: economy.crypto.marketCapUsd,
          volume24hUsd: economy.crypto.volume24hUsd,
          dominasiBtc: economy.crypto.btcDominance,
          fearGreed: economy.crypto.fearGreed,
          aset: economy.crypto.assets.slice(0, 6).map((asset) => ({
            simbol: asset.symbol,
            nama: asset.name,
            usd: asset.usd,
            idr: asset.idr,
            perubahan24j: asset.change24h,
          })),
        }
      : null,
    beritaEkonomi: economy.news.slice(0, 10).map((item) => ({
      judul: item.title,
      sumber: item.source,
      topik: item.topicLabel,
      waktu: formatWib(item.publishedAt, { second: "2-digit" }),
      ringkasan: item.summary.slice(0, 200),
      tautan: item.url,
    })),
  }
}

async function runSearchNews(rawArgs: unknown) {
  const args = newsSchema.parse(rawArgs)
  const [search, snapshot] = await Promise.all([
    searchNews(args.query),
    getLiveSnapshot({ includeNews: true }),
  ])
  const localHits = filterSnapshotNews(snapshot.signals, args.query)
  const seen = new Set<string>()
  const items: Array<ReturnType<typeof compactSignal>> = []
  for (const signal of [...search.items, ...localHits]) {
    const key = signal.id || signal.title.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    items.push(compactSignal(signal, snapshot.generatedAt))
    if (items.length >= 10) break
  }
  return {
    kataKunci: args.query,
    dicariPada: formatWib(search.searchedAt, { second: "2-digit" }),
    penyedia: search.providers.map((provider) => ({
      nama: provider.name,
      aktif: provider.ok,
      item: provider.itemCount,
      error: provider.error,
    })),
    jumlah: items.length,
    item: items,
  }
}

type DynamicCityWeather = {
  name: string
  region: string
  latitude: number
  longitude: number
  source: string
  current: Record<string, unknown> | null
  daily: Record<string, unknown> | null
}

const cityWeatherCache = new TtlCache<DynamicCityWeather | null>(10 * 60_000)

async function loadCityWeather(
  city: string
): Promise<DynamicCityWeather | null> {
  return cityWeatherCache.get(city.toLowerCase(), async () => {
    try {
      const geoData = await fetchJson<{
        results?: Array<{
          name: string
          admin1?: string
          country?: string
          latitude: number
          longitude: number
        }>
      }>(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=id`,
        { timeoutMs: 8_000, attempts: 2 }
      )
      const place = geoData.results?.[0]
      if (!place) return null

      const weatherData = await fetchJson<{
        current?: Record<string, unknown>
        daily?: Record<string, unknown>
      }>(
        `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}` +
          "&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m,wind_direction_10m" +
          "&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max" +
          "&forecast_days=3&timezone=Asia%2FJakarta",
        { timeoutMs: 8_000, attempts: 2 }
      ).catch(() => null)

      return {
        name: place.name,
        region: place.admin1 ?? place.country ?? "",
        latitude: place.latitude,
        longitude: place.longitude,
        source: "Open-Meteo Live Geocoding + Forecast",
        current: weatherData?.current ?? null,
        daily: weatherData?.daily ?? null,
      }
    } catch {
      return null
    }
  })
}

async function runCityWeather(rawArgs: unknown) {
  const args = weatherSchema.parse(rawArgs)
  const weather = await loadCityWeather(args.city)
  if (!weather) {
    throw new Error(
      `Kota "${args.city}" tidak ditemukan pada geocoding Open-Meteo`
    )
  }
  return weather
}

async function runRedZone(rawArgs: unknown) {
  const args = redZoneSchema.parse(rawArgs)
  const request = planRedZone(args.query)
  const snapshot = await getLiveSnapshot({ includeNews: true })
  const plan = buildRedZonePlan(request, snapshot.signals)
  if (!plan) {
    return {
      aktif: false,
      permintaan: args.query,
      pesan:
        "Permintaan belum dikenali sebagai zona merah. Sebutkan lokasi dan ancaman, mis. 'zona merah banjir Jakarta'.",
    }
  }
  return {
    aktif: true,
    judul: plan.title,
    wilayah: plan.area,
    ancaman: plan.hazard,
    dasar: plan.basis,
    pusat: plan.center,
    radiusMaksKm: plan.maxRadiusKm,
    dibuat: formatWib(plan.createdAt, { second: "2-digit" }),
    lapisan: plan.zones.map((zone) => ({
      label: zone.label,
      radiusKm: zone.radiusKm,
      tingkat: zone.severity,
      warna: zone.color,
    })),
  }
}

type ToolRegistryEntry = {
  schema: z.ZodType
  run: (args: unknown) => Promise<unknown>
  describe: (result: unknown) => string
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

const TOOL_REGISTRY: Record<string, ToolRegistryEntry> = {
  get_live_signals: {
    schema: liveSignalsSchema,
    run: runLiveSignals,
    describe: (result) => {
      if (!isRecord(result)) return "Sinyal live diambil"
      const count = typeof result.jumlah === "number" ? result.jumlah : 0
      const category =
        typeof result.filterKategori === "string"
          ? result.filterKategori
          : "semua"
      return `${count} sinyal live (${category})`
    },
  },
  get_economy_snapshot: {
    schema: economySchema,
    run: runEconomySnapshot,
    describe: (result) => {
      if (!isRecord(result)) return "Snapshot ekonomi diambil"
      const summary = isRecord(result.ringkasan) ? result.ringkasan : {}
      const quotes = typeof summary.quotes === "number" ? summary.quotes : 0
      const news = typeof summary.news === "number" ? summary.news : 0
      return `${quotes} kuotasi pasar · ${news} berita ekonomi`
    },
  },
  search_live_news: {
    schema: newsSchema,
    run: runSearchNews,
    describe: (result) => {
      if (!isRecord(result)) return "Berita dicari"
      const query = typeof result.kataKunci === "string" ? result.kataKunci : ""
      const count = typeof result.jumlah === "number" ? result.jumlah : 0
      return `${count} berita untuk "${query}"`
    },
  },
  get_city_weather: {
    schema: weatherSchema,
    run: runCityWeather,
    describe: (result) => {
      if (!isRecord(result)) return "Cuaca kota diambil"
      const name = typeof result.name === "string" ? result.name : "Kota"
      const current = isRecord(result.current) ? result.current : {}
      const temp =
        typeof current.temperature_2m === "number"
          ? `${Math.round(current.temperature_2m)}°C`
          : "suhu tidak tersedia"
      return `${name}: ${temp}`
    },
  },
  plan_red_zone: {
    schema: redZoneSchema,
    run: runRedZone,
    describe: (result) => {
      if (!isRecord(result)) return "Zona merah disusun"
      if (result.aktif === false)
        return "Permintaan zona merah belum terdeteksi"
      const title =
        typeof result.judul === "string" ? result.judul : "Zona merah"
      const zones = Array.isArray(result.lapisan) ? result.lapisan.length : 0
      return `${title} · ${zones} lapis radius`
    },
  },
}

function normalizeArgs(rawArgs: unknown): Record<string, unknown> | null {
  let value = rawArgs
  if (typeof value === "string") {
    if (!value.trim()) return {}
    try {
      value = JSON.parse(value)
    } catch {
      return null
    }
  }
  return isRecord(value) ? value : {}
}

function withTimeout<T>(
  promise: Promise<T>,
  ms: number,
  label: string
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`Tool ${label} melewati batas ${ms} ms`))
    }, ms)
    promise.then(
      (value) => {
        clearTimeout(timer)
        resolve(value)
      },
      (error) => {
        clearTimeout(timer)
        reject(error)
      }
    )
  })
}

function errorText(error: unknown) {
  if (error instanceof z.ZodError) {
    const issue = error.issues[0]
    const path = issue?.path?.join(".") ?? "argumen"
    return `Argumen tidak valid (${path}): ${issue?.message ?? "nilai salah"}`
  }
  if (error instanceof Error) return error.message
  return String(error)
}

/**
 * Eksekusi satu tool calling dengan validasi ketat dan batas waktu.
 * Fungsi ini tidak pernah melempar error: kegagalan dikembalikan sebagai trace
 * berstatus `error` agar loop agent tetap berjalan dan model bisa melanjutkan.
 */
export async function executeAgentTool(
  name: string,
  rawArgs: unknown
): Promise<AgentToolExecution> {
  const startedAt = Date.now()
  const toolName = typeof name === "string" ? name.slice(0, 60) : ""
  const entry = TOOL_REGISTRY[toolName]

  if (!entry) {
    return {
      trace: {
        tool: toolName || "unknown",
        args: {},
        status: "error",
        summary: `Tool tidak dikenal: ${toolName || "(kosong)"}`,
        durationMs: 0,
      },
      result: { error: `Tool tidak dikenal: ${toolName || "(kosong)"}` },
    }
  }

  const args = normalizeArgs(rawArgs)
  if (!args) {
    const summary = "Argumen tool bukan JSON objek yang valid"
    return {
      trace: {
        tool: toolName,
        args: {},
        status: "error",
        summary,
        durationMs: Date.now() - startedAt,
      },
      result: { error: summary },
    }
  }

  const validation = entry.schema.safeParse(args)
  if (!validation.success) {
    const summary = errorText(validation.error)
    return {
      trace: {
        tool: toolName,
        args,
        status: "error",
        summary,
        durationMs: Date.now() - startedAt,
      },
      result: { error: summary },
    }
  }

  try {
    const result = await withTimeout(entry.run(args), TOOL_TIMEOUT_MS, toolName)
    return {
      trace: {
        tool: toolName,
        args,
        status: "ok",
        summary: entry.describe(result),
        durationMs: Date.now() - startedAt,
      },
      result,
    }
  } catch (error) {
    const summary = errorText(error)
    return {
      trace: {
        tool: toolName,
        args,
        status: "error",
        summary,
        durationMs: Date.now() - startedAt,
      },
      result: { error: summary },
    }
  }
}
