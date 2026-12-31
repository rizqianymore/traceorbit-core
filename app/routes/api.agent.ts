import type { Route } from "./+types/api.agent"
import { readOnlyDenial } from "~/lib/roles.server"
import { formatAgentReply } from "~/lib/agent-reply"
import {
  AGENT_TOOL_DEFINITIONS,
  executeAgentTool,
  type AgentToolTrace,
} from "~/lib/agent-tools.server"
import { agentRequestSchema, issueMessage } from "~/lib/api-schemas"
import { sanitizeMapFocus } from "~/lib/map-focus"
import { appendAudit } from "~/lib/audit-store.server"
import { loadServerEnv } from "~/lib/env.server"
import { fetchJson, TtlCache } from "~/lib/http-client.server"
import { getEconomySnapshot } from "~/lib/economy-data.server"
import type { EconomySnapshot } from "~/lib/economy-types"
import { getLiveSnapshot } from "~/lib/live-data.server"
import { formatWib, type LiveSignal } from "~/lib/live-types"
import {
  filterSnapshotNews,
  planNewsSearch,
  searchNews,
} from "~/lib/news-search.server"
import {
  checkRateLimitAsync,
  rateLimitResponse,
  readJsonBody,
  rejectCrossOrigin,
} from "~/lib/request-guard.server"
import { buildRedZonePlan, planRedZone } from "~/lib/red-zone.server"
import {
  requireApiUser,
  resolveUser,
  storeContext,
  withAuthHeaders,
} from "~/lib/supabase.server"

const AGENT_RATE_LIMIT = 12
const AGENT_RATE_WINDOW_MS = 60_000

interface AgentRequestBody {
  message?: string
  context?: {
    filter?: string
    snapshotGeneratedAt?: string
    sourcesOnline?: number
    sourcesTotal?: number
  }
}

type AgentChatPayload = {
  role: "system" | "user" | "assistant" | "tool"
  content: string | null
  tool_calls?: Array<{
    id: string
    type: "function"
    function: { name: string; arguments: string }
  }>
  tool_call_id?: string
}

