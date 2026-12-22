import { useEffect, useState } from "react"
import { Activity } from "lucide-react"
import { Area, AreaChart, CartesianGrid, XAxis } from "recharts"

import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "~/components/ui/chart"

interface Point {
  time: string
  value: number
}

const chartConfig = {
  value: {
    label: "USD/IDR",
    color: "var(--chart-2)",
  },
} satisfies ChartConfig

function formatTime(date: Date) {
  return date.toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  })
}

export function EconomyRealtimeChart({
  baseRate,
}: {
  baseRate: number | null
}) {
  const [points, setPoints] = useState<Point[]>(() =>
    baseRate != null
      ? [{ time: formatTime(new Date()), value: Math.round(baseRate) }]
      : []
  )

  useEffect(() => {
    if (baseRate == null) return
    setPoints((prev) => [
      ...prev.slice(-19),
      { time: formatTime(new Date()), value: Math.round(baseRate) },
    ])
  }, [baseRate])

  const latest = points[points.length - 1]?.value ?? baseRate
  const first = points[0]?.value ?? baseRate
  const diff = latest != null && first != null ? latest - first : null

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <div className="flex items-center gap-2">
          <Activity className="size-4 text-muted-foreground" />
          <CardTitle className="text-sm font-medium">
            Pergerakan Kurs USD/IDR (Live)
          </CardTitle>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <span className="size-2 animate-pulse rounded-full bg-emerald-400" />
          <span className="font-medium tabular-nums">
            {latest != null
              ? `Rp${latest.toLocaleString("id-ID")}`
              : "Memuat..."}
          </span>
          {diff != null ? (
            <span
              className={`tabular-nums ${
                diff >= 0 ? "text-emerald-400" : "text-red-400"
              }`}
            >
              {diff >= 0 ? "+" : ""}
              {diff}
            </span>
          ) : null}
        </div>
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig} className="h-44 w-full">
          <AreaChart data={points} margin={{ left: 8, right: 8, top: 8 }}>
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
            <ChartTooltip
              cursor={false}
              content={<ChartTooltipContent indicator="line" />}
            />
            <Area
              dataKey="value"
              type="monotone"
              fill="url(#fillUsdIdr)"
              stroke="var(--color-value)"
              strokeWidth={2}
              isAnimationActive={false}
            />
          </AreaChart>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}
