import { useEffect, useMemo, useState } from "react"
import { useNavigate } from "react-router"
import { Bot, ChevronLeft } from "lucide-react"

import { AgentFilters, SignalFeed } from "~/components/dashboard/agent-feed"
import { ChatThread } from "~/components/dashboard/agent-chat"
import { formatAgentReply } from "~/lib/agent-reply"
import { useIsMobile } from "~/hooks/use-mobile"
import { Badge } from "~/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/components/ui/tabs"
import { Button } from "~/components/ui/button"
import type { ConnectionMapData } from "~/components/dashboard/connection-map"
import type { AgentEvidence } from "~/lib/evidence-types"
import type { AgentMapFocus } from "~/lib/map-focus"
import type { RedZonePlanData } from "~/lib/red-zones"
import type {
  AgentRecommendation,
  AgentToolTrace,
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
  onMapFocus,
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
  onMapFocus?: (focus: AgentMapFocus) => void
  onRefresh: () => void
  refreshing: boolean
}) {
  const [collapsed, setCollapsed] = useState(false)
  const isMobile = useIsMobile()
  const navigate = useNavigate()
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState("")
  const [isSending, setIsSending] = useState(false)
  const [review, setReview] = useState<"idle" | "saving" | "saved" | "error">(
    "idle"
  )

  useEffect(() => {
    if (isMobile) setCollapsed(true)
  }, [isMobile])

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

  const handleAuthLoss = (status: number) => {
    if (status === 401) navigate("/login")
  }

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
      handleAuthLoss(response.status)
      const data = (await response.json()) as {
        reply?: string
        error?: string
        focusId?: string | null
        mapFocus?: AgentMapFocus | null
        recommendations?: string[]
        connectionMap?: ConnectionMapData | null
        redZones?: RedZonePlanData | null
        evidence?: AgentEvidence | null
        news?: LiveSignal[]
        newsQuery?: string | null
        toolTrace?: AgentToolTrace[]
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
      const toolTrace: AgentToolTrace[] =
        response.ok && Array.isArray(data.toolTrace)
          ? data.toolTrace
              .filter(
                (item): item is AgentToolTrace =>
                  typeof item === "object" &&
                  item !== null &&
                  typeof (item as AgentToolTrace).tool === "string" &&
                  ((item as AgentToolTrace).status === "ok" ||
                    (item as AgentToolTrace).status === "error")
              )
              .map((item) => ({
                tool: item.tool.slice(0, 80),
                args:
                  typeof item.args === "object" && item.args !== null
                    ? item.args
                    : {},
                status: item.status,
                summary: String(item.summary ?? "").slice(0, 300),
                durationMs: Number.isFinite(item.durationMs)
                  ? item.durationMs
                  : 0,
              }))
          : []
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
      if (
        response.ok &&
        data.mapFocus &&
        Array.isArray(data.mapFocus.center) &&
        onMapFocus
      ) {
        onMapFocus(data.mapFocus)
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
            ? formatAgentReply(data.reply ?? "")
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
          toolTrace:
            response.ok && toolTrace.length > 0 ? toolTrace : undefined,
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
      handleAuthLoss(response.status)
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
      const response = await fetch("/api/audit", {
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
      handleAuthLoss(response.status)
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
      handleAuthLoss(response.status)
      setReview(response.ok ? "saved" : "error")
    } catch {
      setReview("error")
    }
  }

  if (collapsed) {
    return (
      <div className="absolute top-3 left-3 z-20 md:relative md:top-auto md:left-auto md:z-10 md:flex md:h-full md:w-14 md:shrink-0 md:flex-col md:items-center md:border-r md:border-border md:bg-background md:p-2">
        <Button
          type="button"
          variant="outline"
          onClick={() => setCollapsed(false)}
          aria-label="Buka panel agent"
          aria-expanded={false}
          title="Buka Trace AI"
          className="flex h-auto items-center gap-2 rounded-md border-border bg-background px-2.5 py-2 shadow-sm hover:bg-accent md:size-10 md:justify-center md:p-0"
        >
          <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
            <Bot className="size-3.5" />
          </span>
          <span className="flex flex-col items-start gap-0.5 md:hidden">
            <span className="text-xs leading-none font-medium">Trace AI</span>
            <Badge
              variant="secondary"
              className="h-4 px-1.5 text-[10px] text-muted-foreground"
            >
              Live · {snapshot.summary.sourcesOnline}/
              {snapshot.summary.sourcesTotal} sumber
            </Badge>
          </span>
        </Button>
      </div>
    )
  }

  return (
    <aside
      role="dialog"
      aria-label="Trace AI"
      className="relative z-10 flex h-full w-[clamp(18rem,30vw,26rem)] shrink-0 flex-col overflow-hidden border-r border-border bg-background max-md:fixed max-md:inset-0 max-md:z-50 max-md:h-dvh max-md:w-full max-md:border-r-0"
    >
      <header className="flex items-center justify-between gap-2 px-4 pt-4 pb-3">
        <div className="flex items-center gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
            <Bot className="size-[18px]" />
          </span>
          <div className="flex flex-col gap-1">
            <p className="text-base leading-none font-medium">Trace AI</p>
            <div className="flex items-center gap-1.5">
              <Badge
                variant="secondary"
                className="h-4 px-1.5 text-[10px] text-muted-foreground"
              >
                Live · {snapshot.summary.sourcesOnline}/
                {snapshot.summary.sourcesTotal} sumber
              </Badge>
              <span className="text-[11px] text-muted-foreground">
                {formatWib(snapshot.generatedAt, {
                  day: undefined,
                  month: undefined,
                })}
              </span>
            </div>
          </div>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          onClick={() => setCollapsed(true)}
          aria-label="Perkecil panel agent"
          aria-expanded
          title="Perkecil panel"
          className="shrink-0 text-muted-foreground"
        >
          <ChevronLeft className="size-4" />
        </Button>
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
