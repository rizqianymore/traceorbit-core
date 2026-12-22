import { useEffect, useRef, useState, type ReactNode } from "react"
import {
  Bot,
  Check,
  LoaderCircle,
  SendHorizontal,
  ShieldCheck,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  TriangleAlert,
  UserRound,
  X,
} from "lucide-react"

import { Message, MessageContent } from "~/components/ai-elements/message"
import { Button } from "~/components/ui/button"
import { ScrollArea } from "~/components/ui/scroll-area"
import { ConnectionMap } from "~/components/dashboard/connection-map"
import type {
  ChatMessage,
  RecommendationDecision,
} from "~/components/dashboard/dashboard-types"
import type { AgentEvidence } from "~/lib/evidence-types"

function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g)
  return parts.filter(Boolean).map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong
          key={`${keyPrefix}-${index}`}
          className="font-medium text-foreground"
        >
          {part.slice(2, -2)}
        </strong>
      )
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code
          key={`${keyPrefix}-${index}`}
          className="rounded bg-white/[0.08] px-1 py-0.5 text-[11px] text-foreground/90"
        >
          {part.slice(1, -1)}
        </code>
      )
    }
    return <span key={`${keyPrefix}-${index}`}>{part}</span>
  })
}

type AnswerBlock =
  | { type: "heading"; text: string }
  | { type: "paragraph"; lines: string[] }
  | {
      type: "items"
      items: Array<{ marker: string; lines: string[] }>
    }

function parseAnswer(text: string): AnswerBlock[] {
  const lines = text.replace(/\r\n/g, "\n").split("\n")
  const blocks: AnswerBlock[] = []
  let paragraph: string[] = []
  let items: Array<{ marker: string; lines: string[] }> = []

  const flushParagraph = () => {
    if (paragraph.length > 0) {
      blocks.push({ type: "paragraph", lines: paragraph })
      paragraph = []
    }
  }
  const flushItems = () => {
    if (items.length > 0) {
      blocks.push({ type: "items", items })
      items = []
    }
  }

  for (const raw of lines) {
    const line = raw.trim()
    if (!line) {
      flushParagraph()
      flushItems()
      continue
    }

    const heading = line.match(/^#{1,4}\s+(.+)$/)
    if (heading) {
      flushParagraph()
      flushItems()
      blocks.push({ type: "heading", text: heading[1] })
      continue
    }

    const numbered =
      line.match(/^(\d+)[).]\s+(.+)$/) ?? line.match(/^\((\d+)\)\s+(.+)$/)
    if (numbered) {
      flushParagraph()
      items.push({ marker: `${numbered[1]}.`, lines: [numbered[2]] })
      continue
    }

    const bullet = line.match(/^[-*•]\s+(.+)$/)
    if (bullet) {
      flushParagraph()
      items.push({ marker: "•", lines: [bullet[1]] })
      continue
    }

    if (items.length > 0) {
      items[items.length - 1].lines.push(raw.trim())
      continue
    }
    paragraph.push(raw.trim())
  }

  flushParagraph()
  flushItems()
  return blocks
}

function AnswerContent({ text }: { text: string }) {
  const blocks = parseAnswer(text)

  return (
    <div className="flex flex-col gap-2.5">
      {blocks.map((block, blockIndex) => {
        if (block.type === "heading") {
          return (
            <h3
              key={`heading-${blockIndex}`}
              className="text-[12px] font-medium text-foreground"
            >
              {renderInline(block.text, `h-${blockIndex}`)}
            </h3>
          )
        }
        if (block.type === "paragraph") {
          return (
            <p
              key={`p-${blockIndex}`}
              className="text-[12px] leading-relaxed text-foreground/85"
            >
              {renderInline(block.lines.join("\n"), `p-${blockIndex}`)}
            </p>
          )
        }
        return (
          <ol key={`items-${blockIndex}`} className="flex flex-col gap-2">
            {block.items.map((item, itemIndex) => {
              const isNumbered = item.marker !== "•"
              return (
                <li
                  key={`item-${blockIndex}-${itemIndex}`}
                  className="flex items-start gap-2"
                >
                  {isNumbered ? (
                    <span className="mt-0.5 flex size-[18px] shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-[9px] font-medium text-emerald-300 tabular-nums">
                      {item.marker.replace(".", "")}
                    </span>
                  ) : (
                    <span
                      className="mt-[7px] size-1 shrink-0 rounded-full bg-muted-foreground"
                      aria-hidden
                    />
                  )}
                  <div className="min-w-0 flex-1 text-[12px] leading-relaxed text-foreground/85">
                    {item.lines.map((line, lineIndex) => (
                      <p
                        key={`line-${blockIndex}-${itemIndex}-${lineIndex}`}
                        className="whitespace-pre-line"
                      >
                        {renderInline(
                          line,
                          `l-${blockIndex}-${itemIndex}-${lineIndex}`
                        )}
                      </p>
                    ))}
                  </div>
                </li>
              )
            })}
          </ol>
        )
      })}
    </div>
  )
}