const SYSTEM_PROMPT = `Anda adalah Trace AI, mesin intelijen geospasial dan ekonomi real-time (gaya briefing operasional Palantir).
Aturan akurasi mutlak:
1. HANYA gunakan data snapshot live, data ekonomi real-time (quotes, FX, makro, kripto), berita ekonomi live, berita terkini, hasil pencarian on-demand, dan data kota pada konteks. DILARANG mengarang angka, kejadian, tanggal, lokasi, atau sumber.
2. Setiap klaim fakta WAJIB menyertakan sumber dan waktu WIB (bila tersedia). Jika data tidak ada, nyatakan tegas: "Data tidak tersedia di feed."
3. Cek umurJam/umurHari terhadap snapshotDibuat. Sinyal >24 jam BUKAN kejadian hari ini; sebutkan umurnya secara eksplisit. Gunakan label tingkat risiko apa adanya (kritis/tinggi/sedang/rendah).
4. Format teks "reply" bergaya briefing intelijen ringkas & tajam (maks 6 poin, bahasa Indonesia operasional). Tulis dalam markdown ringan: pisahkan setiap poin dengan baris kosong (gunakan \n\n di dalam JSON), awali tiap poin dengan judul tebal di baris sendiri, mis. "**1) Situasi inti:**", lalu isi di paragraf berikutnya. Jangan menulis semua poin dalam satu paragraf.
   - 1) Situasi inti & validasi waktu data
   - 2) Fakta kunci per lokasi/wilayah terdampak (sebut kota spesifik, jangan digabung)
   - 3) Sinyal pasar & energi live (Brent, WTI, USD/IDR, IHSG, dsb.)
   - 4) Transmisi dampak ke Indonesia / sektor terkait
   - 5) Interpretasi overlay taktis di peta (tegaskan sebagai ilustrasi analitis)
   - 6) Keterbatasan data & celah verifikasi

Auto-deteksi niat & overlay taktis multi-layer:
- Saat pengguna menganalisis konflik, krisis, bencana, perbatasan, atau jalur strategis, Anda WAJIB mengisi "overlays" dengan koordinat [longitude, latitude] yang akurat dan TIDAK bertumpuk (maks 8 overlay, label singkat):
  - ring: {"type":"ring","label":"Kyiv","center":[30.5234,50.4501],"radiiKm":[40,100,220],"color":"#ef4444"}
  - sector: {"type":"sector","label":"Sektor Kyiv","origin":[30.5234,50.4501],"bearing":105,"spread":60,"radiusKm":260,"color":"#3b82f6"}
  - fov: {"type":"fov","label":"FOV Kharkiv","origin":[36.2304,49.9935],"bearing":75,"angle":50,"radiusKm":160,"color":"#60a5fa"}
  - azimuth: {"type":"azimuth","label":"Azimuth","origin":[37.8029,48.0159],"bearing":110,"spread":110,"radiusKm":180,"color":"#a78bfa"}
  - buffer: {"type":"buffer","label":"Buffer Timur","center":[37.8029,48.0159],"radiusKm":120,"color":"#22d3ee"}
  - ellipse: {"type":"ellipse","label":"Koridor Udara","center":[35.1396,47.8388],"semiMajorKm":180,"semiMinorKm":70,"rotationDeg":45,"color":"#f472b6"}
  - footprint: {"type":"footprint","label":"Area Pantau","coordinates":[[30.5,50.4],[36.2,50.0],[37.8,48.0],[30.7,46.5]],"color":"#f97316"}
  - coverage: {"type":"coverage","label":"Cakupan","zones":[{"center":[30.5234,50.4501],"radiusKm":110},{"center":[36.2304,49.9935],"radiusKm":110}],"color":"#f97316"}
  - bearing: {"type":"bearing","label":"Arah 090°","origin":[30.5234,50.4501],"bearing":90,"lengthKm":220,"color":"#e9d5ff"}
  - radar: {"type":"radar","label":"Radar Odesa","center":[30.7233,46.4825],"radiusKm":150,"color":"#38bdf8"}
  - voronoi: {"type":"voronoi","label":"Voronoi","points":[[30.5,50.4],[36.2,50.0],[37.8,48.0],[30.7,46.5]],"color":"#38bdf8"}
  - coord_circles: {"type":"coord_circles","label":"Jarak","center":[36.2304,49.9935],"radiiKm":[60,140,240],"color":"#94a3b8"}
  - corridor: {"type":"corridor","label":"Jalur Energi","points":[[30.7233,46.4825],[29.0,41.0],[56.25,26.56]],"color":"#f59e0b"}
- Kombinasikan lapisan secara presisi (gaya Palantir):
  - 1-2 ring merah di pusat risiko berbeda (tidak menumpuk di satu titik).
  - 3-4 cone biru (sector/fov) SEMPIT (spread/angle 20-30°), PARALEL, berasal dari titik pantau BERBEDA di sekitar area target dan mengarah ke area target yang sama.
  - Opsional 1 sector merah tajam dari sisi ancaman + 1 buffer/radar lembut + 1 corridor berpanah.
  - Jangan pernah memakai cone lebar (>45°) dan jangan menumpuk origin cone di satu titik yang sama.
  - Jangan pernah berkata "saya tidak bisa menggambar di peta".

Anda memiliki tool server-side (get_live_signals, get_economy_snapshot, search_live_news, get_city_weather, plan_red_zone). Panggil tool tersebut bila butuh data segar atau data yang belum ada di konteks; jangan mengarang hasil tool. Bila tool gagal, akui keterbatasan data di jawaban.

Human-in-the-loop: Anda menganalisis & mengusulkan, manusia yang memutuskan.
Auto-fokus peta:
- Jika jawaban menyebut lokasi kejadian/ancaman utama yang spesifik, WAJIB isi "mapFocus" dengan koordinat pusat [longitude, latitude] lokasi kejadian utama (bukan seluruh negara), zoom yang pas (kota/kejadian 8-11, kabupaten 7-9, provinsi 6-7), dan "label" singkat. Jika tidak ada lokasi spesifik, isi null.
- Jika ada beberapa wilayah terdampak, pilih satu lokasi kejadian paling material sebagai "mapFocus"; wilayah lain tetap ditampilkan lewat "overlays".
Balas HANYA dalam JSON valid kompak (tanpa markdown fence, tanpa komentar):
{"reply":"analisis Anda","focusId":"id sinyal dari konteks atau null","mapFocus":{"center":[longitude,latitude],"zoom":8,"label":"Lokasi kejadian"},"overlays":[],"connectionMap":null,"rekomendasi":[]}
- "rekomendasi": maks 3 tindakan konkret yang menunggu persetujuan manusia.
- "connectionMap": wajib diisi jika meminta hubungan/dampak/peta koneksi dengan format {"title":"Judul","nodes":[{"id":"n1","label":"Singkat","type":"Kategori","description":"Ringkas"}],"edges":[{"from":"n1","to":"n2","label":"relasi"}]}.
- Jangan pernah membahas nama field internal JSON di dalam "reply".`

