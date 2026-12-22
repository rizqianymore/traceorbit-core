import { useMemo, useState } from "react"
import { Bot, ChevronLeft } from "lucide-react"

import { AgentFilters, SignalFeed } from "~/components/dashboard/agent-feed"
import { ChatThread } from "~/components/dashboard/agent-chat"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/components/ui/tabs"
import type { ConnectionMapData } from "~/components/dashboard/connection-map"
import type { AgentEvidence } from "~/lib/evidence-types"
import type { RedZonePlanData } from "~/lib/red-zones"
import type {
  AgentRecommendation,
  CategoryFilter,
  ChatMessage,
  RecommendationDecision,
} from "~/components/dashboard/dashboard-types"
import {
  categoryLabel,
  formatWib,
  type LiveSignal,
  type LiveSnapshot,
} from "~/lib/live-types"

export function AgentConsole({
  snapshot,
  filter,
  onFilter,
  onFocus,
  onNewsResults,
  onRedZones,
  onOverlays,
  onRefresh,
  refreshing,
}: {
  snapshot: LiveSnapshot
  filter: CategoryFilter
  onFilter: (filter: CategoryFilter) => void
  onFocus: (signal: LiveSignal) => void
  onNewsResults: (payload: {
    query: string
    news: LiveSignal[]
    focusId: string | null
  }) => void
  onRedZones: (plan: RedZonePlanData) => void
  onOverlays?: (overlays: Array<any>) => void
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

  const sendMessage = async (override?: string) => {
    const text = (override ?? input).trim()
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
        recommendations?: string[]
        connectionMap?: ConnectionMapData | null
        redZones?: RedZonePlanData | null
        evidence?: AgentEvidence | null
        news?: LiveSignal[]
        newsQuery?: string | null
      }
      const recommendations: AgentRecommendation[] = Array.isArray(
        data.recommendations
      )
        ? data.recommendations
            .filter((item): item is string => typeof item === "string")
            .map((item) => ({ text: item, decision: "pending" as const }))
        : []
      const connectionMap =
        data.connectionMap &&
        Array.isArray(data.connectionMap.nodes) &&
        Array.isArray(data.connectionMap.edges)
          ? data.connectionMap
          : null
      if (response.ok && Array.isArray(data.news) && data.newsQuery) {
        onNewsResults({
          query: data.newsQuery,
          news: data.news,
          focusId: data.focusId ?? null,
        })
      }
      if (
        response.ok &&
        data.redZones &&
        Array.isArray(data.redZones.zones) &&
        data.redZones.features?.type === "FeatureCollection"
      ) {
        onRedZones(data.redZones)
      }
      if (response.ok && Array.isArray((data as any).overlays) && onOverlays) {
        onOverlays((data as any).overlays)
      }
      if (response.ok && data.focusId) {
        const target = snapshot.signals.find(
          (signal) => signal.id === data.focusId
        )
        if (target) {
          onFocus(target)
        } else {
          const newsTarget = data.news?.find(
            (signal) => signal.id === data.focusId
          )
          if (newsTarget) onFocus(newsTarget)
        }
      }
      setMessages((previous) => [
        ...previous,
        {
          id: stamp + 1,
          role: "agent",
          text: response.ok
            ? (data.reply ?? "Tidak ada respons dari AI.")
            : (data.error ?? "Gagal menghubungi AI."),
          question: text,
          evidence:
            response.ok &&
            data.evidence &&
            typeof data.evidence === "object" &&
            data.evidence.confidence
              ? data.evidence
              : null,
          recommendations,
          connectionMap: response.ok ? connectionMap : null,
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

  const submitFeedback = async (
    messageId: number,
    verdict: "up" | "down",
    correction: string
  ) => {
    const target = messages.find((message) => message.id === messageId)
    if (!target) return
    setMessages((previous) =>
      previous.map((message) =>
        message.id === messageId
          ? {
              ...message,
              feedback: { verdict, correction, state: "sending" },
            }
          : message
      )
    )
    try {
      const response = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          verdict,
          question: target.question ?? "",
          reply: target.text,
          correction,
          actor: "Analis",
        }),
      })
      setMessages((previous) =>
        previous.map((message) =>
          message.id === messageId
            ? {
                ...message,
                feedback: {
                  verdict,
                  correction,
                  state: response.ok ? "saved" : "error",
                },
              }
            : message
        )
      )
    } catch {
      setMessages((previous) =>
        previous.map((message) =>
          message.id === messageId
            ? {
                ...message,
                feedback: { verdict, correction, state: "error" },
              }
            : message
        )
      )
    }
  }

  const decideRecommendation = async (
    messageId: number,
    index: number,
    decision: RecommendationDecision
  ) => {
    let target: string | null = null
    setMessages((previous) =>
      previous.map((message) => {
        if (message.id !== messageId || !message.recommendations) return message
        const next = message.recommendations.map((item, itemIndex) => {
          if (itemIndex !== index) return item
          target = item.text
          return { ...item, decision }
        })
        return { ...message, recommendations: next }
      })
    )
    if (!target) return
    try {
      await fetch("/api/audit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          actor: "Analis",
          kind: "human",
          action:
            decision === "approved"
              ? "Menyetujui rekomendasi agent"
              : "Menolak rekomendasi agent",
          detail: target,
        }),
      })
    } catch {}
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
          <span className="text-[13px] leading-tight font-medium">
            Trace AI
          </span>
          <span className="text-[10px] leading-tight text-muted-foreground">
            Live · {snapshot.summary.sourcesOnline}/
            {snapshot.summary.sourcesTotal} sumber
          </span>
        </span>
      </button>
    )
  }

  return (
    <aside
      role="dialog"
      aria-label="Trace AI"
      className="absolute inset-y-0 left-0 z-20 flex h-full w-[min(26rem,100vw)] flex-col overflow-hidden border-r border-border bg-[#121212]/95 backdrop-blur-md max-sm:w-full"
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

      <Tabs defaultValue="chat" className="flex min-h-0 flex-1 flex-col">
        <div className="px-4 pt-3">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="chat">Chat AI</TabsTrigger>
            <TabsTrigger value="sinyal">
              Sinyal live ({feed.length})
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="chat" className="flex min-h-0 flex-1 flex-col">
          <ChatThread
            messages={messages}
            input={input}
            isSending={isSending}
            sourcesOnline={snapshot.summary.sourcesOnline}
            onInputChange={setInput}
            onSubmit={() => sendMessage()}
            onQuickPrompt={(text) => sendMessage(text)}
            onDecideRecommendation={decideRecommendation}
            onFeedback={submitFeedback}
          />
        </TabsContent>

        <TabsContent value="sinyal" className="flex min-h-0 flex-1 flex-col">
          <AgentFilters counts={counts} filter={filter} onFilter={onFilter} />
          <SignalFeed
            snapshot={snapshot}
            feed={feed}
            review={review}
            onFocus={onFocus}
            onRefresh={onRefresh}
            onReview={recordReview}
            refreshing={refreshing}
          />
        </TabsContent>
      </Tabs>
    </aside>
  )
}
