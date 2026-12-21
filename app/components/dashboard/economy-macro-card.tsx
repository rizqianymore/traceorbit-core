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

export function MacroCard({ indicators }: { indicators: MacroIndicator[] }) {
  return (
    <Card className="border-white/10 bg-white/[0.02]">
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
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {indicators.map((indicator) => (
              <div
                key={indicator.id}
                className="flex flex-col gap-0.5 rounded-md bg-white/[0.03] px-3 py-2"
              >
                <span className="text-[9px] leading-tight tracking-wide text-muted-foreground uppercase">
                  {indicator.name}
                </span>
                <span className="text-base font-medium tabular-nums">
                  {macroValue(indicator)}
                </span>
                <span className="text-[9px] text-muted-foreground">
                  Tahun {indicator.year}
                </span>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
