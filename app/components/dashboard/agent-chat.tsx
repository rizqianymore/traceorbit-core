import { useState } from "react"
import {
  Bot,
  Check,
  ChevronDown,
  CircleCheck,
  CircleDot,
  Circle,
  CircleX,
  ListChecks,
  ListTodo,
  LoaderCircle,
  SendHorizontal,
  ShieldCheck,
  ThumbsDown,
  ThumbsUp,
  TriangleAlert,
  UserRound,
  Wrench,
  X,
} from "lucide-react"

import {
  Trace,
  TraceCollapsible,
  TraceCollapsibleContent,
  TraceCollapsibleTrigger,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from "~/components/ui/trace"

import {
  Message,
  MessageAction,
  MessageActions,
  MessageContent,
  MessageResponse,
} from "~/components/ai-elements/message"
import {
  ChainOfThought,
  ChainOfThoughtContent,
  ChainOfThoughtHeader,
  ChainOfThoughtStep,
} from "~/components/ai-elements/chain-of-thought"
import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from "~/components/ai-elements/conversation"
import { Badge } from "~/components/ui/badge"
import { Button } from "~/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "~/components/ui/empty"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupText,
  InputGroupTextarea,
} from "~/components/ui/input-group"
import { Separator } from "~/components/ui/separator"
import { Textarea } from "~/components/ui/textarea"
import { formatAgentReply } from "~/lib/agent-reply"
import { ConnectionMap } from "~/components/dashboard/connection-map"
import type {
  AgentToolTrace,
  ChatMessage,
  RecommendationDecision,
} from "~/components/dashboard/dashboard-types"
import type { AgentEvidence } from "~/lib/evidence-types"

function EvidenceBox({ evidence }: { evidence: AgentEvidence }) {
  const [open, setOpen] = useState(false)
  const tone =
    evidence.confidence.level === "tinggi"
      ? "border-emerald-400/30 bg-emerald-500/10 text-emerald-200"
      : evidence.confidence.level === "sedang"
        ? "border-amber-400/30 bg-amber-500/10 text-amber-200"
        : "border-red-400/30 bg-red-500/10 text-red-200"

  const formatTime = (iso: string | null) =>
    iso
      ? new Intl.DateTimeFormat("id-ID", {
          timeZone: "Asia/Jakarta",
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        }).format(new Date(iso)) + " WIB"
      : "-"

  return (
    <div className="border-b border-border/60 bg-muted/25">
      <div className="flex flex-wrap items-center gap-2 px-3.5 py-2">
        <Badge variant="outline" className={`font-medium ${tone}`}>
          <ShieldCheck />
          {evidence.confidence.label}
        </Badge>
        <span className="text-xs text-muted-foreground tabular-nums">
          skor {evidence.confidence.score}/100
        </span>
        <span className="text-xs text-muted-foreground">
          · {evidence.sources.liveOnline}/{evidence.sources.liveTotal} sumber
          live
        </span>
        <Button
          type="button"
          variant="ghost"
          size="xs"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          className="ml-auto text-xs text-muted-foreground"
        >
          {open ? "Tutup dasar analisis" : "Dasar analisis"}
        </Button>
      </div>

      {open ? (
        <div className="flex flex-col gap-2.5 px-3.5 pb-3">
          <p className="text-xs leading-relaxed text-muted-foreground">
            {evidence.confidence.summary}
          </p>
          <dl className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
            {evidence.facts.map((fact) => (
              <div
                key={fact.label}
                className="flex flex-col gap-0.5 rounded-md bg-muted/50 px-2.5 py-2"
              >
                <dt className="text-[11px] text-muted-foreground">
                  {fact.label}
                </dt>
                <dd className="text-xs leading-snug font-medium text-foreground/90">
                  {fact.value}
                </dd>
                <dd className="text-[11px] leading-snug text-muted-foreground/80">
                  {fact.source}
                </dd>
              </div>
            ))}
          </dl>
          {evidence.topicClusters.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {evidence.topicClusters.map((cluster) => (
                <Badge key={cluster.topic} variant="secondary">
                  {cluster.label} · {cluster.mediaCount} media
                </Badge>
              ))}
            </div>
          ) : null}
          {evidence.warnings.length > 0 ? (
            <ul className="flex flex-col gap-1">
              {evidence.warnings.map((warning, index) => (
                <li
                  key={index}
                  className="flex items-start gap-1.5 text-xs leading-relaxed text-amber-200/90"
                >
                  <TriangleAlert className="mt-0.5 size-3 shrink-0" />
                  <span>{warning}</span>
                </li>
              ))}
            </ul>
          ) : null}
          <p className="text-[11px] text-muted-foreground">
            Snapshot live {formatTime(evidence.snapshotAt)} · ekonomi{" "}
            {formatTime(evidence.economyAt)} · {evidence.sources.newsOnline}/
            {evidence.sources.newsTotal} kanal berita ekonomi
          </p>
        </div>
      ) : null}
    </div>
  )
}

