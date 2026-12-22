import { useMemo, useState } from "react"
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

function relativeAge(iso: string | null) {
  if (!iso) return "waktu tidak tersedia"
  const diffMs = Date.now() - new Date(iso).getTime()
  if (!Number.isFinite(diffMs)) return "waktu tidak tersedia"
  const minutes = Math.max(0, Math.round(diffMs / 60_000))
  if (minutes < 1) return "baru saja"
  if (minutes < 60) return `${minutes} mnt lalu`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours} jam lalu`
  const days = Math.round(hours / 24)
  return `${days} hari lalu`
}

export function NewsCard({
  news,
  newsSourcesOnline,
  newsSourcesTotal,
}: {
  news: EconomyNewsItem[]
  newsSourcesOnline: number
  newsSourcesTotal: number
}) {
  const [topic, setTopic] = useState<EconomyNewsTopic | "semua">("semua")

  const availableTopics = useMemo(() => {
    const present = new Set<EconomyNewsTopic>()
    for (const item of news) present.add(item.topic)
    return (Object.keys(economyNewsTopicLabel) as EconomyNewsTopic[]).filter(
      (key) => present.has(key)
    )
  }, [news])

  const filtered = useMemo(
    () =>
      topic === "semua" ? news : news.filter((item) => item.topic === topic),
    [news, topic]
  )

  return (
    <Card className="border-white/10 bg-white/[0.02]">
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
          <span className="rounded-full border border-white/10 px-2 py-0.5 text-[10px] text-muted-foreground tabular-nums">
            {newsSourcesOnline}/{newsSourcesTotal} kanal · {news.length} berita
          </span>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {availableTopics.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setTopic("semua")}
              className={`rounded-full border px-2.5 py-1 text-[10px] transition-colors ${
                topic === "semua"
                  ? "border-emerald-400/40 bg-emerald-500/10 text-emerald-200"
                  : "border-white/10 text-muted-foreground hover:text-foreground"
              }`}
            >
              Semua
            </button>
            {availableTopics.map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setTopic(key)}
                className={`rounded-full border px-2.5 py-1 text-[10px] transition-colors ${
                  topic === key
                    ? "border-emerald-400/40 bg-emerald-500/10 text-emerald-200"
                    : "border-white/10 text-muted-foreground hover:text-foreground"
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
            {filtered.map((item) => (
              <li key={item.id}>
                <a
                  href={item.url}
                  target="_blank"
                  rel="noreferrer"
                  className="group flex items-start gap-2.5 py-2.5 transition-colors"
                >
                  <span
                    className="mt-1.5 size-1 shrink-0 rounded-full bg-emerald-400/70"
                    aria-hidden
                  />
                  <span className="flex min-w-0 flex-1 flex-col gap-1">
                    <span className="flex flex-wrap items-center gap-1.5 text-[9px] text-muted-foreground">
                      <span className="rounded-sm bg-white/[0.06] px-1.5 py-0.5 text-[9px] text-foreground/80">
                        {item.topicLabel}
                      </span>
                      <span>{item.source}</span>
                      <span aria-hidden>·</span>
                      <span className="tabular-nums">
                        {formatWib(item.publishedAt, { second: "2-digit" })}
                      </span>
                      <span aria-hidden>·</span>
                      <span>{relativeAge(item.publishedAt)}</span>
                    </span>
                    <span className="text-[12px] leading-snug group-hover:text-foreground">
                      {item.title}
                    </span>
                    {item.summary ? (
                      <span className="line-clamp-2 text-[10px] leading-relaxed text-muted-foreground">
                        {item.summary}
                      </span>
                    ) : null}
                  </span>
                  <ExternalLink className="mt-1 size-3 shrink-0 text-muted-foreground" />
                </a>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
