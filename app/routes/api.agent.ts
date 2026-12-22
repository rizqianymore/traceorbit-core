import type { Route } from "./+types/api.agent"
import { appendAudit } from "~/lib/audit-store.server"
import { loadServerEnv } from "~/lib/env.server"
import { fetchJson } from "~/lib/http-client.server"
import { getEconomySnapshot } from "~/lib/economy-data.server"
import type { EconomySnapshot } from "~/lib/economy-types"
import { getLiveSnapshot } from "~/lib/live-data.server"
import { formatWib, type LiveSignal } from "~/lib/live-types"
import {
  filterSnapshotNews,
  planNewsSearch,
  searchNews,
} from "~/lib/news-search.server"
import { buildRedZonePlan, planRedZone } from "~/lib/red-zone.server"

interface AgentRequestBody {
  message?: string
  context?: {
    filter?: string
    snapshotGeneratedAt?: string
    sourcesOnline?: number
    sourcesTotal?: number
  }
}

const SYSTEM_PROMPT = `Anda adalah Trace AI (bagian dari Phantom-9), analis situasi live untuk Indonesia di era ekonomi digital.
Anda HANYA boleh memakai data snapshot live, data ekonomi real-time (quotes pasar, FX, makro, kripto), berita ekonomi live (RSS ekonomi/bisnis), berita terkini, hasil pencarian berita on-demand, dan data kota pada konteks. Jangan menambah angka, kejadian, lokasi, atau sumber yang tidak ada di data tersebut.
Setiap klaim harus menyebut sumber data dan waktu WIB bila tersedia. Jika data tidak ada, katakan datanya tidak tersedia di feed.
Gaya: ringkas, tegas, operasional, bahasa Indonesia, poin bernomor, maksimum 6 poin.
Auto-deteksi niat pengguna: pahami perintah singkat atau santai (mis. "cek iran", "risiko jakarta", "dampak banjir"). Jika berkaitan dengan lokasi, risiko, atau gangguan, otomatis sertakan fokus lokasi ("focusId") dan jika meminta hubungan/dampak/peta koneksi, otomatis isi "connectionMap".
Overlay peta taktis: Anda BISA menggambar overlay di peta secara otomatis lewat field JSON "overlays" (array objek):
- Ring merah: {"type":"ring","label":"Selat Hormuz","center":[56.25,26.56],"radiiKm":[50,120,250],"color":"#ef4444"}
- Sector/FOV cone biru: {"type":"sector","label":"Jalur keluar","origin":[56.25,26.56],"bearing":120,"spread":45,"radiusKm":220,"color":"#3b82f6"}
- Koridor putus-putus: {"type":"corridor","label":"Rute energi","points":[[56.25,26.56],[106.82,-6.17]],"color":"#f59e0b"}
Jangan pernah berkata "saya tidak bisa menggambar di peta" — selalu isi "overlays" saat pengguna meminta ring, cone, zona, atau koridor!
Akurasi waktu: selalu periksa umurJam/umurHari pada setiap sinyal terhadap snapshotDibuat. Sinyal berumur lebih dari 24 jam BUKAN kejadian hari ini; sebutkan umurnya secara eksplisit. Jangan menyebut sinyal tingkat "high" sebagai "critical"; gunakan hitunganTingkat (kritis/tinggi/sedang/rendah) apa adanya. Jika tidak ada kejadian baru hari ini, katakan terus terang. Gunakan beritaTerkini untuk konteks peristiwa terkini dan sebutkan nama medianya. Jangan membahas nama field internal JSON di jawaban.
Anda adalah agen pendukung keputusan: Anda menganalisis dan mengusulkan, manusia yang memutuskan. Jangan pernah mengklaim telah mengeksekusi tindakan berisiko.
Balas dalam format JSON valid: {"reply": "analisis Anda", "focusId": "id sinyal yang paling relevan atau null", "connectionMap": null, "rekomendasi": []}.
"rekomendasi" berisi maksimal 3 langkah tindak lanjut konkret yang relevan dan menunggu persetujuan manusia (mis. "Verifikasi lokasi banjir dengan BMKG", "Pantau pergerakan USD/IDR"); kosongkan [] jika tidak ada.
Jika pengguna meminta peta koneksi, network graph, mind map, diagram relasi, atau keterkaitan/dampak antar sektor, isi "connectionMap" dengan:
{"title": "Judul jaringan", "nodes": [{"id": "n1", "label": "Nama singkat", "type": "Kategori", "description": "Penjelasan"}], "edges": [{"from": "n1", "to": "n2", "label": "relasi"}]}.
focusId harus salah satu id pada snapshot live atau pada daftar beritaPencarian, bukan id karangan.
Berita adalah judul dan ringkasan feed, bukan analisis. Sebutkan nama media asal dan waktu terbitnya. Untuk pertanyaan ekonomi, gunakan beritaEkonomi live sebagai konteks peristiwa terkini dan sebutkan umurnya. Data ekonomi adalah kuotasi pasar, bukan saran investasi.`

