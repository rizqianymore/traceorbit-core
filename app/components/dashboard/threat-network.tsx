import { useEffect, useMemo, useRef, useState } from "react"
import { useRevalidator } from "react-router"
import {
  Bot,
  Check,
  ChevronLeft,
  CloudSun,
  Database,
  Download,
  ExternalLink,
  LoaderCircle,
  Plane,
  Radio,
  RefreshCw,
  RotateCcw,
  Search,
  SendHorizontal,
  Tags,
  TriangleAlert,
  UserRound,
  X,
} from "lucide-react"

import { Badge } from "~/components/ui/badge"
import { Button } from "~/components/ui/button"
import {
  Map,
  MapArc,
  MapMarker,
  MarkerContent,
  MarkerPopup,
  MarkerTooltip,
} from "~/components/ui/map"
import type { MapArcDatum, MapRef } from "~/components/ui/map"
import {
  categoryColor,
  categoryLabel,
  formatWib,
  severityLabel,
  type LiveCategory,
  type LiveConnection,
  type LiveSeverity,
  type LiveSignal,
  type LiveSnapshot,
} from "~/lib/live-types"

type CategoryFilter = LiveCategory | "semua"

const sevDot: Record<LiveSeverity, string> = {
  critical: "bg-red-400",
  high: "bg-amber-400",
  medium: "bg-sky-400",
  low: "bg-emerald-400",
}

const sevText: Record<LiveSeverity, string> = {
  critical: "text-red-400",
  high: "text-amber-400",
  medium: "text-sky-400",
  low: "text-emerald-400",
}

type ChatMessage = {
  id: number
  role: "agent" | "human"
  text: string
}

function hasCoords(
  signal: LiveSignal
): signal is LiveSignal & { longitude: number; latitude: number } {
  return signal.longitude !== null && signal.latitude !== null
}

function MarkerDot({
  signal,
  selected,
  labelVisible,
}: {
  signal: LiveSignal
  selected: boolean
  labelVisible: boolean
}) {
  const color = categoryColor[signal.category]
  const size = selected ? "size-4" : "size-2.5"

  if (signal.category === "penerbangan") {
    return (
      <div className="group flex items-center gap-1.5">
        <span
          className="flex size-5 items-center justify-center rounded-full border border-background/70 bg-background/80 shadow-sm backdrop-blur"
          style={{ color }}
        >
          <Plane
            className="size-3"
            style={{
              transform: `rotate(${(signal.bearing ?? 0) - 45}deg)`,
            }}
          />
        </span>
        <span
          className={`rounded-sm border border-border/60 bg-background/90 px-1.5 py-0.5 text-[9px] font-medium whitespace-nowrap shadow-sm backdrop-blur ${
            labelVisible ? "" : "hidden group-hover:block"
          }`}
        >
          {signal.title}
        </span>
      </div>
    )
  }

  return (
    <div className="group flex items-center gap-1.5">
      <span className="relative flex shrink-0 items-center justify-center">
        {signal.category === "gempa" &&
        (signal.severity === "critical" || signal.severity === "high") ? (
          <span
            className="absolute size-4 animate-ping rounded-full opacity-40"
            style={{ backgroundColor: color }}
          />
        ) : null}
        <span
          className={`relative rounded-full border border-background ${size}`}
          style={{ backgroundColor: color }}
        />
        {selected ? (
          <span className="absolute inset-0 animate-ping rounded-full bg-white/40" />
        ) : null}
      </span>
      <span
        className={`rounded-sm border border-border/60 bg-background/90 px-1.5 py-0.5 text-[9px] font-medium whitespace-nowrap shadow-sm backdrop-blur ${
          labelVisible ? "" : "hidden group-hover:block"
        }`}
      >
        {signal.category === "gempa"
          ? signal.metric
          : signal.category === "cuaca"
            ? signal.metric.split(" · ")[0]
            : signal.title}
      </span>
    </div>
  )
}

