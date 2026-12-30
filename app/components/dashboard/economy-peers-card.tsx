import { memo } from "react"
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

export const PeersCard = memo(function PeersCard({
  peers,
}: {
  peers: PeerEconomy[]
}) {
  return (
    <Card className="bg-white/[0.02]">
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
          <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
            <table className="w-full min-w-[420px] text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 text-muted-foreground">
                  <th className="pb-2 pr-3 font-medium">Negara</th>
                  <th className="pb-2 px-2 text-right font-medium">PDB</th>
                  <th className="pb-2 px-2 text-right font-medium whitespace-nowrap">
                    PDB/kapita
                  </th>
                  <th className="pb-2 px-2 text-right font-medium">Inflasi</th>
                  <th className="pb-2 pl-2 text-right font-medium">Tahun</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {peers.map((peer) => {
                  const isIndonesia = peer.code === "IDN" || peer.code === "ID"
                  return (
                    <tr
                      key={peer.code}
                      className={isIndonesia ? "bg-white/[0.04]" : undefined}
                    >
                      <td className="py-2 pr-3 whitespace-nowrap">
                        <span className="font-medium">{peer.name}</span>
                        <span className="ml-1.5 text-[11px] text-muted-foreground">
                          {peer.code}
                        </span>
                      </td>
                      <td className="py-2 px-2 text-right tabular-nums whitespace-nowrap">
                        <Change
                          value={peer.gdpGrowth}
                          className="justify-end"
                        />
                      </td>
                      <td className="py-2 px-2 text-right tabular-nums whitespace-nowrap">
                        {peer.gdpPerCapitaUsd !== null
                          ? `US$${formatCompact(peer.gdpPerCapitaUsd)}`
                          : "—"}
                      </td>
                      <td className="py-2 px-2 text-right tabular-nums whitespace-nowrap">
                        {peer.inflation !== null
                          ? `${formatNumber(peer.inflation, 1)}%`
                          : "—"}
                      </td>
                      <td className="py-2 pl-2 text-right text-muted-foreground tabular-nums whitespace-nowrap">
                        {peer.year ?? "—"}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  )
})
