import { Globe2 } from "lucide-react"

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
  type PeerEconomy,
} from "~/lib/economy-types"

export function PeersCard({ peers }: { peers: PeerEconomy[] }) {
  return (
    <Card className="border-white/10 bg-white/[0.02]">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-sm">
          <Globe2 className="size-4" />
          Pembanding ASEAN
        </CardTitle>
        <CardDescription className="text-xs">
          World Bank · pertumbuhan PDB, PDB per kapita, dan inflasi tahun
          terakhir yang tersedia
        </CardDescription>
      </CardHeader>
      <CardContent>
        {peers.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            Data pembanding tidak tersedia saat ini.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[10px]">
              <thead>
                <tr className="text-muted-foreground">
                  <th className="pb-1 font-medium">Negara</th>
                  <th className="pb-1 text-right font-medium">PDB</th>
                  <th className="pb-1 text-right font-medium">PDB/kapita</th>
                  <th className="pb-1 text-right font-medium">Inflasi</th>
                  <th className="pb-1 text-right font-medium">Tahun</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {peers.map((peer) => (
                  <tr key={peer.code}>
                    <td className="py-1.5">
                      <span className="font-medium">{peer.name}</span>
                      <span className="ml-1 text-muted-foreground">
                        {peer.code}
                      </span>
                    </td>
                    <td className="py-1.5 text-right tabular-nums">
                      <Change
                        value={peer.gdpGrowth}
                        className="justify-end"
                      />
                    </td>
                    <td className="py-1.5 text-right tabular-nums">
                      {peer.gdpPerCapitaUsd !== null
                        ? `US$${formatCompact(peer.gdpPerCapitaUsd)}`
                        : "—"}
                    </td>
                    <td className="py-1.5 text-right tabular-nums">
                      {peer.inflation !== null
                        ? `${formatNumber(peer.inflation, 1)}%`
                        : "—"}
                    </td>
                    <td className="py-1.5 text-right text-muted-foreground tabular-nums">
                      {peer.year ?? "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
