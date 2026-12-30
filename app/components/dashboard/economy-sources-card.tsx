import { memo, useMemo } from "react"
import { CloudSun, Database, Plane } from "lucide-react"

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card"
import { StatusDot } from "~/components/dashboard/economy-format"
import type { EconomySource } from "~/lib/economy-types"
import { formatWib, type LiveSnapshot } from "~/lib/live-types"

const SUPPORT_SOURCE_IDS = new Set(["opensky", "open-meteo", "bmkg"])

const SourceRow = memo(function SourceRow({ source }: { source: EconomySource }) {
  return (
    <li className="flex flex-col gap-0.5 py-2">
      <div className="flex items-center justify-between gap-2">
        <a
          href={source.url}
          target="_blank"
          rel="noopener noreferrer"
          className="flex min-w-0 items-center gap-2 text-xs font-medium hover:underline"
        >
          <StatusDot ok={source.ok} />
          <span className="truncate">{source.name}</span>
        </a>
        <span className="shrink-0 text-[11px] text-muted-foreground tabular-nums">
          {source.ok ? `${source.latencyMs ?? "—"} ms` : "gagal"}
        </span>
      </div>
      <p className="pl-3.5 text-[11px] text-muted-foreground tabular-nums">
        {source.ok
          ? `${source.itemCount} item · cache ${source.ttlSeconds} dtk`
          : (source.error ?? "Tidak tersedia")}
      </p>
      {source.lastSuccessAt ? (
        <p className="pl-3.5 text-[11px] text-muted-foreground/70 tabular-nums">
          Sukses {formatWib(source.lastSuccessAt)}
        </p>
      ) : null}
    </li>
  )
})

export const SourcesCard = memo(function SourcesCard({
  sources,
  support,
}: {
  sources: EconomySource[]
  support: {
    summary: LiveSnapshot["summary"]
    sources: LiveSnapshot["sources"]
  }
}) {
  const supportSources = useMemo(
    () => support.sources.filter((source) => SUPPORT_SOURCE_IDS.has(source.id)),
    [support.sources]
  )

  return (
    <Card className="bg-white/[0.02]">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-sm">
          <Database className="size-4" />
          Sistem data
        </CardTitle>
        <CardDescription className="text-xs">
          Status pipeline ekonomi saat snapshot dibuat
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <ul className="flex flex-col divide-y divide-white/5">
          {sources.map((source) => (
            <SourceRow key={source.id} source={source} />
          ))}
        </ul>

        <div className="flex flex-col gap-1.5">
          <h3 className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <Plane className="size-3.5" />
            Pendukung live
          </h3>
          <ul className="flex flex-col divide-y divide-white/5">
            {supportSources.map((source) => (
              <li
                key={source.id}
                className="flex items-center justify-between gap-2 py-1.5"
              >
                <span className="flex min-w-0 items-center gap-2 text-xs">
                  <StatusDot ok={source.ok} />
                  <span className="truncate">{source.name}</span>
                </span>
                <span className="shrink-0 text-[11px] text-muted-foreground tabular-nums">
                  {source.itemCount} item
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-1 flex items-center gap-1.5 text-[11px] text-muted-foreground tabular-nums">
            <CloudSun className="size-3.5 shrink-0" />
            {support.summary.aircraft} pesawat · {support.summary.earthquakes}{" "}
            gempa · {support.summary.headlines} berita live
          </p>
          <p className="text-[11px] text-muted-foreground">
            Berita ekonomi memakai RSS gratis terpisah; status tiap kanal ada di
            daftar pipeline di atas.
          </p>
        </div>
      </CardContent>
    </Card>
  )
})
