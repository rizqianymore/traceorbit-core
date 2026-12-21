import { ExternalLink, Newspaper } from "lucide-react"

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card"
import { formatWib, type LiveSignal } from "~/lib/live-types"

export function NewsCard({ news }: { news: LiveSignal[] }) {
  return (
    <Card className="border-white/10 bg-white/[0.02]">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-sm">
          <Newspaper className="size-4" />
          Berita ekonomi
        </CardTitle>
        <CardDescription className="text-xs">
          Judul dari kanal RSS ekonomi dan nasional, bukan analisis
        </CardDescription>
      </CardHeader>
      <CardContent>
        {news.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            Belum ada berita dari kanal RSS.
          </p>
        ) : (
          <ul className="flex flex-col divide-y divide-white/5">
            {news.slice(0, 12).map((item) => (
              <li key={item.id}>
                <a
                  href={item.url ?? "#"}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-start gap-2 py-2 transition-colors hover:text-foreground"
                >
                  <span
                    className="mt-1.5 size-1 shrink-0 rounded-full bg-emerald-400/70"
                    aria-hidden
                  />
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <span className="text-[11px] leading-snug">{item.title}</span>
                    <span className="text-[9px] text-muted-foreground">
                      {item.source} · {formatWib(item.occurredAt)} · {item.metric}
                    </span>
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
