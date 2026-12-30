import { memo } from "react"
import { Globe2 } from "lucide-react"

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card"
import { formatRupiah, type FxRate } from "~/lib/economy-types"

export const FxCard = memo(function FxCard({
  rates,
  date,
}: {
  rates: FxRate[]
  date: string | null
}) {
  return (
    <Card className="bg-white/[0.02]">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-sm">
          <Globe2 className="size-4" />
          Valuta asing
        </CardTitle>
        <CardDescription className="text-xs">
          {date
            ? `Kurs referensi ECB ${date} · bukan kurs transaksi`
            : "Kurs referensi harian ECB"}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {rates.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            Kurs tidak tersedia saat ini.
          </p>
        ) : (
          <ul className="flex flex-col divide-y divide-white/5">
            {rates.map((rate) => (
              <li
                key={rate.code}
                className="flex items-center justify-between gap-3 py-2"
              >
                <span className="flex min-w-0 flex-col">
                  <span className="text-xs font-medium">{rate.code}</span>
                  <span className="truncate text-[11px] text-muted-foreground">
                    {rate.name}
                  </span>
                </span>
                <span className="whitespace-nowrap text-right text-xs font-medium tabular-nums">
                  {formatRupiah(
                    rate.idrPerUnit,
                    rate.idrPerUnit < 1000 ? 2 : 0
                  )}
                </span>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-3 text-[11px] text-muted-foreground">
          IDR per 1 unit mata uang. Sumber: Frankfurter (ECB).
        </p>
      </CardContent>
    </Card>
  )
})
