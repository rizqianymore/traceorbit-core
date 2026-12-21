import { useEffect, useRef } from "react"
import { Bot, LoaderCircle, SendHorizontal, UserRound } from "lucide-react"

import {
  Message,
  MessageContent,
} from "~/components/ai-elements/message"
import { Button } from "~/components/ui/button"
import { ScrollArea } from "~/components/ui/scroll-area"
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
      <ScrollArea className="min-h-0 flex-1">
        <div className="flex flex-col gap-3 px-4 pt-3 pb-2">
        {messages.length === 0 ? (
          <div className="flex items-start gap-2">
            <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-white/[0.06] text-muted-foreground">
              <Bot className="size-3.5" />
            </span>
            <div className="rounded-lg bg-white/[0.04] px-3 py-2 text-[13px] leading-relaxed text-muted-foreground">
              Tanyakan analisis pasar, kurs rupiah, berita ekonomi, atau kondisi
              wilayah di peta.
            </div>
          </div>
        ) : null}

        {messages.map((message) => {
          const from = message.role === "human" ? "user" : "assistant"
          return (
            <Message key={message.id} from={from}>
              <MessageContent className="whitespace-pre-line break-words text-[13px] leading-relaxed">
                {message.text}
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
