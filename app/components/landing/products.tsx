import { LineChart, Lock, Radar, ShieldCheck } from "lucide-react"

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
    <Section id="produk" className="border-t border-border/60">
      <Container className="flex flex-col gap-12">
        <Reveal>
          <SectionHeading
            eyebrow="Produk"
            title="Ekosistem TraceOrbit untuk analisis dan pertahanan."
            description="Perangkat lunak dan sistem operasi yang dirancang untuk membaca pasar, menghubungkan sinyal, dan melindungi operasi Anda."
          />
        </Reveal>

        <Stagger className="border-t border-border/60">
          {products.map((product, index) => {
            const Icon = product.icon
            return (
              <StaggerItem key={product.name}>
                <article className="grid gap-4 border-b border-border/60 py-8 md:grid-cols-[3rem_minmax(0,1fr)_minmax(0,1.6fr)] md:gap-8">
                  <span className="text-sm text-muted-foreground tabular-nums">
                    0{index + 1}
                  </span>
                  <div className="flex flex-col gap-2">
                    <Icon
                      className="size-6 shrink-0 text-muted-foreground"
                      strokeWidth={1.5}
                    />
                    <h3 className="text-lg font-medium tracking-tight sm:text-xl">
                      {product.name}
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      {product.tag}
                    </p>
                  </div>
                  <p className="max-w-2xl text-base leading-relaxed text-muted-foreground">
                    {product.description}
                  </p>
                </article>
              </StaggerItem>
            )
          })}
        </Stagger>
      </Container>
    </Section>
  )
}