function SignalPopup({ signal }: { signal: LiveSignal }) {
  return (
    <div className="w-[260px] max-w-full whitespace-normal break-words p-1.5 text-popover-foreground">
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-[10px] tracking-wide text-muted-foreground uppercase">
          <span
            className="size-2 rounded-full"
            style={{ backgroundColor: categoryColor[signal.category] }}
          />
          {categoryLabel[signal.category]}
        </span>
        <span className={`text-[10px] ${sevText[signal.severity]}`}>
          {severityLabel[signal.severity]}
        </span>
      </div>
      <p className="mt-1 text-sm font-medium">{signal.title}</p>
      <p className="mt-0.5 text-xs font-medium tabular-nums">{signal.metric}</p>
      <p className="mt-2 max-h-32 overflow-y-auto text-xs leading-relaxed text-muted-foreground">
        {signal.detail}
      </p>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-1 text-[10px] text-muted-foreground">
        <span>
          {signal.source} · {formatWib(signal.occurredAt)}
        </span>
        {signal.url ? (
          <a
            href={signal.url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 font-medium text-foreground/80 underline underline-offset-2 hover:text-foreground"
          >
            Buka sumber
            <ExternalLink className="size-2.5" />
          </a>
        ) : null}
      </div>
    </div>
  )
}

function AgentConsole({
  snapshot,
  filter,
  onFilter,
  onFocus,
  onRefresh,
  refreshing,
}: {
  snapshot: LiveSnapshot
  filter: CategoryFilter
  onFilter: (filter: CategoryFilter) => void
  onFocus: (signal: LiveSignal) => void
  onRefresh: () => void
  refreshing: boolean
}) {
  const [collapsed, setCollapsed] = useState(false)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState("")
  const [isSending, setIsSending] = useState(false)
  const [review, setReview] = useState<"idle" | "saving" | "saved" | "error">(
    "idle"
  )
  const chatEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ block: "end" })
  }, [messages])

  const counts = useMemo(() => {
    const result: Record<CategoryFilter, number> = {
      semua: snapshot.signals.length,
      gempa: 0,
      cuaca: 0,
      penerbangan: 0,
      pasar: 0,
      berita: 0,
      siber: 0,
    }
    for (const signal of snapshot.signals) result[signal.category] += 1
    return result
  }, [snapshot.signals])

  const feed = useMemo(() => {
    const list =
      filter === "semua"
        ? snapshot.signals
        : snapshot.signals.filter((signal) => signal.category === filter)
    return list.slice(0, 40)
  }, [snapshot.signals, filter])

  const sendMessage = async () => {
    const text = input.trim()
    if (!text || isSending) return

    const stamp = Date.now()
    setMessages((previous) => [...previous, { id: stamp, role: "human", text }])
    setInput("")
    setIsSending(true)

    try {
      const response = await fetch("/api/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          context: {
            filter,
            snapshotGeneratedAt: snapshot.generatedAt,
            sourcesOnline: snapshot.summary.sourcesOnline,
            sourcesTotal: snapshot.summary.sourcesTotal,
          },
        }),
      })
      const data = (await response.json()) as {
        reply?: string
        error?: string
        focusId?: string | null
      }
      if (response.ok && data.focusId) {
        const target = snapshot.signals.find(
          (signal) => signal.id === data.focusId
        )
        if (target) onFocus(target)
      }
      setMessages((previous) => [
        ...previous,
        {
          id: stamp + 1,
          role: "agent",
          text: response.ok
            ? (data.reply ?? "Tidak ada respons dari AI.")
            : (data.error ?? "Gagal menghubungi AI."),
        },
      ])
    } catch {
      setMessages((previous) => [
        ...previous,
        {
          id: stamp + 1,
          role: "agent",
          text: "Koneksi ke /api/agent gagal.",
        },
      ])
    } finally {
      setIsSending(false)
    }
  }

  const recordReview = async () => {
    setReview("saving")
    try {
      const response = await fetch("/api/audit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          actor: "Analis",
          kind: "human",
          action: "Meninjau snapshot live",
          detail:
            `Filter ${filter}; ${feed.length} sinyal ditampilkan; ` +
            `${snapshot.summary.sourcesOnline}/${snapshot.summary.sourcesTotal} sumber aktif; ` +
            `snapshot ${snapshot.generatedAt}.`,
        }),
      })
      setReview(response.ok ? "saved" : "error")
    } catch {
      setReview("error")
    }
  }

  if (collapsed) {
    return (
      <button
        type="button"
        onClick={() => setCollapsed(false)}
        aria-label="Buka panel agent"
        aria-expanded={false}
        title="Buka Trace AI"
        className="absolute top-3 left-3 z-20 flex items-center gap-2.5 rounded-full bg-[#121212]/95 py-2 pr-3.5 pl-2 shadow-lg ring-1 ring-white/10 backdrop-blur transition-colors hover:bg-[#1a1a1a] focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      >
        <span className="relative flex size-8 shrink-0 items-center justify-center rounded-full bg-white/[0.08]">
          <Bot className="size-3.5" />
          <span className="absolute -right-0.5 -bottom-0.5 size-2 rounded-full bg-emerald-400 ring-2 ring-[#121212]" />
        </span>
        <span className="flex flex-col items-start">
          <span className="text-[13px] leading-tight font-medium">Trace AI</span>
          <span className="text-[10px] leading-tight text-muted-foreground">
            Live · {snapshot.summary.sourcesOnline}/{snapshot.summary.sourcesTotal}{" "}
            sumber
          </span>
        </span>
      </button>
    )
  }

  return (
    <aside
      role="dialog"
      aria-label="Trace AI"
      className="absolute top-3 bottom-3 left-3 z-20 flex max-h-[calc(100svh-1.5rem)] w-[min(23rem,calc(100vw-1.5rem))] flex-col overflow-hidden rounded-xl bg-[#121212]/95 shadow-2xl ring-1 ring-white/10 backdrop-blur-md max-sm:right-3 max-sm:w-auto"
    >
      <header className="flex items-center justify-between gap-2 px-4 pt-4 pb-3">
        <div className="flex items-center gap-3">
          <span className="relative flex size-9 shrink-0 items-center justify-center rounded-full bg-white/[0.06]">
            <Bot className="size-[18px]" />
            <span className="absolute -right-0.5 -bottom-0.5 size-2 rounded-full bg-emerald-400 ring-2 ring-[#121212]" />
          </span>
          <div className="flex flex-col">
            <p className="text-base leading-none font-medium">Trace AI</p>
            <p className="mt-1 text-[11px] text-muted-foreground">
              Live · {snapshot.summary.sourcesOnline}/
              {snapshot.summary.sourcesTotal} sumber ·{" "}
              {formatWib(snapshot.generatedAt, {
                day: undefined,
                month: undefined,
              })}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setCollapsed(true)}
          aria-label="Perkecil panel agent"
          aria-expanded
          title="Perkecil panel"
          className="flex size-6 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-white/[0.06] hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset"
        >
          <ChevronLeft className="size-4" />
        </button>
      </header>

      <div className="flex flex-wrap gap-1.5 px-4">
        {(["semua", "gempa", "cuaca", "penerbangan", "pasar", "berita", "siber"] as const).map(
          (item) => {
            const active = item === filter
            return (
              <button
                key={item}
                type="button"
                onClick={() => onFilter(item)}
                aria-pressed={active}
                className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
                  active
                    ? "bg-white/90 text-black"
                    : "bg-white/[0.06] text-muted-foreground hover:text-foreground"
                }`}
              >
                {item === "semua" ? "Semua" : categoryLabel[item]}
                <span className="ml-1 tabular-nums opacity-60">
                  {counts[item]}
                </span>
              </button>
            )
          }
        )}
      </div>

      <div className="mx-4 mt-3 flex min-h-0 flex-[0_0_38%] flex-col overflow-hidden rounded-xl bg-white/[0.03]">
        <div className="flex items-center justify-between border-b border-white/5 px-3 py-2">
          <span className="text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
            Sinyal live
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onRefresh}
              title="Segarkan dari sumber"
              aria-label="Segarkan dari sumber"
              className="flex size-6 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-white/[0.06] hover:text-foreground"
            >
              <RefreshCw
                className={`size-3 ${refreshing ? "animate-spin" : ""}`}
              />
            </button>
            <button
              type="button"
              onClick={() => {
                const blob = new Blob(
                  [JSON.stringify(snapshot, null, 2)],
                  { type: "application/json" }
                )
                const url = URL.createObjectURL(blob)
                const anchor = document.createElement("a")
                anchor.href = url
                anchor.download = `traceorbit-live-${snapshot.generatedAt.slice(0, 19).replace(/[:T]/g, "-")}.json`
                anchor.click()
                URL.revokeObjectURL(url)
              }}
              title="Unduh snapshot JSON"
              aria-label="Unduh snapshot JSON"
              className="flex size-6 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-white/[0.06] hover:text-foreground"
            >
              <Download className="size-3" />
            </button>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto">
          {feed.length === 0 ? (
            <p className="px-3 py-6 text-center text-[11px] text-muted-foreground">
              Tidak ada sinyal untuk filter ini.
            </p>
          ) : (
            <ul className="flex flex-col">
              {feed.map((signal) => (
                <li key={signal.id}>
                  <button
                    type="button"
                    onClick={() => onFocus(signal)}
                    className="flex w-full flex-col gap-0.5 border-b border-white/5 px-3 py-2 text-left transition-colors last:border-b-0 hover:bg-white/[0.04]"
                  >
                    <span className="flex items-center gap-1.5">
                      <span
                        className={`size-1.5 shrink-0 rounded-full ${sevDot[signal.severity]}`}
                      />
                      <span className="truncate text-[11px] font-medium">
                        {signal.title}
                      </span>
                    </span>
                    <span className="flex items-center justify-between gap-2 pl-3 text-[10px] text-muted-foreground">
                      <span className="truncate">{signal.metric}</span>
                      <span className="shrink-0 tabular-nums">
                        {formatWib(signal.occurredAt, {
                          day: undefined,
                          month: undefined,
                        })}
                      </span>
                    </span>
                    <span className="truncate pl-3 text-[9px] text-muted-foreground/70">
                      {signal.source}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-white/5 px-3 py-1.5">
          <span className="text-[10px] text-muted-foreground">
            {snapshot.summary.signals} sinyal ·{" "}
            {snapshot.summary.medianLatencyMs ?? "—"} ms median
          </span>
          <button
            type="button"
            onClick={recordReview}
            disabled={review === "saving"}
            className="inline-flex items-center gap-1 text-[10px] font-medium text-foreground/80 underline underline-offset-2 hover:text-foreground disabled:opacity-50"
          >
            {review === "saved" ? (
              <>
                <Check className="size-3" />
                Tercatat di audit
              </>
            ) : review === "saving" ? (
              <>
                <LoaderCircle className="size-3 animate-spin" />
                Mencatat…
              </>
            ) : review === "error" ? (
              "Gagal mencatat"
            ) : (
              "Catat tinjauan"
            )}
          </button>
        </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-4 pt-3 pb-2">
        {messages.length === 0 ? (
          <div className="flex items-start gap-1.5">
            <span className="mt-1 flex size-6 shrink-0 items-center justify-center rounded-full bg-white/[0.06] text-muted-foreground">
              <Bot className="size-3.5" />
            </span>
            <div className="flex min-w-0 flex-col gap-2 rounded-xl rounded-tl-sm bg-white/[0.04] p-3">
              <p className="text-[13px] leading-relaxed text-muted-foreground">
                Saya membaca snapshot live di panel ini dan bisa menjelaskan
                dampaknya. Coba tanyakan gempa terbaru, cuaca Jakarta, kurs
                rupiah, atau kerentanan siber yang baru masuk katalog.
              </p>
              <p className="text-[10px] leading-relaxed text-muted-foreground/70">
                Jawaban hanya memakai data dari {snapshot.summary.sourcesOnline}{" "}
                sumber yang sedang aktif. Setiap pertanyaan dicatat di jejak
                audit.
              </p>
            </div>
          </div>
        ) : null}

        {messages.map((message) => {
          const human = message.role === "human"
          return (
            <div
              key={message.id}
              className={`flex items-start gap-1.5 ${human ? "flex-row-reverse" : ""}`}
            >
              <span
                className={`mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full ${
                  human
                    ? "bg-white/10 text-foreground"
                    : "bg-white/[0.06] text-muted-foreground"
                }`}
              >
                {human ? (
                  <UserRound className="size-3.5" />
                ) : (
                  <Bot className="size-3.5" />
                )}
              </span>
              <div
                className={`max-w-[85%] whitespace-pre-line break-words rounded-xl px-3 py-2 text-[13px] leading-relaxed ${
                  human
                    ? "rounded-tr-sm bg-white/10 text-foreground"
                    : "rounded-tl-sm bg-white/[0.04] text-muted-foreground"
                }`}
              >
                {message.text}
              </div>
            </div>
          )
        })}
        {isSending ? (
          <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
            <LoaderCircle className="size-3 animate-spin" />
            Trace AI membaca data live…
          </div>
        ) : null}
        <div ref={chatEndRef} />
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault()
          sendMessage()
        }}
        className="m-2.5 flex items-center gap-1.5 rounded-full bg-white/[0.06] py-0.5 pr-0.5 pl-3"
      >
        <input
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder="Tanya Trace AI…"
          aria-label="Pesan untuk agent"
          className="h-8 min-w-0 flex-1 bg-transparent text-[13px] outline-none placeholder:text-muted-foreground"
        />
        <Button
          type="submit"
          size="icon-sm"
          aria-label="Kirim pesan"
          disabled={!input.trim() || isSending}
          className="rounded-full"
        >
          <SendHorizontal />
        </Button>
      </form>
    </aside>
  )
}

function SourcesPanel({
  snapshot,
  open,
  onClose,
}: {
  snapshot: LiveSnapshot
  open: boolean
  onClose: () => void
}) {
  if (!open) return null

  return (
    <div className="absolute right-3 bottom-16 z-20 w-[min(24rem,calc(100vw-1.5rem))] overflow-hidden rounded-lg border border-border bg-background/95 shadow-xl backdrop-blur">
      <div className="flex items-center justify-between border-b border-border px-3 py-2">
        <div className="flex items-center gap-2">
          <Database className="size-3.5 text-muted-foreground" />
          <span className="text-[11px] font-medium">Sumber data</span>
          <Badge variant="outline" className="text-[10px]">
            {snapshot.summary.sourcesOnline}/{snapshot.summary.sourcesTotal}
          </Badge>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup daftar sumber"
          className="flex size-5 items-center justify-center rounded text-muted-foreground hover:bg-accent hover:text-foreground"
        >
          <X className="size-3" />
        </button>
      </div>
      <ul className="max-h-72 overflow-y-auto p-1.5">
        {snapshot.sources.map((source) => (
          <li
            key={source.id}
            className="flex flex-col gap-0.5 rounded-md px-1.5 py-1.5 hover:bg-accent/40"
          >
            <span className="flex items-center justify-between gap-2 text-[11px]">
              <span className="flex min-w-0 items-center gap-1.5">
                <span
                  className={`size-1.5 shrink-0 rounded-full ${
                    source.ok ? "bg-emerald-400" : "bg-red-400"
                  }`}
                />
                <a
                  href={source.url}
                  target="_blank"
                  rel="noreferrer"
                  className="truncate font-medium hover:underline"
                >
                  {source.name}
                </a>
              </span>
              <span className="shrink-0 text-[10px] text-muted-foreground tabular-nums">
                {source.latencyMs !== null ? `${source.latencyMs} ms` : "—"}
              </span>
            </span>
            <span className="pl-3 text-[10px] text-muted-foreground">
              {source.ok
                ? `${source.itemCount} item · ${source.note}`
                : (source.error ?? "Gagal memuat")}
            </span>
            {source.lastSuccessAt ? (
              <span className="pl-3 text-[9px] text-muted-foreground/70">
                Sukses terakhir {formatWib(source.lastSuccessAt)}
              </span>
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  )
}

export function ThreatNetwork({
  initialSnapshot,
}: {
  initialSnapshot: LiveSnapshot
}) {
  const mapRef = useRef<MapRef>(null)
  const revalidator = useRevalidator()
  const [snapshot, setSnapshot] = useState(initialSnapshot)
  const [filter, setFilter] = useState<CategoryFilter>("semua")
  const [showLinks, setShowLinks] = useState(true)
  const [showAllLabels, setShowAllLabels] = useState(false)
  const [criticalOnly, setCriticalOnly] = useState(false)
  const [query, setQuery] = useState("")
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [selectedConnection, setSelectedConnection] =
    useState<LiveConnection | null>(null)
  const [sourcesOpen, setSourcesOpen] = useState(false)
  const [autoRefresh, setAutoRefresh] = useState(true)
  const [intervalSeconds, setIntervalSeconds] = useState(60)

  useEffect(() => {
    setSnapshot(initialSnapshot)
  }, [initialSnapshot])

  useEffect(() => {
    if (!autoRefresh) return
    const timer = window.setInterval(() => {
      if (revalidator.state === "idle") revalidator.revalidate()
    }, intervalSeconds * 1000)
    return () => window.clearInterval(timer)
  }, [autoRefresh, intervalSeconds, revalidator])

  const refreshing = revalidator.state !== "idle"

  const refresh = () => {
    if (revalidator.state === "idle") revalidator.revalidate()
  }

  const filteredSignals = useMemo(() => {
    return snapshot.signals.filter((signal) => {
      if (filter !== "semua" && signal.category !== filter) return false
      if (
        criticalOnly &&
        signal.severity !== "critical" &&
        signal.severity !== "high"
      ) {
        return false
      }
      return true
    })
  }, [snapshot.signals, filter, criticalOnly])

  const mapSignals = useMemo(
    () => filteredSignals.filter(hasCoords),
    [filteredSignals]
  )

  const visibleConnectionIds = useMemo(
    () => new Set(mapSignals.map((signal) => signal.id)),
    [mapSignals]
  )

  const arcs = useMemo(() => {
    if (!showLinks) return []
    return snapshot.connections.filter((connection) =>
      visibleConnectionIds.has(connection.id.replace(/^(hub|city)-/, ""))
    )
  }, [snapshot.connections, visibleConnectionIds, showLinks])

  const selectedSignal =
    snapshot.signals.find((signal) => signal.id === selectedId) ?? null

  const searchResults = useMemo(() => {
    const term = query.trim().toLowerCase()
    if (!term) return []
    return snapshot.signals
      .filter((signal) =>
        `${signal.title} ${signal.metric} ${signal.source} ${signal.detail} ${categoryLabel[signal.category]}`
          .toLowerCase()
          .includes(term)
      )
      .slice(0, 6)
  }, [snapshot.signals, query])

  const focusSignal = (signal: LiveSignal) => {
    setSelectedId(signal.id)
    setSelectedConnection(null)
    if (signal.longitude !== null && signal.latitude !== null) {
      mapRef.current?.flyTo({
        center: [signal.longitude, signal.latitude],
        zoom: signal.category === "penerbangan" ? 8.5 : 9.5,
        duration: 900,
      })
    }
    setQuery("")
  }

  return (
    <div className="h-svh w-full">
      <div className="relative h-full w-full">
        <Map
          ref={mapRef}
          theme="dark"
          center={[118, -2.5]}
          zoom={4.2}
          className="h-full w-full"
        >
          {showLinks ? (
            <MapArc
              data={arcs as MapArcDatum[]}
              curvature={0.12}
              interactive
              onClick={(event) => {
                const arc = arcs.find((item) => item.id === event.arc.id)
                if (arc) setSelectedConnection(arc)
              }}
              paint={{
                "line-color": ["get", "color"],
                "line-width": [
                  "match",
                  ["get", "severity"],
                  "critical",
                  2.2,
                  "high",
                  1.7,
                  "medium",
                  1.2,
                  0.8,
                ],
                "line-opacity": 0.45,
              }}
              hoverPaint={{ "line-width": 2.6, "line-opacity": 0.9 }}
            />
          ) : null}

          {mapSignals.map((signal) => {
            const selected = selectedId === signal.id
            const labelVisible =
              showAllLabels ||
              selected ||
              signal.severity === "critical" ||
              signal.severity === "high"

            return (
              <MapMarker
                key={signal.id}
                longitude={signal.longitude}
                latitude={signal.latitude}
                onClick={() => setSelectedId(signal.id)}
              >
                <MarkerContent>
                  <MarkerDot
                    signal={signal}
                    selected={selected}
                    labelVisible={labelVisible}
                  />
                </MarkerContent>
                <MarkerTooltip>
                  {signal.title} · {signal.metric}
                </MarkerTooltip>
                <MarkerPopup>
                  <SignalPopup signal={signal} />
                </MarkerPopup>
              </MapMarker>
            )
          })}
        </Map>

        <div className="absolute top-2 right-2 z-10 flex flex-col overflow-hidden rounded-md border border-border bg-background shadow-sm [&>button:not(:last-child)]:border-b [&>button:not(:last-child)]:border-border">
          <button
            type="button"
            title="Perbesar (Zoom In)"
            aria-label="Perbesar"
            onClick={() => mapRef.current?.zoomIn({ duration: 300 })}
            className="flex size-8 items-center justify-center transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset"
          >
            <span className="text-sm font-medium">+</span>
          </button>
          <button
            type="button"
            title="Perkecil (Zoom Out)"
            aria-label="Perkecil"
            onClick={() => mapRef.current?.zoomOut({ duration: 300 })}
            className="flex size-8 items-center justify-center transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset"
          >
            <span className="text-sm font-medium">−</span>
          </button>
          <button
            type="button"
            title="Tampilan 3D (Pitch 45°)"
            aria-label="Tampilan 3D"
            onClick={() =>
              mapRef.current?.easeTo({
                pitch: mapRef.current.getPitch() > 10 ? 0 : 45,
                duration: 500,
              })
            }
            className="flex size-8 items-center justify-center text-[11px] font-medium transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset"
          >
            3D
          </button>
          <button
            type="button"
            title="Fokus Papua (Redzone)"
            aria-label="Fokus Papua"
            onClick={() =>
              mapRef.current?.flyTo({
                center: [138.5, -3.5],
                zoom: 6.2,
                duration: 800,
              })
            }
            className="flex size-8 items-center justify-center text-[10px] font-medium text-red-400 transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset"
          >
            RZ
          </button>
          <button
            type="button"
            title="Kembali ke Indonesia"
            aria-label="Kembali ke Indonesia"
            onClick={() =>
              mapRef.current?.flyTo({
                center: [118, -2.5],
                zoom: 4.2,
                bearing: 0,
                pitch: 0,
                duration: 700,
              })
            }
            className="flex size-8 items-center justify-center transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset"
          >
            <RotateCcw className="size-4" />
          </button>
          <button
            type="button"
            title="Fokus Jakarta"
            aria-label="Fokus Jakarta"
            onClick={() =>
              mapRef.current?.flyTo({
                center: [106.8456, -6.2088],
                zoom: 9.6,
                duration: 700,
              })
            }
            className="flex size-8 items-center justify-center transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset"
          >
            <CloudSun className="size-4" />
          </button>
          <button
            type="button"
            title={showLinks ? "Sembunyikan koneksi" : "Tampilkan koneksi"}
            aria-label={
              showLinks ? "Sembunyikan koneksi" : "Tampilkan koneksi"
            }
            aria-pressed={showLinks}
            onClick={() => setShowLinks((value) => !value)}
            className={`flex size-8 items-center justify-center transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset ${
              showLinks ? "bg-accent text-foreground" : "text-muted-foreground"
            }`}
          >
            <Radio className="size-4" />
          </button>
          <button
            type="button"
            title={showAllLabels ? "Sembunyikan label" : "Tampilkan semua label"}
            aria-label={
              showAllLabels ? "Sembunyikan label" : "Tampilkan semua label"
            }
            aria-pressed={showAllLabels}
            onClick={() => setShowAllLabels((value) => !value)}
            className={`flex size-8 items-center justify-center transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset ${
              showAllLabels ? "bg-accent text-foreground" : "text-muted-foreground"
            }`}
          >
            <Tags className="size-4" />
          </button>
          <button
            type="button"
            title={
              criticalOnly ? "Tampilkan semua risiko" : "Fokus risiko tinggi"
            }
            aria-label={
              criticalOnly ? "Tampilkan semua risiko" : "Fokus risiko tinggi"
            }
            aria-pressed={criticalOnly}
            onClick={() => setCriticalOnly((value) => !value)}
            className={`flex size-8 items-center justify-center transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset ${
              criticalOnly ? "bg-accent text-foreground" : "text-muted-foreground"
            }`}
          >
            <TriangleAlert className="size-4" />
          </button>
        </div>

        <div className="absolute top-2 right-12 z-20 w-44 sm:w-56">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Cari sinyal, sumber, wilayah…"
              aria-label="Cari sinyal live"
              className="h-8 w-full rounded-md border border-border bg-background pr-2 pl-7 text-xs shadow-sm outline-none focus:ring-2 focus:ring-ring/50"
            />
          </div>
          {searchResults.length > 0 ? (
            <div className="mt-1 overflow-hidden rounded-md border border-border bg-background shadow-md">
              {searchResults.map((signal) => (
                <button
                  key={signal.id}
                  type="button"
                  onClick={() => focusSignal(signal)}
                  className="flex w-full items-center justify-between gap-2 px-2 py-1.5 text-left text-xs transition-colors hover:bg-accent"
                >
                  <span className="truncate">{signal.title}</span>
                  <span className="shrink-0 text-[9px] text-muted-foreground">
                    {categoryLabel[signal.category]}
                  </span>
                </button>
              ))}
            </div>
          ) : null}
        </div>

        {selectedSignal ? (
          <div className="absolute bottom-16 left-1/2 z-10 w-[min(22rem,calc(100%-2rem))] -translate-x-1/2 rounded-md border border-border bg-background/95 px-3 py-2.5 shadow-md backdrop-blur-sm">
            <div className="flex items-start justify-between gap-2">
              <span className="flex items-center gap-1.5 text-[10px] tracking-wide text-muted-foreground uppercase">
                <span
                  className="size-2 rounded-full"
                  style={{
                    backgroundColor: categoryColor[selectedSignal.category],
                  }}
                />
                {categoryLabel[selectedSignal.category]} ·{" "}
                {severityLabel[selectedSignal.severity]}
              </span>
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                aria-label="Tutup detail sinyal"
                className="-mt-0.5 -mr-1 flex size-5 items-center justify-center rounded text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              >
                <X className="size-3" />
              </button>
            </div>
            <p className="mt-1 text-xs font-medium">{selectedSignal.title}</p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              {selectedSignal.metric} · {selectedSignal.source} ·{" "}
              {formatWib(selectedSignal.occurredAt)}
            </p>
            <p className="mt-1 line-clamp-2 text-[11px] text-muted-foreground">
              {selectedSignal.detail}
            </p>
          </div>
        ) : null}

        {selectedConnection ? (
          <div className="absolute bottom-16 left-1/2 z-10 w-[min(20rem,calc(100%-2rem))] -translate-x-1/2 rounded-md border border-border bg-background/95 px-3 py-2 shadow-md backdrop-blur-sm">
            <div className="flex items-start justify-between gap-2">
              <span className="flex items-center gap-1.5 text-[10px] tracking-wide text-muted-foreground uppercase">
                <span
                  className="size-2 rounded-full"
                  style={{ backgroundColor: selectedConnection.color }}
                />
                Relasi spasial
              </span>
              <button
                type="button"
                onClick={() => setSelectedConnection(null)}
                aria-label="Tutup detail relasi"
                className="-mt-0.5 -mr-1 flex size-5 items-center justify-center rounded text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              >
                <X className="size-3" />
              </button>
            </div>
            <p className="mt-1 text-xs font-medium">
              {selectedConnection.label}
            </p>
            <p className="mt-0.5 text-[10px] text-muted-foreground">
              Dihitung dari koordinat sinyal live, bukan asumsi rute.
            </p>
          </div>
        ) : null}

        <div className="absolute right-14 bottom-2 z-10 flex w-[calc(100%-8rem)] max-w-md flex-col gap-1.5 rounded-md border border-border bg-background/90 px-3 py-2 shadow-sm backdrop-blur-sm">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px]">
            <span className="flex items-center gap-1 font-medium">
              <span className="relative flex size-1.5">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex size-1.5 rounded-full bg-emerald-400" />
              </span>
              LIVE
            </span>
            <span className="text-muted-foreground">
              {formatWib(snapshot.generatedAt, { second: "2-digit" })}
            </span>
            <span className="text-muted-foreground">
              · {snapshot.summary.sourcesOnline}/
              {snapshot.summary.sourcesTotal} sumber
            </span>
            <span className="text-muted-foreground">
              · {snapshot.summary.signals} sinyal
            </span>
            {snapshot.summary.critical > 0 ? (
              <span className="text-amber-400">
                · {snapshot.summary.critical} risiko tinggi
              </span>
            ) : null}
          </div>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <label
                htmlFor="refresh-interval"
                className="text-[9px] text-muted-foreground"
              >
                Auto
              </label>
              <select
                id="refresh-interval"
                value={autoRefresh ? String(intervalSeconds) : "off"}
                onChange={(event) => {
                  const value = event.target.value
                  if (value === "off") {
                    setAutoRefresh(false)
                    return
                  }
                  setAutoRefresh(true)
                  setIntervalSeconds(Number(value))
                }}
                className="h-5 rounded border border-border bg-background px-1 text-[10px] text-foreground outline-none"
              >
                <option value="30">30 dtk</option>
                <option value="60">60 dtk</option>
                <option value="120">2 mnt</option>
                <option value="off">Mati</option>
              </select>
              <button
                type="button"
                onClick={refresh}
                disabled={refreshing}
                className="inline-flex items-center gap-1 text-[10px] text-muted-foreground transition-colors hover:text-foreground disabled:opacity-50"
              >
                <RefreshCw
                  className={`size-3 ${refreshing ? "animate-spin" : ""}`}
                />
                {refreshing ? "Memuat" : "Segarkan"}
              </button>
            </div>
            <button
              type="button"
              onClick={() => setSourcesOpen((value) => !value)}
              aria-expanded={sourcesOpen}
              className="inline-flex items-center gap-1 text-[10px] text-muted-foreground transition-colors hover:text-foreground"
            >
              <Database className="size-3" />
              Sumber
            </button>
          </div>
          <p className="truncate text-[9px] text-muted-foreground">
            BMKG · Open-Meteo · OpenSky · Frankfurter/ECB · CISA KEV · RSS
            Antara/CNBC/Tempo
          </p>
        </div>

        <SourcesPanel
          snapshot={snapshot}
          open={sourcesOpen}
          onClose={() => setSourcesOpen(false)}
        />

        <AgentConsole
          snapshot={snapshot}
          filter={filter}
          onFilter={(value) => {
            setFilter(value)
            setSelectedId(null)
          }}
          onFocus={focusSignal}
          onRefresh={refresh}
          refreshing={refreshing}
        />
      </div>
    </div>
  )
}