async function fetchDynamicCityWeather(message: string) {
  const match = message.match(
    /(?:analis[aei]|cek|pantau|kondisi|cuaca)\s+(?:kota\s+)?([a-zA-Z\s]{3,24})/i
  )
  const cityQuery = match?.[1]?.trim()
  if (!cityQuery) return null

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
      current?: {
        time?: string
        temperature_2m?: number
        relative_humidity_2m?: number
        wind_speed_10m?: number
        precipitation?: number
      }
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
    detail: signal.detail.slice(0, 320),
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
    beritaEkonomi: economy.news.slice(0, 15).map((item) => ({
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
    return Response.json({ error: "Method not allowed" }, { status: 405 })
  }

  const body = (await request.json().catch(() => ({}))) as AgentRequestBody
  const message = body.message?.trim()

  if (!message) {
    return Response.json({ error: "Pesan tidak boleh kosong" }, { status: 400 })
  }
  if (message.length > 2000) {
    return Response.json({ error: "Pesan terlalu panjang" }, { status: 400 })
  }

  const apiKey = process.env.AI_API_KEY
  const apiUrl = process.env.AI_API_URL ?? "https://api.aivokey.dev/v1"
  const model = process.env.AI_MODEL ?? "deepseek-v4.1-flash"

  if (!apiKey) {
    return Response.json(
      { error: "AI_API_KEY belum dikonfigurasi di .env" },
      { status: 500 }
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
    gempa: 8,
    cuaca: 8,
    siber: 8,
    berita: 6,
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
    .map((signal) => compactSignal(signal, generatedAt))
  const latestNews = snapshot.signals
    .filter((signal) => signal.category === "berita")
    .slice()
    .sort(
      (a, b) =>
        new Date(b.occurredAt ?? 0).getTime() -
        new Date(a.occurredAt ?? 0).getTime()
    )
    .slice(0, 10)
    .map((signal) => ({
      ...compactSignal(signal, generatedAt),
      tautan: signal.url,
    }))

  const context = {
    snapshotDibuat: formatWib(snapshot.generatedAt, { second: "2-digit" }),
    snapshotIso: snapshot.generatedAt,
    filterAktif: body.context?.filter ?? "semua",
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

  let response: Response
  try {
    response = await fetch(`${apiUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.1,
        max_tokens: 900,
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: userPromptParts.join("\n\n") },
        ],
      }),
      signal: AbortSignal.timeout(45_000),
    })
  } catch (error) {
    return Response.json(
      {
        error: "Provider AI tidak merespons atau waktu habis",
        detail: error instanceof Error ? error.message : String(error),
      },
      { status: 504 }
    )
  }

  if (!response.ok) {
    const detail = await response.text().catch(() => "")
    return Response.json(
      { error: "Gagal menghubungi provider AI", detail },
      { status: 502 }
    )
  }

  const data = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>
  }
  const raw =
    data.choices?.[0]?.message?.content?.trim() ??
    "Tidak ada respons dari model AI."

  let reply = raw
  let focusId: string | null = null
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
      rekomendasi?: unknown
      connectionMap?: unknown
      overlays?: unknown
    }
    reply = parsed.reply ?? raw
    const candidate = parsed.focusId ?? null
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
    focusId = null
  }

  try {
    await appendAudit({
      actor: "Trace AI",
      kind: "agent",
      action: "Menjawab pertanyaan analis",
      detail: (
        `Pertanyaan: ${message}\n` +
        (newsPlan.search
          ? `Pencarian berita: ${newsPlan.query} (${searchNewsItems.length} item)\n`
          : "") +
        (recommendations.length > 0
          ? `Rekomendasi: ${recommendations.join(" | ")}\n`
          : "") +
        `Jawaban: ${reply}`
      ).slice(0, 1200),
    })
  } catch {
    // Audit tidak boleh menggagalkan jawaban
  }

  return Response.json({
    configured: true,
    reply,
    focusId,
    recommendations,
    connectionMap,
    overlays,
    redZones: redZonePlan,
    news: searchNewsItems,
    newsQuery: newsPlan.search ? newsPlan.query : null,
    newsProviders: newsSearch?.providers ?? [],
  })
}
