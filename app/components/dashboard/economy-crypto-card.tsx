import { memo } from "react"
import { Bitcoin } from "lucide-react"

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card"
import { Change } from "~/components/dashboard/economy-format"
import {
  formatCompact,
  formatNumber,
  formatRupiah,
  type CryptoSection,
} from "~/lib/economy-types"

function sentimentColor(value: number) {
  if (value <= 25) return "bg-red-400"
  if (value <= 45) return "bg-orange-400"
  if (value <= 55) return "bg-amber-400"
  if (value <= 75) return "bg-lime-400"
  return "bg-emerald-400"
}

export const CryptoCard = memo(function CryptoCard({
  crypto,
}: {
  crypto: CryptoSection | null
}) {
  return (
    <Card className="bg-white/[0.02]">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-sm">
          <Bitcoin className="size-4" />
          Kripto & sentimen
        </CardTitle>
        <CardDescription className="text-xs">
          CoinGecko dan Alternative.me
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {!crypto ? (
          <p className="text-xs text-muted-foreground">
            Data kripto tidak tersedia saat ini.
          </p>
        ) : (
          <>
            <div className="flex flex-col gap-1.5">
              {crypto.assets.map((asset) => (
                <div
                  key={asset.id}
                  className="flex items-center justify-between gap-2 rounded-lg bg-white/[0.03] px-3 py-2"
                >
                  <span className="flex min-w-0 flex-col">
                    <span className="text-xs font-medium">{asset.symbol}</span>
                    <span className="truncate text-[11px] text-muted-foreground">
                      {asset.name}
                    </span>
                  </span>
                  <span className="flex shrink-0 flex-col items-end">
                    <span className="text-xs font-medium tabular-nums">
                      {formatRupiah(asset.idr, 0)}
                    </span>
                    <span className="flex items-center gap-1.5 text-[11px] text-muted-foreground tabular-nums">
                      ${formatNumber(asset.usd, 2)}
                      <Change value={asset.change24h} className="text-[11px]" />
                    </span>
                  </span>
                </div>
              ))}
            </div>

            <CryptoStats crypto={crypto} />

            {crypto.fearGreed ? (
              <div className="flex flex-col gap-2 rounded-lg bg-white/[0.03] px-3 py-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex flex-col">
                    <span className="text-xs font-medium">Fear & Greed</span>
                    <span className="text-[11px] text-muted-foreground">
                      {crypto.fearGreed.label}
                    </span>
                  </div>
                  <span className="text-2xl font-semibold tabular-nums">
                    {crypto.fearGreed.value}
                  </span>
                </div>
                <div
                  className="h-1.5 w-full overflow-hidden rounded-full bg-white/10"
                  role="meter"
                  aria-label="Indeks Fear & Greed"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={crypto.fearGreed.value}
                >
                  <div
                    className={`h-full rounded-full transition-[width] duration-300 ${sentimentColor(crypto.fearGreed.value)}`}
                    style={{
                      width: `${Math.max(0, Math.min(100, crypto.fearGreed.value))}%`,
                    }}
                  />
                </div>
              </div>
            ) : null}
          </>
        )}
      </CardContent>
    </Card>
  )
})

function CryptoStats({ crypto }: { crypto: CryptoSection }) {
  const stats = [
    {
      label: "Kapitalisasi pasar",
      value:
        crypto.marketCapUsd !== null
          ? `US$${formatCompact(crypto.marketCapUsd)}`
          : "—",
    },
    {
      label: "Volume 24 jam",
      value:
        crypto.volume24hUsd !== null
          ? `US$${formatCompact(crypto.volume24hUsd)}`
          : "—",
    },
    {
      label: "Dominasi BTC / ETH",
      value:
        crypto.btcDominance !== null
          ? `${formatNumber(crypto.btcDominance, 1)}% / ${
              crypto.ethDominance !== null
                ? `${formatNumber(crypto.ethDominance, 1)}%`
                : "—"
            }`
          : "—",
    },
    {
      label: "Aset aktif",
      value:
        crypto.activeAssets !== null
          ? formatNumber(crypto.activeAssets, 0)
          : "—",
    },
  ]

  return (
    <dl className="flex flex-col gap-1.5 text-xs">
      {stats.map((item) => (
        <div
          key={item.label}
          className="flex items-center justify-between gap-2"
        >
          <dt className="text-muted-foreground">{item.label}</dt>
          <dd className="text-right font-medium tabular-nums">{item.value}</dd>
        </div>
      ))}
    </dl>
  )
}