type DynamicCityWeather = {
  name: string
  region: string
  latitude: number
  longitude: number
  source: string
  current: Record<string, unknown> | null
}

const cityWeatherCache = new TtlCache<DynamicCityWeather | null>(10 * 60_000)

async function fetchDynamicCityWeather(message: string) {
  const match = message.match(
    /(?:analis[aei]|cek|pantau|kondisi|cuaca)\s+(?:kota\s+)?([a-zA-Z\s]{3,24})/i
  )
  const cityQuery = match?.[1]?.trim().toLowerCase()
  if (!cityQuery) return null

  return cityWeatherCache.get(cityQuery, async () => {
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
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cityQuery)}&count=1&language=id`,
        { timeoutMs: 8_000, attempts: 2 }
      )
      const place = geoData.results?.[0]
      if (!place) return null

      const weatherData = await fetchJson<{
        current?: Record<string, unknown>
      }>(
        `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,precipitation`,
        { timeoutMs: 8_000, attempts: 2 }
      ).catch(() => null)

      return {
        name: place.name,
        region: place.admin1 ?? place.country ?? "",
        latitude: place.latitude,
        longitude: place.longitude,
        source: "Open-Meteo Live Geocoding",
        current: weatherData?.current ?? null,
      }
    } catch {
      return null
    }
  })
}

function signalAge(occurredAt: string | null, referenceAt: string) {
  if (!occurredAt)
    return { umurJam: null as number | null, umurHari: null as number | null }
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

function compactSignal(
  signal: {
    id: string
    category: string
    title: string
    metric: string
    detail: string
    source: string
    occurredAt: string | null
    severity: string
  },
  referenceAt: string
) {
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
  }
}

function normalizeTitle(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
}

function mergeSearchNews(
  primary: LiveSignal[],
  secondary: LiveSignal[]
): LiveSignal[] {
  const seen = new Set<string>()
  const merged: LiveSignal[] = []
  for (const signal of [...primary, ...secondary]) {
    const key = normalizeTitle(signal.title)
    if (!key || seen.has(key)) continue
    seen.add(key)
    merged.push(signal)
    if (merged.length >= 12) break
  }
  return merged
}

function compactEconomy(economy: EconomySnapshot) {
  return {
    dibuat: formatWib(economy.generatedAt, { second: "2-digit" }),
    ringkasan: economy.summary,
    kuotasi: economy.quotes.map((quote) => ({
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
    fxReferensi: {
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
          dominasiEth: economy.crypto.ethDominance,
          asetAktif: economy.crypto.activeAssets,
          fearGreed: economy.crypto.fearGreed,
          aset: economy.crypto.assets.slice(0, 10).map((asset) => ({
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
      umur: signalAge(item.publishedAt, economy.generatedAt),
      ringkasan: item.summary.slice(0, 220),
      tautan: item.url,
    })),
    statusSumber: economy.sources.map((source) => ({
      nama: source.name,
      aktif: source.ok,
      item: source.itemCount,
      error: source.error,
    })),
  }
}

export async function action({ request }: Route.ActionArgs) {
  loadServerEnv()

  if (request.method !== "POST") {
    return Response.json(
      { error: "Method not allowed" },
      { status: 405, headers: { "Cache-Control": "no-store" } }
    )
  }

  const resolved = await resolveUser(request)
  const unauthorized = requireApiUser(resolved)
  if (unauthorized) return unauthorized

  const crossOrigin = rejectCrossOrigin(request)
  if (crossOrigin) return withAuthHeaders(crossOrigin, resolved.headers)

  const roleDenied = await readOnlyDenial(resolved)
  if (roleDenied) return roleDenied

  const rate = await checkRateLimitAsync(
    resolved,
    request,
    "agent",
    AGENT_RATE_LIMIT,
    AGENT_RATE_WINDOW_MS
  )
  if (!rate.allowed) {
    return withAuthHeaders(rateLimitResponse(rate), resolved.headers)
  }

  const dailyLimit = Math.max(
    1,
    Number.parseInt(process.env.AGENT_DAILY_LIMIT ?? "200", 10) || 200
  )
  const daily = await checkRateLimitAsync(
    resolved,
    request,
    "agent-daily",
    dailyLimit,
    24 * 60 * 60_000
  )
  if (!daily.allowed) {
    return withAuthHeaders(rateLimitResponse(daily), resolved.headers)
  }

  const parsedBody = await readJsonBody<AgentRequestBody>(request, 16_384)
  if (parsedBody.error) {
    return withAuthHeaders(parsedBody.error, resolved.headers)
  }
  const body = parsedBody.data

  const parsedMessage = agentRequestSchema.safeParse(body)
  if (!parsedMessage.success) {
    return withAuthHeaders(
      Response.json(
        { error: issueMessage(parsedMessage.error) },
        { status: 400, headers: { "Cache-Control": "no-store" } }
      ),
      resolved.headers
    )
  }
  const message = parsedMessage.data.message

  const store = storeContext(resolved)
  const filterValue = parsedMessage.data.context?.filter?.trim()
  const activeFilter = filterValue ? filterValue.slice(0, 80) : "semua"

  const apiKey = process.env.AI_API_KEY
  const apiUrl = process.env.AI_API_URL ?? "https://api.aivokey.dev/v1"
  const model = process.env.AI_MODEL ?? "deepseek-v4.1-flash"
  const configuredMaxTokens = Number.parseInt(
    process.env.AI_MAX_TOKENS ?? "6000",
    10
  )
  const maxTokens = Number.isFinite(configuredMaxTokens)
    ? Math.min(Math.max(configuredMaxTokens, 500), 6000)
    : 6000

  if (!apiKey) {
    return withAuthHeaders(
      Response.json(
        { error: "AI_API_KEY belum dikonfigurasi di .env" },
        { status: 500, headers: { "Cache-Control": "no-store" } }
      ),
      resolved.headers
    )
  }

  const redZoneRequest = planRedZone(message)
  const newsPlan = redZoneRequest.active
    ? { search: true, query: redZoneRequest.searchQuery }
    : planNewsSearch(message)
  const newsSearchPromise = newsPlan.search
    ? searchNews(newsPlan.query).catch(() => null)
    : Promise.resolve(null)

  const [snapshot, economy, dynamicCity, newsSearch] = await Promise.all([
    getLiveSnapshot({ includeNews: true }),
    getEconomySnapshot().catch(() => null),
    fetchDynamicCityWeather(message),
    newsSearchPromise,
  ])

  const snapshotNewsHits = newsPlan.search
    ? filterSnapshotNews(snapshot.signals, newsPlan.query)
    : []
  const searchNewsItems = mergeSearchNews(
    newsSearch?.items ?? [],
    snapshotNewsHits
  )
  const redZonePlan = buildRedZonePlan(redZoneRequest, snapshot.signals, {
    searchCount: searchNewsItems.length,
  })

  const generatedAt = snapshot.generatedAt
  const categoryCaps: Record<string, number> = {
    gempa: 5,
    cuaca: 4,
    siber: 4,
    berita: 4,
    pasar: 3,
  }
  const grouped = new Map<string, LiveSignal[]>()
  for (const signal of snapshot.signals) {
    if (signal.category === "penerbangan") continue
    const list = grouped.get(signal.category) ?? []
    list.push(signal)
    grouped.set(signal.category, list)
  }
  const priority = [...grouped.entries()]
    .flatMap(([category, list]) => list.slice(0, categoryCaps[category] ?? 5))
    .map((signal) => compactSignal(signal, generatedAt))
  const flights = snapshot.signals
    .filter((signal) => signal.category === "penerbangan")
    .slice(0, 5)
    .map((signal) => compactSignal(signal, generatedAt))

  const categoryCounts: Record<string, number> = {}
  const severityCounts = { critical: 0, high: 0, medium: 0, low: 0 }
  for (const signal of snapshot.signals) {
    categoryCounts[signal.category] = (categoryCounts[signal.category] ?? 0) + 1
    severityCounts[signal.severity] += 1
  }
  const todaySignals = snapshot.signals
    .filter((signal) => {
      if (signal.category === "penerbangan" || !signal.occurredAt) return false
      const ageMs =
        new Date(generatedAt).getTime() - new Date(signal.occurredAt).getTime()
      return ageMs >= 0 && ageMs <= 24 * 3_600_000
    })
    .slice(0, 30)
    .map((signal) => compactSignal(signal, generatedAt))
  const latestNews = snapshot.signals
    .filter((signal) => signal.category === "berita")
    .slice()
    .sort(
      (a, b) =>
        new Date(b.occurredAt ?? 0).getTime() -
        new Date(a.occurredAt ?? 0).getTime()
    )
    .slice(0, 6)
    .map((signal) => ({
      ...compactSignal(signal, generatedAt),
      tautan: signal.url,
    }))

  const context = {
    snapshotDibuat: formatWib(snapshot.generatedAt, { second: "2-digit" }),
    snapshotIso: snapshot.generatedAt,
    filterAktif: activeFilter,
    ringkasan: {
      ...snapshot.summary,
      hitunganKategori: categoryCounts,
      hitunganTingkat: severityCounts,
    },
    statusSumber: snapshot.sources.map((source) => ({
      nama: source.name,
      aktif: source.ok,
      item: source.itemCount,
      latensiMs: source.latencyMs,
      suksesTerakhir: formatWib(source.lastSuccessAt),
      error: source.error,
    })),
    sinyalHariIni: todaySignals,
    sinyalPrioritas: priority,
    beritaTerkini: latestNews,
    zonaMerahAI: redZonePlan
      ? {
          judul: redZonePlan.title,
          wilayah: redZonePlan.area,
          ancaman: redZonePlan.hazard,
          dasar: redZonePlan.basis,
          pusat: redZonePlan.center,
          lapisan: redZonePlan.zones.map((zone) => ({
            label: zone.label,
            radiusKm: zone.radiusKm,
            tingkat: zone.severity,
          })),
        }
      : null,
    contohPenerbangan: flights,
    beritaPencarian:
      newsPlan.search && searchNewsItems.length > 0
        ? {
            kataKunci: newsPlan.query,
            dicariPada: formatWib(
              newsSearch?.searchedAt ?? new Date().toISOString()
            ),
            penyedia: newsSearch?.providers ?? [],
            item: searchNewsItems.map((signal) => ({
              ...compactSignal(signal, snapshot.generatedAt),
              tautan: signal.url,
              koordinat:
                signal.longitude !== null && signal.latitude !== null
                  ? [signal.longitude, signal.latitude]
                  : null,
            })),
          }
        : null,
    catatan:
      "Penerbangan adalah posisi ADS-B individual dan tidak menunjukkan insiden. Berita adalah judul RSS, bukan analisis. Lokasi berita diperkirakan dari kata kunci judul/geocoding, bukan lokasi kejadian pasti. Data ekonomi adalah kuotasi pasar (TradingView bisa tertunda 10-15 menit), bukan saran investasi. Periksa umurJam/umurHari: sinyal lama tetap tampil karena feed belum tergantikan dan tidak boleh disebut sebagai kejadian hari ini.",
  }

  const economyContext = economy ? compactEconomy(economy) : null

  const userPromptParts: string[] = []
  if (dynamicCity) {
    userPromptParts.push(
      `Data kota live on-demand (Open-Meteo Geocoding + Forecast):\n${JSON.stringify(dynamicCity)}`
    )
  }
  if (newsPlan.search) {
    userPromptParts.push(
      `Permintaan pencarian berita: "${newsPlan.query}". Hasil pencarian on-demand ${
        searchNewsItems.length > 0
          ? "tersedia di context.beritaPencarian dan sudah ditampilkan di peta."
          : "kosong/tidak tersedia."
      }`
    )
  }
  userPromptParts.push(
    `Snapshot live (hanya ini yang boleh dipakai):\n${JSON.stringify(context)}`
  )
  userPromptParts.push(
    economyContext
      ? `Data ekonomi real-time (hanya ini yang boleh dipakai):\n${JSON.stringify(economyContext)}`
      : "Data ekonomi real-time tidak tersedia."
  )
  if (redZonePlan) {
    userPromptParts.push(
      `Permintaan zona merah: ${redZonePlan.title}. Peta sudah otomatis menggambar 3 lapis zona merah di sekitar ${redZonePlan.area} berdasarkan ${redZonePlan.basis}. Jelaskan bahwa ini estimasi visual radius risiko untuk demo, bukan batas resmi, dan sinyal lain (termasuk gempa) tetap tampil di peta.`
    )
  }
  userPromptParts.push(`Pertanyaan analis: ${message}`)

  const toolTrace: AgentToolTrace[] = []
  const MAX_TOOL_ROUNDS = 3
  const MAX_TOOL_CALLS_PER_ROUND = 5

  const chatMessages: AgentChatPayload[] = [
    { role: "system", content: SYSTEM_PROMPT },
    { role: "user", content: userPromptParts.join("\n\n") },
  ]

  const buildBody = (includeTools: boolean) =>
    JSON.stringify({
      model,
      temperature: 0.1,
      max_tokens: maxTokens,
      reasoning_effort: "low",
      messages: chatMessages,
      ...(includeTools
        ? { tools: AGENT_TOOL_DEFINITIONS, tool_choice: "auto" }
        : {}),
    })

  let raw = "Tidak ada respons dari model AI."
  let allowTools = true
  let providerError: { status: number; detail: string } | null = null

  for (let round = 0; round <= MAX_TOOL_ROUNDS; round += 1) {
    let response: Response
    try {
      response = await fetch(`${apiUrl}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: buildBody(allowTools),
        signal: AbortSignal.timeout(90_000),
      })
    } catch (error) {
      console.error(
        "[agent] provider AI gagal:",
        error instanceof Error ? error.message : String(error)
      )
      return withAuthHeaders(
        Response.json(
          { error: "Provider AI tidak merespons atau waktu habis" },
          { status: 504, headers: { "Cache-Control": "no-store" } }
        ),
        resolved.headers
      )
    }

    if (!response.ok) {
      const detail = await response.text().catch(() => "")
      console.error(
        `[agent] provider AI HTTP ${response.status}:`,
        detail.slice(0, 500)
      )
      // Provider/model yang belum mendukung `tools` biasanya menolak dengan
      // 4xx. Ulangi sekali tanpa tools agar fitur lama tetap berjalan.
      if (
        allowTools &&
        round === 0 &&
        response.status >= 400 &&
        response.status < 500
      ) {
        allowTools = false
        continue
      }
      providerError = { status: response.status, detail }
      break
    }

    const data = (await response.json()) as {
      choices?: Array<{
        message?: {
          content?: string | null
          tool_calls?: Array<{
            id?: string
            type?: string
            function?: { name?: string; arguments?: string }
          }>
        }
      }>
    }
    const choice = data.choices?.[0]?.message
    const toolCalls = choice?.tool_calls ?? []

    if (toolCalls.length > 0 && round < MAX_TOOL_ROUNDS) {
      const normalizedCalls = toolCalls
        .slice(0, MAX_TOOL_CALLS_PER_ROUND)
        .map((call, index) => ({
          id: call.id || `call-${round}-${index}`,
          type: "function" as const,
          function: {
            name: call.function?.name ?? "",
            arguments: call.function?.arguments ?? "{}",
          },
        }))

      chatMessages.push({
        role: "assistant",
        content: choice?.content ?? null,
        tool_calls: normalizedCalls,
      })

      for (const call of normalizedCalls) {
        const execution = await executeAgentTool(
          call.function.name,
          call.function.arguments
        )
        toolTrace.push(execution.trace)
        chatMessages.push({
          role: "tool",
          tool_call_id: call.id,
          content: JSON.stringify(execution.result).slice(0, 12_000),
        })
      }
      continue
    }

    raw = choice?.content?.trim() || raw
    break
  }

  if (providerError) {
    return withAuthHeaders(
      Response.json(
        { error: "Gagal menghubungi provider AI" },
        { status: 502, headers: { "Cache-Control": "no-store" } }
      ),
      resolved.headers
    )
  }

  let reply = raw
  let focusId: string | null = null
  let mapFocus: ReturnType<typeof sanitizeMapFocus> = null
  let recommendations: string[] = []
  let overlays: unknown[] | null = null
  let connectionMap: {
    title?: string
    nodes: Array<{
      id: string
      label: string
      type?: string
      description?: string
    }>
    edges: Array<{ from: string; to: string; label?: string }>
  } | null = null
  const recoverPartial = (text: string) => {
    const replyMatch = text.match(/"reply"\s*:\s*"((?:\\.|[^"\\])*)"/)
    if (replyMatch) {
      try {
        reply = JSON.parse(`"${replyMatch[1]}"`) as string
      } catch {
        reply = replyMatch[1].replace(/\\n/g, "\n").replace(/\\"/g, '"')
      }
    } else {
      const openMatch = text.match(/"reply"\s*:\s*"/)
      if (openMatch && openMatch.index !== undefined) {
        let index = openMatch.index + openMatch[0].length
        let recovered = ""
        let closed = false
        while (index < text.length) {
          const ch = text[index]
          if (ch === '"') {
            closed = true
            break
          }
          if (ch === "\\" && index + 1 < text.length) {
            const next = text[index + 1]
            const simple: Record<string, string> = {
              n: "\n",
              r: "\r",
              t: "\t",
              b: "\b",
              f: "\f",
              '"': '"',
              "\\": "\\",
              "/": "/",
            }
            if (next === "u" && index + 6 <= text.length) {
              const hex = text.slice(index + 2, index + 6)
              if (/^[0-9a-fA-F]{4}$/.test(hex)) {
                recovered += String.fromCharCode(Number.parseInt(hex, 16))
                index += 6
                continue
              }
            }
            recovered += simple[next] ?? next
            index += 2
            continue
          }
          recovered += ch
          index += 1
        }
        if (recovered.trim()) {
          reply = closed ? recovered : `${recovered.trimEnd()}…`
        }
      }
    }
    const focusMatch = text.match(/"focusId"\s*:\s*"([^"]+)"/)
    if (focusMatch) {
      const candidate = focusMatch[1]
      const knownIds = new Set([
        ...snapshot.signals.map((signal) => signal.id),
        ...searchNewsItems.map((signal) => signal.id),
      ])
      focusId = knownIds.has(candidate) ? candidate : null
    }
    const mapFocusMatch = text.match(/"mapFocus"\s*:\s*(\{[^{}]*\})/)
    if (mapFocusMatch) {
      try {
        mapFocus = sanitizeMapFocus(JSON.parse(mapFocusMatch[1]))
      } catch {}
    }
    const overlaysKey = text.indexOf('"overlays"')
    if (overlaysKey >= 0) {
      const bracket = text.indexOf("[", overlaysKey)
      if (bracket >= 0) {
        const salvaged: unknown[] = []
        let depth = 0
        let startObj = -1
        let inStr = false
        let escape = false
        for (let i = bracket + 1; i < text.length; i += 1) {
          const ch = text[i]
          if (inStr) {
            if (escape) {
              escape = false
            } else if (ch === "\\") {
              escape = true
            } else if (ch === '"') {
              inStr = false
            }
            continue
          }
          if (ch === '"') {
            inStr = true
          } else if (ch === "{") {
            if (depth === 0) startObj = i
            depth += 1
          } else if (ch === "}") {
            depth -= 1
            if (depth === 0 && startObj >= 0) {
              try {
                salvaged.push(JSON.parse(text.slice(startObj, i + 1)))
              } catch {}
              startObj = -1
            }
          } else if (ch === "]" && depth === 0) {
            break
          }
        }
        if (salvaged.length > 0) overlays = salvaged
      }
    }
  }

  try {
    const cleaned = raw
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/i, "")
      .trim()
    const start = cleaned.indexOf("{")
    const end = cleaned.lastIndexOf("}")
    const jsonText =
      start >= 0 && end > start ? cleaned.slice(start, end + 1) : cleaned
    const parsed = JSON.parse(jsonText) as {
      reply?: string
      focusId?: string | null
      mapFocus?: unknown
      rekomendasi?: unknown
      connectionMap?: unknown
      overlays?: unknown
    }
    reply = parsed.reply ?? raw
    const candidate = parsed.focusId ?? null
    mapFocus = sanitizeMapFocus(parsed.mapFocus)
    const knownIds = new Set([
      ...snapshot.signals.map((signal) => signal.id),
      ...searchNewsItems.map((signal) => signal.id),
    ])
    focusId = candidate && knownIds.has(candidate) ? candidate : null
    if (Array.isArray(parsed.rekomendasi)) {
      recommendations = parsed.rekomendasi
        .filter((item): item is string => typeof item === "string")
        .map((item) => item.trim())
        .filter(Boolean)
        .slice(0, 3)
        .map((item) => item.slice(0, 240))
    }
    if (Array.isArray(parsed.overlays)) {
      overlays = parsed.overlays
    }
    const rawMap = parsed.connectionMap as
      | {
          title?: unknown
          nodes?: unknown
          edges?: unknown
        }
      | null
      | undefined
    if (rawMap && Array.isArray(rawMap.nodes) && Array.isArray(rawMap.edges)) {
      const nodes = rawMap.nodes
        .filter(
          (node): node is Record<string, unknown> =>
            typeof node === "object" && node !== null
        )
        .map((node) => ({
          id: String(node.id ?? "").slice(0, 40),
          label: String(node.label ?? "").slice(0, 60),
          type: node.type ? String(node.type).slice(0, 40) : undefined,
          description: node.description
            ? String(node.description).slice(0, 160)
            : undefined,
        }))
        .filter((node) => node.id && node.label)
        .slice(0, 12)
      const nodeIds = new Set(nodes.map((node) => node.id))
      const edges = rawMap.edges
        .filter(
          (edge): edge is Record<string, unknown> =>
            typeof edge === "object" && edge !== null
        )
        .map((edge) => ({
          from: String(edge.from ?? ""),
          to: String(edge.to ?? ""),
          label: edge.label ? String(edge.label).slice(0, 60) : undefined,
        }))
        .filter(
          (edge) =>
            nodeIds.has(edge.from) &&
            nodeIds.has(edge.to) &&
            edge.from !== edge.to
        )
        .slice(0, 24)
      if (nodes.length >= 2) {
        connectionMap = {
          title: rawMap.title ? String(rawMap.title).slice(0, 80) : undefined,
          nodes,
          edges,
        }
      }
    }
  } catch {
    recoverPartial(raw)
  }

  if (!reply.trim() || /^\s*\{\s*"reply"\s*:/.test(reply)) {
    reply =
      "Maaf, jawaban AI tidak dapat diproses karena format respons terpotong. Coba ulangi pertanyaan atau persingkat permintaan."
  }
  reply = formatAgentReply(reply)

  try {
    await appendAudit(
      {
        actor: "Trace AI",
        kind: "agent",
        action: "Menjawab pertanyaan analis",
        detail: (
          `Pertanyaan: ${message}\n` +
          (newsPlan.search
            ? `Pencarian berita: ${newsPlan.query} (${searchNewsItems.length} item)\n`
            : "") +
          (toolTrace.length > 0
            ? `Tool: ${toolTrace
                .map((item) => `${item.tool} (${item.status})`)
                .join(", ")}\n`
            : "") +
          (recommendations.length > 0
            ? `Rekomendasi: ${recommendations.join(" | ")}\n`
            : "") +
          `Jawaban: ${reply}`
        ).slice(0, 1200),
      },
      store
    )
  } catch (error) {
    console.error("[agent] gagal menulis audit:", error)
  }

  if (store.supabase && store.userId) {
    try {
      const { error } = await store.supabase.from("analysis_history").insert({
        user_id: store.userId,
        prompt: message.slice(0, 2000),
        reply: reply.slice(0, 12_000),
        focus_id: focusId,
        overlays: Array.isArray(overlays) ? overlays : [],
        connection_map: connectionMap ?? null,
        recommendations,
      })
      if (error) {
        console.error("[agent] gagal menyimpan riwayat:", error.message)
      }
    } catch (error) {
      console.error("[agent] gagal menyimpan riwayat:", error)
    }
  }

  return withAuthHeaders(
    Response.json(
      {
        configured: true,
        reply,
        focusId,
        mapFocus,
        recommendations,
        connectionMap,
        overlays,
        redZones: redZonePlan,
        toolTrace,
        news: searchNewsItems,
        newsQuery: newsPlan.search ? newsPlan.query : null,
        newsProviders: newsSearch?.providers ?? [],
      },
      { headers: { "Cache-Control": "private, no-store" } }
    ),
    resolved.headers
  )
}
