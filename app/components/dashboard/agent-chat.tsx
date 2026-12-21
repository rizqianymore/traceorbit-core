import { useEffect, useRef } from "react"
import { Bot, LoaderCircle, SendHorizontal, UserRound } from "lucide-react"

import { Button } from "~/components/ui/button"
import type { ChatMessage } from "~/components/dashboard/dashboard-types"

export function ChatThread({
  messages,
  input,
  isSending,
  sourcesOnline,
  onInputChange,
  onSubmit,
}: {
  messages: ChatMessage[]
  input: string
  isSending: boolean
  sourcesOnline: number
  onInputChange: (value: string) => void
  onSubmit: () => void
}) {
  const chatEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ block: "end" })
  }, [messages])

  return (
    <>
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
                Jawaban hanya memakai data dari {sourcesOnline} sumber yang
                sedang aktif. Setiap pertanyaan dicatat di jejak audit.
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
                className={`max-w-[85%] rounded-xl px-3 py-2 text-[13px] leading-relaxed break-words whitespace-pre-line ${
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
          onSubmit()
        }}
        className="m-2.5 flex items-center gap-1.5 rounded-full bg-white/[0.06] py-0.5 pr-0.5 pl-3"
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
