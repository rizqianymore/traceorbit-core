import { LineChart, Lock, Radar, ShieldCheck } from "lucide-react"

import { Card } from "~/components/landing/card"
import {
  Container,
  Section,
  SectionHeading,
} from "~/components/landing/container"
import { Reveal, Stagger, StaggerItem } from "~/components/landing/motion"

const products = [
  {
    name: "TraceOrbit Tracemark",
    tag: "Analisa Market",
    description:
      "Memantau pergerakan pasar modal, kurs valas (USD/IDR, EUR/IDR, SGD/IDR), aliran modal lintas wilayah, dan eksposur risiko kredit sektor strategis secara real-time untuk pengambilan keputusan cepat.",
    icon: LineChart,
  },
  {
    name: "GravitonShield OS",
    tag: "Anti-Spyware OS",
    description:
      "Sistem operasi hardened berbasis isolasi proses, proteksi anti-spyware tingkat kernel, firewall ketat, dan enkripsi disk penuh agar perangkat analis tetap aman dari penyadapan di lapangan.",
    icon: Lock,
  },
  {
    name: "TraceOrbit Core",
    tag: "Korelasi Data",
    description:
      "Menyatukan data sensor lapangan, log jaringan, feed berita ekonomi, dan titik geospasial (termasuk zona merah dan jalur logistik) ke dalam satu peta situasi yang utuh dan mudah dibaca.",
    icon: Radar,
  },
  {
    name: "TraceOrbit Sentinel",
    tag: "Respons & Audit",
    description:
      "Asisten AI operasional yang menganalisis anomali, menyusun rekomendasi taktis dengan referensi lokasi langsung di peta, dan mencatat setiap persetujuan manusia ke dalam jejak audit permanen.",
    icon: ShieldCheck,
  },
]

export function Products() {
  return (
    <Section id="produk">
      <Container className="flex flex-col gap-12">
        <Reveal>
          <SectionHeading
            eyebrow="Produk"
            title="Ekosistem TraceOrbit untuk analisis dan pertahanan."
            description="Perangkat lunak dan sistem operasi yang dirancang untuk membaca pasar, menghubungkan sinyal, dan melindungi operasi Anda."
          />
        </Reveal>

        <Stagger className="grid gap-4 sm:grid-cols-2">
          {products.map((product) => {
            const Icon = product.icon
            return (
              <StaggerItem key={product.name}>
                <Card className="flex h-full flex-col gap-3 p-5 sm:p-6">
                  <div className="flex items-start gap-2.5">
                    <Icon
                      className="mt-0.5 size-5 shrink-0 text-muted-foreground"
                      strokeWidth={1.5}
                    />
                    <div className="flex flex-col gap-0.5">
                      <h3 className="text-lg font-medium tracking-tight">
                        {product.name}
                      </h3>
                      <p className="text-xs text-muted-foreground">
                        {product.tag}
                      </p>
                    </div>
                  </div>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {product.description}
                  </p>
                </Card>
              </StaggerItem>
            )
          })}
        </Stagger>
      </Container>
    </Section>
  )
}
