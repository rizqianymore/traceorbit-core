import type { Route } from "./+types/api.agent"
import { appendAudit } from "~/lib/audit-store.server"
import { loadServerEnv } from "~/lib/env.server"
import { getLiveSnapshot } from "~/lib/live-data.server"
import { formatWib } from "~/lib/live-types"

interface AgentRequestBody {
  message?: string
  context?: {
    filter?: string
    snapshotGeneratedAt?: string
    sourcesOnline?: number
    sourcesTotal?: number
  }
}

const SYSTEM_PROMPT = `Anda adalah TraceOrbit AIP, analis situasi live untuk Indonesia.
Anda HANYA boleh memakai data snapshot yang diberikan dalam pesan pengguna. Jangan menambah angka, kejadian, lokasi, atau sumber yang tidak ada di snapshot.
Setiap klaim harus menyebut sumber data dan waktu WIB bila tersedia. Jika data tidak ada, katakan datanya tidak tersedia di feed.
Gaya: ringkas, tegas, operasional, bahasa Indonesia, poin bernomor, maksimum 6 poin.
Balas dalam format JSON valid: {"reply": "analisis Anda", "focusId": "id sinyal yang paling relevan atau null"}.
focusId harus salah satu id sinyal pada snapshot, bukan id karangan.`

function compactSignal(signal: {
  id: string
  category: string
  title: string
  metric: string
  detail: string
  source: string
  occurredAt: string | null
  severity: string
}) {
  return {
    id: signal.id,
    kategori: signal.category,
    judul: signal.title,
    metrik: signal.metric,
    sumber: signal.source,
    waktu: formatWib(signal.occurredAt),
    tingkat: signal.severity,
    detail: signal.detail.slice(0, 320),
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

  const snapshot = await getLiveSnapshot()

  const priority = snapshot.signals
    .filter((signal) => signal.category !== "penerbangan")
    .slice(0, 26)
    .map(compactSignal)
  const flights = snapshot.signals
    .filter((signal) => signal.category === "penerbangan")
    .slice(0, 5)
    .map(compactSignal)

  const context = {
    snapshotDibuat: formatWib(snapshot.generatedAt, { second: "2-digit" }),
    filterAktif: body.context?.filter ?? "semua",
    ringkasan: snapshot.summary,
    statusSumber: snapshot.sources.map((source) => ({
      nama: source.name,
      aktif: source.ok,
      item: source.itemCount,
      latensiMs: source.latencyMs,
      suksesTerakhir: formatWib(source.lastSuccessAt),
      error: source.error,
    })),
    sinyalPrioritas: priority,
    contohPenerbangan: flights,
    catatan:
      "Penerbangan adalah posisi ADS-B individual dan tidak menunjukkan insiden. Berita adalah judul RSS, bukan analisis.",
  }

  const response = await fetch(`${apiUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.2,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        {
          role: "user",
          content: `Snapshot live (hanya ini yang boleh dipakai):\n${JSON.stringify(context)}\n\nPertanyaan analis: ${message}`,
        },
      ],
    }),
  })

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
  try {
    const parsed = JSON.parse(raw) as {
      reply?: string
      focusId?: string | null
    }
    reply = parsed.reply ?? raw
    const candidate = parsed.focusId ?? null
    focusId = snapshot.signals.some((signal) => signal.id === candidate)
      ? candidate
      : null
  } catch {
    focusId = null
  }

  try {
    await appendAudit({
      actor: "Trace AI",
      kind: "agent",
      action: "Menjawab pertanyaan analis",
      detail: `Pertanyaan: ${message}\nJawaban: ${reply}`.slice(0, 1200),
    })
  } catch {
    // Audit tidak boleh menggagalkan jawaban
  }

  return Response.json({ configured: true, reply, focusId })
}
