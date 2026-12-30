import { memo, useEffect, useMemo, useState } from "react"
import { ExternalLink, Newspaper } from "lucide-react"

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card"
import {
  economyNewsTopicLabel,
  type EconomyNewsItem,
  type EconomyNewsTopic,
} from "~/lib/economy-types"
import { formatWib } from "~/lib/live-types"

const TOPIC_KEYS = Object.keys(economyNewsTopicLabel) as EconomyNewsTopic[]

function relativeAge(iso: string | null, nowMs: number | null) {
  if (!iso || nowMs === null) return null
  const parsed = Date.parse(iso)
  if (!Number.isFinite(parsed)) return null
  const minutes = Math.max(0, Math.round((nowMs - parsed) / 60_000))
  if (minutes < 1) return "baru saja"
  if (minutes < 60) return `${minutes} mnt lalu`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours} jam lalu`
  const days = Math.round(hours / 24)
  return `${days} hari lalu`
}

export const NewsCard = memo(function NewsCard({
  news,
  newsSourcesOnline,
  newsSourcesTotal,
}: {
  news: EconomyNewsItem[]
  newsSourcesOnline: number
  newsSourcesTotal: number
}) {
  const [topic, setTopic] = useState<EconomyNewsTopic | "semua">("semua")
  const [nowMs, setNowMs] = useState<number | null>(null)

  useEffect(() => {
    setNowMs(Date.now())
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") setNowMs(Date.now())
    }, 60_000)
    return () => window.clearInterval(timer)
  }, [])

  const availableTopics = useMemo(() => {
    const present = new Set<EconomyNewsTopic>()
    for (const item of news) present.add(item.topic)
    return TOPIC_KEYS.filter((key) => present.has(key))
  }, [news])

  const activeTopic =
    topic === "semua" || availableTopics.includes(topic) ? topic : "semua"

  const filtered = useMemo(
    () =>
      activeTopic === "semua"
        ? news
        : news.filter((item) => item.topic === activeTopic),
    [news, activeTopic]
  )

  return (
    <Card className="bg-white/[0.02]">
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2 text-sm">
              <Newspaper className="size-4" />
              Berita ekonomi live
            </CardTitle>
            <CardDescription className="mt-1 text-xs">
              RSS gratis dari media ekonomi & bisnis, diperbarui otomatis tiap
              beberapa menit — judul dan ringkasan feed, bukan analisis.
            </CardDescription>
          </div>
          <span className="shrink-0 rounded-full bg-white/[0.04] px-2.5 py-0.5 text-[11px] text-muted-foreground tabular-nums ring-1 ring-white/10">
            {newsSourcesOnline}/{newsSourcesTotal} kanal · {news.length} berita
          </span>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {availableTopics.length > 0 ? (
          <div
            className="flex flex-wrap gap-1.5"
            role="group"
            aria-label="Filter topik berita"
          >
            <button
              type="button"
              onClick={() => setTopic("semua")}
              aria-pressed={activeTopic === "semua"}
              className={`rounded-full px-2.5 py-1 text-[11px] ring-1 transition-colors ${
                activeTopic === "semua"
                  ? "bg-emerald-500/10 text-emerald-200 ring-emerald-400/40"
                  : "text-muted-foreground ring-white/10 hover:text-foreground"
              }`}
            >
              Semua
            </button>
            {availableTopics.map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setTopic(key)}
                aria-pressed={activeTopic === key}
                className={`rounded-full px-2.5 py-1 text-[11px] ring-1 transition-colors ${
                  activeTopic === key
                    ? "bg-emerald-500/10 text-emerald-200 ring-emerald-400/40"
                    : "text-muted-foreground ring-white/10 hover:text-foreground"
                }`}
              >
                {economyNewsTopicLabel[key]}
              </button>
            ))}
          </div>
        ) : null}

        {filtered.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            Belum ada berita ekonomi yang bisa dibaca dari kanal RSS.
          </p>
        ) : (
          <ul className="flex max-h-[34rem] flex-col divide-y divide-white/5 overflow-y-auto pr-1">
            {filtered.map((item) => {
              const age = relativeAge(item.publishedAt, nowMs)
              return (
                <li key={item.id}>
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex items-start gap-2.5 py-3 transition-colors"
                  >
                    <span
                      className="mt-2 size-1.5 shrink-0 rounded-full bg-emerald-400/70"
                      aria-hidden="true"
                    />
                    <span className="flex min-w-0 flex-1 flex-col gap-1">
                      <span className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-muted-foreground">
                        <span className="rounded bg-white/[0.06] px-1.5 py-0.5 text-[11px] leading-none text-foreground/85">
                          {item.topicLabel}
                        </span>
                        <span>{item.source}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          {formatWib(item.publishedAt)}
                        </span>
                        {age ? (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{age}</span>
                          </>
                        ) : null}
                      </span>
                      <span className="text-sm leading-snug text-foreground/90 group-hover:text-foreground">
                        {item.title}
                      </span>
                      {item.summary ? (
                        <span className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                          {item.summary}
                        </span>
                      ) : null}
                    </span>
                    <ExternalLink className="mt-1 size-3.5 shrink-0 text-muted-foreground transition-colors group-hover:text-foreground" />
                  </a>
                </li>
              )
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  )
})