/* --------------------------- Dasar analisis -------------------------- */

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
      : "—"

  return (
    <div className="border-b border-white/5 bg-white/[0.015] px-3 py-2">
      <div className="flex flex-wrap items-center gap-1.5">
        <span
          className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[9px] font-medium ${tone}`}
        >
          <ShieldCheck className="size-2.5" />
          {evidence.confidence.label}
        </span>
        <span className="text-[9px] text-muted-foreground tabular-nums">
          skor {evidence.confidence.score}/100
        </span>
        <span className="text-[9px] text-muted-foreground">
          · {evidence.sources.liveOnline}/{evidence.sources.liveTotal} sumber
          live
        </span>
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          className="ml-auto text-[9px] text-muted-foreground underline-offset-2 transition-colors hover:text-foreground hover:underline"
        >
          {open ? "Tutup dasar analisis" : "Dasar analisis"}
        </button>
      </div>

      {open ? (
        <div className="mt-2 flex flex-col gap-2 rounded-lg border border-white/10 bg-black/20 p-2.5">
          <p className="text-[10px] leading-relaxed text-muted-foreground">
            {evidence.confidence.summary}
          </p>
          <dl className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
            {evidence.facts.map((fact) => (
              <div
                key={fact.label}
                className="flex flex-col gap-0.5 rounded-md bg-white/[0.03] px-2 py-1.5"
              >
                <dt className="text-[9px] text-muted-foreground">
                  {fact.label}
                </dt>
                <dd className="text-[10px] leading-snug font-medium text-foreground/90">
                  {fact.value}
                </dd>
                <dd className="text-[9px] leading-snug text-muted-foreground/80">
                  {fact.source}
                </dd>
              </div>
            ))}
          </dl>
          {evidence.topicClusters.length > 0 ? (
            <div className="flex flex-wrap gap-1">
              {evidence.topicClusters.map((cluster) => (
                <span
                  key={cluster.topic}
                  className="rounded-full bg-white/[0.05] px-2 py-0.5 text-[9px] text-muted-foreground"
                >
                  {cluster.label} · {cluster.mediaCount} media
                </span>
              ))}
            </div>
          ) : null}
          {evidence.warnings.length > 0 ? (
            <ul className="flex flex-col gap-1">
              {evidence.warnings.map((warning, index) => (
                <li
                  key={index}
                  className="flex items-start gap-1.5 text-[9px] leading-relaxed text-amber-200/90"
                >
                  <TriangleAlert className="mt-px size-2.5 shrink-0" />
                  <span>{warning}</span>
                </li>
              ))}
            </ul>
          ) : null}
          <p className="text-[9px] text-muted-foreground/70">
            Snapshot live {formatTime(evidence.snapshotAt)} · ekonomi{" "}
            {formatTime(evidence.economyAt)} · {evidence.sources.newsOnline}/
            {evidence.sources.newsTotal} kanal berita ekonomi
          </p>
        </div>
      ) : null}
    </div>
  )
}

/* ----------------------------- Feedback ----------------------------- */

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
    <div className="mt-2 flex flex-col gap-1.5 border-t border-white/5 pt-1.5">
      <div className="flex items-center gap-1">
        <button
          type="button"
          disabled={sending || saved}
          onClick={() => onFeedback(message.id, "up", "")}
          title="Jawaban akurat"
          aria-label="Nilai jawaban akurat"
          className={`flex size-6 items-center justify-center rounded-md transition-colors disabled:opacity-60 ${
            feedback?.verdict === "up"
              ? "bg-emerald-500/15 text-emerald-300"
              : "text-muted-foreground hover:bg-white/[0.06] hover:text-foreground"
          }`}
        >
          <ThumbsUp className="size-3" />
        </button>
        <button
          type="button"
          disabled={sending || saved}
          onClick={() => setOpen((value) => !value)}
          title="Jawaban perlu koreksi"
          aria-label="Nilai jawaban perlu koreksi"
          className={`flex size-6 items-center justify-center rounded-md transition-colors disabled:opacity-60 ${
            feedback?.verdict === "down"
              ? "bg-amber-500/15 text-amber-300"
              : "text-muted-foreground hover:bg-white/[0.06] hover:text-foreground"
          }`}
        >
          <ThumbsDown className="size-3" />
        </button>
        {saved ? (
          <span className="ml-1 text-[10px] text-muted-foreground">
            {feedback?.verdict === "up"
              ? "Dinilai akurat"
              : "Koreksi tersimpan"}
          </span>
        ) : feedback?.state === "error" ? (
          <span className="ml-1 text-[10px] text-red-300">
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
          className="flex flex-col gap-1.5 rounded-lg border border-white/10 bg-white/[0.02] p-2"
        >
          <textarea
            value={correction}
            onChange={(event) => setCorrection(event.target.value)}
            placeholder="Tulis koreksi: data/angka yang benar atau bagian yang keliru…"
            aria-label="Koreksi jawaban AI"
            rows={2}
            className="w-full resize-none bg-transparent text-[11px] leading-relaxed outline-none placeholder:text-muted-foreground"
          />
          <div className="flex justify-end gap-1.5">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-md px-2 py-1 text-[10px] text-muted-foreground transition-colors hover:text-foreground"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={!correction.trim() || sending}
              className="rounded-md bg-white/10 px-2 py-1 text-[10px] transition-colors hover:bg-white/15 disabled:opacity-50"
            >
              Kirim koreksi
            </button>
          </div>
        </form>
      ) : null}
    </div>
  )
}

const QUICK_PROMPTS = [
  "Analisis IHSG dan kurs USD/IDR hari ini",
  "Apa berita ekonomi terbaru hari ini?",
  "Ringkas risiko banjir di Indonesia",
  "Buat peta koneksi dampak banjir ke ekonomi",
]

/* ------------------------------ Chat ------------------------------- */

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
  const chatEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ block: "end" })
  }, [messages])

  return (
    <>
      <ScrollArea className="min-h-0 flex-1">
        <div className="flex flex-col gap-3.5 px-3.5 pt-3 pb-2">
          {messages.length === 0 ? (
            <div className="flex items-start gap-2.5">
              <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-300 ring-1 ring-emerald-400/20">
                <Bot className="size-3.5" />
              </span>
              <div className="flex min-w-0 flex-col gap-2.5">
                <div className="rounded-xl rounded-tl-sm border border-white/10 bg-white/[0.04] px-3 py-2.5 text-[12px] leading-relaxed text-muted-foreground">
                  <p className="flex items-center gap-1.5 text-[11px] font-medium text-foreground/90">
                    <Sparkles className="size-3 text-emerald-300" />
                    Trace AI siap menganalisis data live
                  </p>
                  <p className="mt-1">
                    Tanyakan pasar, kurs rupiah, berita ekonomi, atau kondisi
                    wilayah di peta. Agent mengusulkan, Anda yang memutuskan.
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      disabled={isSending}
                      onClick={() => onQuickPrompt(prompt)}
                      className="rounded-full border border-white/10 bg-white/[0.02] px-2.5 py-1 text-left text-[10px] text-muted-foreground transition-colors hover:border-white/20 hover:bg-white/[0.05] hover:text-foreground disabled:opacity-50"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : null}

          {messages.map((message) => {
            const from = message.role === "human" ? "user" : "assistant"
            if (message.role === "human") {
              return (
                <Message key={message.id} from={from}>
                  <MessageContent className="max-w-[88%] rounded-2xl rounded-tr-sm border border-white/5 bg-white/[0.07] px-3 py-2 text-[12px] leading-relaxed">
                    {message.text}
                  </MessageContent>
                </Message>
              )
            }

            return (
              <Message key={message.id} from={from} className="max-w-full">
                <div className="flex items-start gap-2.5">
                  <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-300 ring-1 ring-emerald-400/20">
                    <Bot className="size-3.5" />
                  </span>
                  <MessageContent className="min-w-0 flex-1 rounded-xl rounded-tl-sm border border-white/10 bg-white/[0.035] shadow-sm">
                    <div className="flex w-full items-center justify-between gap-2 border-b border-white/5 px-3 py-1.5">
                      <span className="flex items-center gap-1.5 text-[10px] font-medium text-foreground/80">
                        Trace AI
                      </span>
                      <span className="text-[9px] text-muted-foreground">
                        Analisis live
                      </span>
                    </div>
                    {message.evidence ? (
                      <EvidenceBox evidence={message.evidence} />
                    ) : null}
                    <div className="w-full px-3 py-2.5">
                      <AnswerContent text={message.text} />
                      {message.connectionMap ? (
                        <ConnectionMap
                          title={message.connectionMap.title}
                          nodes={message.connectionMap.nodes}
                          edges={message.connectionMap.edges}
                        />
                      ) : null}
                      {message.recommendations &&
                      message.recommendations.length > 0 ? (
                        <div className="mt-2.5 flex flex-col gap-1.5 rounded-lg border border-white/10 bg-white/[0.02] p-2.5">
                          <p className="text-[10px] text-muted-foreground">
                            Rekomendasi agent · menunggu keputusan manusia
                          </p>
                          {message.recommendations.map((item, index) => (
                            <div
                              key={`${message.id}-${index}`}
                              className="flex items-start gap-2 text-[11px]"
                            >
                              <span className="mt-0.5 min-w-0 flex-1 leading-snug">
                                {item.text}
                              </span>
                              {item.decision === "pending" ? (
                                <span className="flex shrink-0 items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onDecideRecommendation(
                                        message.id,
                                        index,
                                        "approved"
                                      )
                                    }
                                    title="Setujui rekomendasi"
                                    aria-label="Setujui rekomendasi"
                                    className="flex size-5 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-300 transition-colors hover:bg-emerald-500/25"
                                  >
                                    <Check className="size-3" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onDecideRecommendation(
                                        message.id,
                                        index,
                                        "rejected"
                                      )
                                    }
                                    title="Tolak rekomendasi"
                                    aria-label="Tolak rekomendasi"
                                    className="flex size-5 items-center justify-center rounded-full bg-white/[0.06] text-muted-foreground transition-colors hover:bg-white/10 hover:text-foreground"
                                  >
                                    <X className="size-3" />
                                  </button>
                                </span>
                              ) : (
                                <span
                                  className={`shrink-0 text-[10px] ${
                                    item.decision === "approved"
                                      ? "text-emerald-300"
                                      : "text-muted-foreground"
                                  }`}
                                >
                                  {item.decision === "approved"
                                    ? "Disetujui"
                                    : "Ditolak"}
                                </span>
                              )}
                            </div>
                          ))}
                        </div>
                      ) : null}
                      {message.question ? (
                        <FeedbackControls
                          message={message}
                          onFeedback={onFeedback}
                        />
                      ) : null}
                    </div>
                  </MessageContent>
                </div>
              </Message>
            )
          })}
          {isSending ? (
            <div className="flex items-center gap-2 pl-9 text-[11px] text-muted-foreground">
              <LoaderCircle className="size-3 animate-spin" />
              Trace AI membaca data live…
            </div>
          ) : null}
          <div ref={chatEndRef} />
        </div>
      </ScrollArea>

      <div className="mx-2.5 mb-2.5 rounded-xl border border-white/10 bg-[#171717] p-2 shadow-lg">
        <form
          onSubmit={(event) => {
            event.preventDefault()
            onSubmit()
          }}
          className="flex items-end gap-1.5"
        >
          <textarea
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
            className="max-h-24 min-h-8 min-w-0 flex-1 resize-none bg-transparent px-1.5 py-1.5 text-[12px] leading-relaxed outline-none placeholder:text-muted-foreground"
          />
          <Button
            type="submit"
            size="icon-sm"
            aria-label="Kirim pesan"
            disabled={!input.trim() || isSending}
            className="shrink-0 rounded-lg"
          >
            <SendHorizontal />
          </Button>
        </form>
      </div>
    </>
  )
}
