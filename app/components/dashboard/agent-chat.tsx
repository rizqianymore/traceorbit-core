import { useEffect, useRef, useState } from "react"
import {
  Bot,
  Check,
  LoaderCircle,
  SendHorizontal,
  ThumbsDown,
  ThumbsUp,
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
    <div className="mt-2 flex flex-col gap-1.5">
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
          className="flex flex-col gap-1.5 rounded-md border border-white/10 bg-white/[0.02] p-2"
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
  "Ringkas risiko banjir di Indonesia",
  "Buat peta koneksi dampak banjir ke ekonomi",
]

export function ChatThread({
  messages,
  input,
  isSending,
  sourcesOnline,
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
        <div className="flex flex-col gap-3 px-4 pt-3 pb-2">
          {messages.length === 0 ? (
            <div className="flex items-start gap-2">
              <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-white/[0.06] text-muted-foreground">
                <Bot className="size-3.5" />
              </span>
              <div className="flex min-w-0 flex-col gap-2">
                <div className="rounded-lg bg-white/[0.04] px-3 py-2 text-[13px] leading-relaxed text-muted-foreground">
                  Tanyakan analisis pasar, kurs rupiah, berita ekonomi, atau
                  kondisi wilayah di peta. Agent mengusulkan, Anda yang
                  memutuskan.
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      disabled={isSending}
                      onClick={() => onQuickPrompt(prompt)}
                      className="rounded-full border border-white/10 px-2.5 py-1 text-left text-[11px] text-muted-foreground transition-colors hover:border-white/20 hover:text-foreground disabled:opacity-50"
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
            return (
              <Message key={message.id} from={from}>
                <MessageContent className="whitespace-pre-line break-words text-[13px] leading-relaxed">
                  {message.text}
                  {message.connectionMap ? (
                    <ConnectionMap
                      title={message.connectionMap.title}
                      nodes={message.connectionMap.nodes}
                      edges={message.connectionMap.edges}
                    />
                  ) : null}
                  {message.recommendations &&
                  message.recommendations.length > 0 ? (
                    <div className="mt-2 flex flex-col gap-1.5 rounded-lg border border-white/10 bg-white/[0.02] p-2.5">
                      <p className="text-[11px] text-muted-foreground">
                        Rekomendasi agent · menunggu keputusan manusia
                      </p>
                      {message.recommendations.map((item, index) => (
                        <div
                          key={`${message.id}-${index}`}
                          className="flex items-start gap-2 text-[12px]"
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
                  {message.role === "agent" && message.question ? (
                    <FeedbackControls
                      message={message}
                      onFeedback={onFeedback}
                    />
                  ) : null}
                </MessageContent>
              </Message>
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
      </ScrollArea>

      <form
        onSubmit={(event) => {
          event.preventDefault()
          onSubmit()
        }}
        className="m-2.5 flex items-center gap-1.5 rounded-lg border border-border/60 bg-background/60 py-1 pr-1 pl-3"
      >
        <input
          value={input}
          onChange={(event) => onInputChange(event.target.value)}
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
    </>
  )
}
