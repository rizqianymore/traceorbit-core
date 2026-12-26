import { useState } from "react"
import {
  Bot,
  Check,
  LoaderCircle,
  SendHorizontal,
  ShieldCheck,
  ThumbsDown,
  ThumbsUp,
  TriangleAlert,
  UserRound,
  X,
} from "lucide-react"

import {
  Message,
  MessageAction,
  MessageActions,
  MessageContent,
  MessageResponse,
} from "~/components/ai-elements/message"
import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from "~/components/ai-elements/conversation"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupText,
  InputGroupTextarea,
} from "~/components/ui/input-group"
import { ConnectionMap } from "~/components/dashboard/connection-map"
import type {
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
    <div className="border-b border-border/60 bg-muted/20 px-3 py-2">
      <div className="flex flex-wrap items-center gap-1.5">
        <span
          className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[9px] font-medium ${tone}`}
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
        <div className="mt-2 flex flex-col gap-2 rounded-md border border-border/60 bg-muted/30 p-2.5">
          <p className="text-[10px] leading-relaxed text-muted-foreground">
            {evidence.confidence.summary}
          </p>
          <dl className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
            {evidence.facts.map((fact) => (
              <div
                key={fact.label}
                className="flex flex-col gap-0.5 rounded-md bg-background/60 px-2 py-1.5"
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
                  className="rounded-md bg-muted px-2 py-0.5 text-[9px] text-muted-foreground"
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
    <div className="mt-2 flex flex-col gap-1.5 border-t border-border/60 pt-1.5">
      <div className="flex items-center gap-1">
        <MessageActions>
          <MessageAction
            title="Jawaban akurat"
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
            title="Jawaban perlu koreksi"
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
          <span className="ml-1 text-[10px] text-muted-foreground">
            {feedback?.verdict === "up"
              ? "Dinilai akurat"
              : "Koreksi tersimpan"}
          </span>
        ) : feedback?.state === "error" ? (
          <span className="ml-1 text-[10px] text-destructive">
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
          className="flex flex-col gap-1.5 rounded-md border border-border/60 bg-muted/30 p-2"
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
              className="rounded-md bg-primary px-2 py-1 text-[10px] font-medium text-primary-foreground transition-colors hover:bg-primary/80 disabled:opacity-50"
            >
              Kirim koreksi
            </button>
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
    <div className="mt-3 flex flex-col gap-1.5 rounded-md border border-border bg-muted/30 p-2.5">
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
            <MessageActions className="shrink-0">
              <MessageAction
                title="Setujui rekomendasi"
                label="Setujui rekomendasi"
                size="icon-xs"
                onClick={() => onDecide(message.id, index, "approved")}
                className="bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/20"
              >
                <Check className="size-3" />
              </MessageAction>
              <MessageAction
                title="Tolak rekomendasi"
                label="Tolak rekomendasi"
                size="icon-xs"
                onClick={() => onDecide(message.id, index, "rejected")}
                className="text-muted-foreground hover:text-foreground"
              >
                <X className="size-3" />
              </MessageAction>
            </MessageActions>
          ) : (
            <span
              className={`shrink-0 text-[10px] ${
                item.decision === "approved"
                  ? "text-emerald-300"
                  : "text-muted-foreground"
              }`}
            >
              {item.decision === "approved" ? "Disetujui" : "Ditolak"}
            </span>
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
        <ConversationContent className="gap-3.5 px-3.5 py-3">
          {messages.length === 0 ? (
            <div className="flex items-start gap-2.5">
              <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
                <Bot className="size-3.5" />
              </span>
              <div className="flex min-w-0 flex-col gap-2.5">
                <div className="rounded-lg rounded-tl-sm border border-border bg-card px-3 py-2.5 text-[12px] leading-relaxed text-muted-foreground">
                  <p className="text-[11px] font-medium text-foreground/90">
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
                      className="rounded-md border border-border bg-card px-2.5 py-1 text-left text-[10px] text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:opacity-50"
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
                  <MessageContent className="max-w-[88%] px-3 py-2 text-[12px] leading-relaxed">
                    <span className="flex items-center gap-1.5">
                      <UserRound className="size-3 text-muted-foreground" />
                      Anda
                    </span>
                    <p className="whitespace-pre-line">{message.text}</p>
                  </MessageContent>
                </Message>
              )
            }

            return (
              <Message key={message.id} from={from} className="max-w-full">
                <div className="flex items-start gap-2.5">
                  <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
                    <Bot className="size-3.5" />
                  </span>
                  <MessageContent className="w-full min-w-0 flex-1 overflow-hidden rounded-lg rounded-tl-sm border border-border bg-card">
                    <div className="flex w-full items-center justify-between gap-2 border-b border-border/60 px-3 py-1.5">
                      <span className="text-[10px] font-medium text-foreground/80">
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
                      <MessageResponse className="text-[12px] leading-relaxed">
                        {message.text}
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
        </ConversationContent>
        <ConversationScrollButton />
      </Conversation>

      <div className="mx-2.5 mb-2.5">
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
              className="max-h-32 min-h-9 py-2 text-[12px] leading-relaxed"
            />
            <InputGroupAddon align="inline-end">
              <InputGroupText className="text-[10px] tabular-nums">
                <span className="hidden sm:inline">Enter kirim</span>
              </InputGroupText>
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