function ToolTraceBox({ trace }: { trace: AgentToolTrace[] }) {
  const [open, setOpen] = useState(false)
  const ok = trace.filter((item) => item.status === "ok").length
  const totalMs = trace.reduce((sum, item) => sum + item.durationMs, 0)

  return (
    <div className="rounded-md border border-border/60 bg-muted/25">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-label="Buka detail panggilan tool"
        className="flex w-full items-center gap-2 px-3 py-2 text-xs text-muted-foreground transition-colors hover:text-foreground"
      >
        <Wrench className="size-3.5 shrink-0" />
        <span className="font-medium text-foreground/90">
          {trace.length} panggilan tool
        </span>
        <span className="tabular-nums">
          · {ok}/{trace.length} berhasil · {totalMs} ms
        </span>
        <ChevronDown
          className={`ml-auto size-3.5 shrink-0 transition-transform ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>
      {open ? (
        <ul className="flex flex-col gap-2.5 border-t border-border/60 px-3 py-2.5">
          {trace.map((item, index) => (
            <li key={`${item.tool}-${index}`} className="flex flex-col gap-0.5">
              <div className="flex items-center gap-2">
                {item.status === "ok" ? (
                  <CircleCheck className="size-3.5 shrink-0 text-emerald-400" />
                ) : (
                  <CircleX className="size-3.5 shrink-0 text-destructive" />
                )}
                <span className="font-mono text-xs font-medium">
                  {item.tool}
                </span>
                <span className="ml-auto text-[11px] text-muted-foreground tabular-nums">
                  {item.durationMs} ms
                </span>
              </div>
              <p className="pl-5 text-xs leading-snug text-muted-foreground">
                {item.summary}
              </p>
              {Object.keys(item.args).length > 0 ? (
                <p className="pl-5 font-mono text-[11px] leading-snug break-all text-muted-foreground/80">
                  {JSON.stringify(item.args)}
                </p>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}

function FeedbackControls({
  message,
  onFeedback,
}: {
  message: ChatMessage
  onFeedback: (
    messageId: number,
    verdict: "up" | "down",
    correction: string
  ) => void
}) {
  const [open, setOpen] = useState(false)
  const [correction, setCorrection] = useState("")
  const feedback = message.feedback
  const saved = feedback?.state === "saved"
  const sending = feedback?.state === "sending"

  return (
    <div className="mt-3 flex flex-col gap-2 border-t border-border/60 pt-2.5">
      <div className="flex items-center gap-2">
        <MessageActions>
          <MessageAction
            tooltip="Jawaban akurat"
            label="Nilai jawaban akurat"
            size="icon-xs"
            disabled={sending || saved}
            onClick={() => onFeedback(message.id, "up", "")}
            className={
              feedback?.verdict === "up"
                ? "bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/20"
                : "text-muted-foreground hover:text-foreground"
            }
          >
            <ThumbsUp className="size-3" />
          </MessageAction>
          <MessageAction
            tooltip="Jawaban perlu koreksi"
            label="Nilai jawaban perlu koreksi"
            size="icon-xs"
            disabled={sending || saved}
            onClick={() => setOpen((value) => !value)}
            className={
              feedback?.verdict === "down"
                ? "bg-amber-500/15 text-amber-300 hover:bg-amber-500/20"
                : "text-muted-foreground hover:text-foreground"
            }
          >
            <ThumbsDown className="size-3" />
          </MessageAction>
        </MessageActions>
        {saved ? (
          <span className="text-xs text-muted-foreground">
            {feedback?.verdict === "up"
              ? "Dinilai akurat"
              : "Koreksi tersimpan"}
          </span>
        ) : feedback?.state === "error" ? (
          <span className="text-xs text-destructive">
            Gagal menyimpan penilaian
          </span>
        ) : null}
      </div>
      {open && !saved ? (
        <form
          onSubmit={(event) => {
            event.preventDefault()
            if (!correction.trim() || sending) return
            onFeedback(message.id, "down", correction.trim())
            setOpen(false)
          }}
          className="flex flex-col gap-2 rounded-md bg-muted/40 p-2.5"
        >
          <Textarea
            value={correction}
            onChange={(event) => setCorrection(event.target.value)}
            placeholder="Tulis koreksi: data/angka yang benar atau bagian yang keliru…"
            aria-label="Koreksi jawaban AI"
            rows={2}
            className="min-h-16 resize-none text-xs"
          />
          <div className="flex justify-end gap-1.5">
            <Button
              type="button"
              variant="ghost"
              size="xs"
              onClick={() => setOpen(false)}
            >
              Batal
            </Button>
            <Button
              type="submit"
              size="xs"
              disabled={!correction.trim() || sending}
            >
              Kirim koreksi
            </Button>
          </div>
        </form>
      ) : null}
    </div>
  )
}

function Recommendations({
  message,
  onDecide,
}: {
  message: ChatMessage
  onDecide: (
    messageId: number,
    index: number,
    decision: RecommendationDecision
  ) => void
}) {
  if (!message.recommendations || message.recommendations.length === 0) {
    return null
  }

  return (
    <div className="mt-3 flex flex-col gap-2 rounded-md bg-muted/40 p-2.5">
      <p className="text-xs text-muted-foreground">
        Rekomendasi agent · menunggu keputusan manusia
      </p>
      {message.recommendations.map((item, index) => (
        <div
          key={`${message.id}-${index}`}
          className="flex items-start gap-2 text-xs"
        >
          <span className="mt-0.5 min-w-0 flex-1 leading-snug">
            {item.text}
          </span>
          {item.decision === "pending" ? (
            <MessageActions className="shrink-0">
              <MessageAction
                tooltip="Setujui rekomendasi"
                label="Setujui rekomendasi"
                size="icon-xs"
                onClick={() => onDecide(message.id, index, "approved")}
                className="bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/20"
              >
                <Check className="size-3" />
              </MessageAction>
              <MessageAction
                tooltip="Tolak rekomendasi"
                label="Tolak rekomendasi"
                size="icon-xs"
                onClick={() => onDecide(message.id, index, "rejected")}
                className="text-muted-foreground hover:text-foreground"
              >
                <X className="size-3" />
              </MessageAction>
            </MessageActions>
          ) : (
            <Badge
              variant={item.decision === "approved" ? "secondary" : "outline"}
              className={
                item.decision === "approved"
                  ? "text-emerald-300"
                  : "text-muted-foreground"
              }
            >
              {item.decision === "approved" ? "Disetujui" : "Ditolak"}
            </Badge>
          )}
        </div>
      ))}
    </div>
  )
}

const QUICK_PROMPTS = [
  "Analisis IHSG dan kurs USD/IDR hari ini",
  "Apa berita ekonomi terbaru hari ini?",
  "Ringkas risiko banjir di Indonesia",
  "Buat peta koneksi dampak banjir ke ekonomi",
]

export function ChatThread({
  messages,
  input,
  isSending,
  onInputChange,
  onSubmit,
  onQuickPrompt,
  onDecideRecommendation,
  onFeedback,
}: {
  messages: ChatMessage[]
  input: string
  isSending: boolean
  sourcesOnline: number
  onInputChange: (value: string) => void
  onSubmit: () => void
  onQuickPrompt: (text: string) => void
  onDecideRecommendation: (
    messageId: number,
    index: number,
    decision: RecommendationDecision
  ) => void
  onFeedback: (
    messageId: number,
    verdict: "up" | "down",
    correction: string
  ) => void
}) {
  return (
    <>
      <Conversation className="min-h-0 flex-1">
        <ConversationContent className="gap-4 px-4 py-4">
          {messages.length === 0 ? (
            <Empty className="border-0 p-2">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <Bot />
                </EmptyMedia>
                <EmptyTitle>Trace AI siap menganalisis data live</EmptyTitle>
                <EmptyDescription>
                  Tanyakan pasar, kurs rupiah, berita ekonomi, atau kondisi
                  wilayah di peta. Agent mengusulkan, Anda yang memutuskan.
                </EmptyDescription>
              </EmptyHeader>
              <EmptyContent>
                <div className="flex flex-wrap justify-center gap-1.5">
                  {QUICK_PROMPTS.map((prompt) => (
                    <Button
                      key={prompt}
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={isSending}
                      onClick={() => onQuickPrompt(prompt)}
                      className="h-auto max-w-full py-1.5 text-left text-xs whitespace-normal"
                    >
                      {prompt}
                    </Button>
                  ))}
                </div>
              </EmptyContent>
            </Empty>
          ) : null}

          {messages.map((message) => {
            const from = message.role === "human" ? "user" : "assistant"

            if (message.role === "human") {
              return (
                <Message key={message.id} from={from}>
                  <MessageContent>
                    <span className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                      <UserRound className="size-3" />
                      Anda
                    </span>
                    <p className="whitespace-pre-line">{message.text}</p>
                  </MessageContent>
                </Message>
              )
            }

            return (
              <Message key={message.id} from={from} className="max-w-full">
                <div className="flex w-full items-start gap-2.5">
                  <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
                    <Bot className="size-3.5" />
                  </span>
                  <MessageContent className="w-full min-w-0 flex-1 gap-2 rounded-md border bg-card/50 p-3.5">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-medium text-foreground">
                        Trace AI
                      </span>
                      <span className="text-muted-foreground">
                        Analisis live
                      </span>
                    </div>
                    {message.evidence ? (
                      <EvidenceBox evidence={message.evidence} />
                    ) : null}
                    {message.toolTrace && message.toolTrace.length > 0 ? (
                      <ToolTraceBox trace={message.toolTrace} />
                    ) : null}
                    <MessageResponse className="text-[13px] leading-relaxed [&_ol]:my-1.5 [&_ul]:my-1.5 [&_p]:my-1.5 [&_li]:my-1">
                      {formatAgentReply(message.text)}
                    </MessageResponse>
                    {message.connectionMap ? (
                      <ConnectionMap
                        title={message.connectionMap.title}
                        nodes={message.connectionMap.nodes}
                        edges={message.connectionMap.edges}
                      />
                    ) : null}
                    <Recommendations
                      message={message}
                      onDecide={onDecideRecommendation}
                    />
                    {message.question ? (
                      <FeedbackControls
                        message={message}
                        onFeedback={onFeedback}
                      />
                    ) : null}
                  </MessageContent>
                </div>
              </Message>
            )
          })}

          {isSending ? (
            <div className="flex w-full items-start gap-2.5">
              <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
                <Bot className="size-3.5" />
              </span>
              <Trace className="min-w-0 flex-1 py-0.5">
                <TraceCollapsible defaultOpen>
                  <TraceCollapsibleTrigger>
                    <TraceLine>
                      <TraceIcon>
                        <ListTodo />
                      </TraceIcon>
                      <TraceTitle>2 sedang dikerjakan</TraceTitle>
                    </TraceLine>
                  </TraceCollapsibleTrigger>
                  <TraceCollapsibleContent>
                    <Trace>
                      <TraceLine status="running">
                        <TraceIcon>
                          <CircleDot />
                        </TraceIcon>
                        <TraceTitle>Filter &amp; korelasi sinyal</TraceTitle>
                      </TraceLine>
                      <TraceLine status="pending">
                        <TraceIcon>
                          <Circle />
                        </TraceIcon>
                        <TraceTitle>
                          Susun analisis &amp; rekomendasi
                        </TraceTitle>
                      </TraceLine>
                    </Trace>
                  </TraceCollapsibleContent>
                </TraceCollapsible>
                <TraceCollapsible defaultOpen>
                  <TraceCollapsibleTrigger>
                    <TraceLine>
                      <TraceIcon>
                        <ListChecks />
                      </TraceIcon>
                      <TraceTitle>1 selesai</TraceTitle>
                    </TraceLine>
                  </TraceCollapsibleTrigger>
                  <TraceCollapsibleContent>
                    <Trace>
                      <TraceLine>
                        <TraceIcon>
                          <CircleCheck />
                        </TraceIcon>
                        <TraceTitle>Ambil snapshot data live</TraceTitle>
                      </TraceLine>
                    </Trace>
                  </TraceCollapsibleContent>
                </TraceCollapsible>
              </Trace>
            </div>
          ) : null}
        </ConversationContent>
        <ConversationScrollButton />
      </Conversation>

      <div className="mx-3 mb-3">
        <form
          onSubmit={(event) => {
            event.preventDefault()
            onSubmit()
          }}
        >
          <InputGroup className="h-auto rounded-lg border-border bg-card">
            <InputGroupTextarea
              value={input}
              onChange={(event) => onInputChange(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault()
                  onSubmit()
                }
              }}
              rows={1}
              placeholder="Tanya Trace AI tentang ekonomi, berita, atau wilayah…"
              aria-label="Pesan untuk agent"
              className="max-h-32 min-h-9 py-2 text-sm leading-relaxed"
            />
            <InputGroupAddon align="inline-end">
              <InputGroupButton
                type="submit"
                size="icon-sm"
                variant="default"
                aria-label="Kirim pesan"
                title="Kirim pesan"
                disabled={!input.trim() || isSending}
              >
                {isSending ? (
                  <LoaderCircle className="size-3.5 animate-spin" />
                ) : (
                  <SendHorizontal className="size-3.5" />
                )}
              </InputGroupButton>
            </InputGroupAddon>
          </InputGroup>
        </form>
      </div>
    </>
  )
}
