import { useEffect, useMemo, useRef, useState } from "react"
import { Activity } from "lucide-react"
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts"

import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "~/components/ui/chart"
import { formatNumber, formatRupiah } from "~/lib/economy-types"

interface Point {
  time: string
  value: number
}

const MAX_POINTS = 20

const chartConfig = {
  value: {
    label: "USD/IDR",
    color: "var(--chart-2)",
  },
} satisfies ChartConfig

const timeFormatter = new Intl.DateTimeFormat("id-ID", {
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
})

function formatTime(date: Date) {
  return timeFormatter.format(date)
}

export function EconomyRealtimeChart({
  baseRate,
}: {
  baseRate: number | null
}) {
  const [points, setPoints] = useState<Point[]>([])
  const seededRef = useRef(false)

  useEffect(() => {
    if (baseRate == null || !Number.isFinite(baseRate)) return
    const rounded = Math.round(baseRate)
    const nowLabel = formatTime(new Date())

    setPoints((prev) => {
      if (!seededRef.current) {
        seededRef.current = true
        return [{ time: nowLabel, value: rounded }]
      }
      const last = prev[prev.length - 1]
      if (last && last.time === nowLabel && last.value === rounded) {
        return prev
      }
      return [...prev.slice(-(MAX_POINTS - 1)), { time: nowLabel, value: rounded }]
    })
  }, [baseRate])

  const { latest, diff, yDomain } = useMemo(() => {
    const lastVal = points[points.length - 1]?.value ?? (baseRate != null ? Math.round(baseRate) : null)
    const firstVal = points[0]?.value ?? lastVal
    const delta = lastVal != null && firstVal != null ? lastVal - firstVal : null

    if (points.length === 0) {
      return { latest: lastVal, diff: delta, yDomain: ["auto", "auto"] as const }
    }

    let min = points[0].value
    let max = points[0].value
    for (let i = 1; i < points.length; i++) {
      if (points[i].value < min) min = points[i].value
      if (points[i].value > max) max = points[i].value
    }
    const pad = Math.max(10, Math.round((max - min) * 0.25))
    return {
      latest: lastVal,
      diff: delta,
      yDomain: [min - pad, max + pad] as [number, number],
    }
  }, [points, baseRate])

  const diffClass =
    diff == null || diff === 0
      ? "text-muted-foreground"
      : diff > 0
        ? "text-emerald-400"
        : "text-red-400"

  return (
    <Card className="bg-white/[0.02]">
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 pb-2">
        <div className="flex items-center gap-2">
          <Activity className="size-4 text-muted-foreground" />
          <CardTitle className="text-sm font-medium">
            Pergerakan Kurs USD/IDR (Live)
          </CardTitle>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <span
            className={`size-2 rounded-full ${
              latest != null ? "animate-pulse bg-emerald-400" : "bg-muted-foreground/40"
            }`}
          />
          <span className="font-medium tabular-nums">
            {latest != null ? formatRupiah(latest, 0) : "Memuat..."}
          </span>
          {diff != null && points.length > 1 ? (
            <span className={`tabular-nums ${diffClass}`}>
              {diff > 0 ? "+" : ""}
              {formatNumber(diff, 0)}
            </span>
          ) : null}
        </div>
      </CardHeader>
      <CardContent>
        {points.length === 0 ? (
          <div className="flex h-44 items-center justify-center text-xs text-muted-foreground">
            Menunggu data kurs USD/IDR dari sumber live...
          </div>
        ) : (
          <ChartContainer config={chartConfig} className="h-48 w-full">
            <AreaChart data={points} margin={{ left: 4, right: 8, top: 8 }}>
              <defs>
                <linearGradient id="fillUsdIdr" x1="0" y1="0" x2="0" y2="1">
                  <stop
                    offset="5%"
                    stopColor="var(--color-value)"
                    stopOpacity={0.35}
                  />
                  <stop
                    offset="95%"
                    stopColor="var(--color-value)"
                    stopOpacity={0}
                  />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} strokeDasharray="3 3" />
              <XAxis
                dataKey="time"
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                minTickGap={28}
              />
              <YAxis
                domain={yDomain}
                tickLine={false}
                axisLine={false}
                width={62}
                tickFormatter={(val: number) => formatNumber(val, 0)}
              />
              <ChartTooltip
                cursor={false}
                content={
                  <ChartTooltipContent
                    indicator="line"
                    formatter={(val) =>
                      typeof val === "number"
                        ? formatRupiah(val, 0)
                        : String(val)
                    }
                  />
                }
              />
              <Area
                dataKey="value"
                type="monotone"
                fill="url(#fillUsdIdr)"
                stroke="var(--color-value)"
                strokeWidth={2}
                dot={points.length <= 3}
                isAnimationActive={false}
              />
            </AreaChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  )
}
