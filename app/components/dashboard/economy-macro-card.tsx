import { memo } from "react"
import { Landmark } from "lucide-react"

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card"
import { macroValue } from "~/components/dashboard/economy-format"
import type { MacroIndicator } from "~/lib/economy-types"

export const MacroCard = memo(function MacroCard({
  indicators,
}: {
  indicators: MacroIndicator[]
}) {
  return (
    <Card className="bg-white/[0.02]">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-sm">
          <Landmark className="size-4" />
          Makro Indonesia
        </CardTitle>
        <CardDescription className="text-xs">
          World Bank Open Data · indikator tahunan, bukan data harian
        </CardDescription>
      </CardHeader>
      <CardContent>
        {indicators.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            Indikator makro tidak tersedia saat ini.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 md:grid-cols-3">
            {indicators.map((indicator) => (
              <div
                key={indicator.id}
                className="flex min-w-0 flex-col gap-1 rounded-lg bg-white/[0.03] px-3 py-2.5"
              >
                <span className="text-xs leading-tight text-muted-foreground">
                  {indicator.name}
                </span>
                <span className="text-base font-semibold tabular-nums">
                  {macroValue(indicator)}
                </span>
                <span className="text-[11px] text-muted-foreground tabular-nums">
                  Tahun {indicator.year}
                </span>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
})
