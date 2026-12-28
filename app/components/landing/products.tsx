import { LineChart, Lock, Radar, ShieldCheck } from "lucide-react"

import {
  Container,
  Section,
  SectionHeading,
} from "~/components/landing/container"

const products = [
  {
    name: "TraceOrbit Tracemark",
    tag: "Analisa Pasar",
    description:
      "Memantau pergerakan IHSG, kurs referensi ECB (USD/IDR, EUR/IDR, SGD/IDR), yield SUN 10 tahun, komoditas energi (Brent, WTI, gas alam), serta logam mulia secara live untuk membaca tekanan pasar domestik.",
    icon: LineChart,
  },
  {
    name: "GravitonShield OS",
    tag: "Keamanan OS",
    description:
      "Konsep lingkungan kerja terisolasi dengan proteksi anti-spyware, pembatasan akses proses, dan enkripsi disk penuh untuk melindungi perangkat analis saat menangani data sensitif di lapangan.",
    icon: Lock,
  },
  {
    name: "TraceOrbit Core",
    tag: "Peta Live",
    description:
      "Menyatukan data gempa BMKG, cuaca dan AQI Open-Meteo di 21 kota, posisi pesawat ADS-B, kerentanan CISA KEV, serta RSS berita nasional dan global ke dalam satu peta situasi interaktif.",
    icon: Radar,
  },
  {
    name: "TraceOrbit Sentinel",
    tag: "AI & Audit",
    description:
      "Asisten Trace AI yang menganalisis sinyal aktif, menyusun peta koneksi dampak ekonomi, menggambar overlay risiko langsung di peta, dan mencatat setiap persetujuan analis ke log audit Supabase.",
    icon: ShieldCheck,
  },
]

export function Products() {
  return (
    <Section id="produk">
      <Container className="flex flex-col gap-10">
        <SectionHeading
          eyebrow="Produk"
          title="Empat modul utama TraceOrbit."
          description="Fokus pada data pasar, korelasi peta, dan jejak keputusan yang bisa diaudit."
        />

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {products.map((product) => {
            const Icon = product.icon
            return (
              <article
                key={product.name}
                className="flex min-h-[19rem] flex-col justify-between bg-card p-6 sm:min-h-[21rem] sm:p-7"
                style={{
                  clipPath: "polygon(0 0, 86% 0, 100% 14%, 100% 100%, 0 100%)",
                }}
              >
                <div className="flex flex-col gap-3">
                  <Icon
                    className="size-5 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <div className="flex flex-col gap-1">
                    <h3 className="text-base font-medium text-foreground">
                      {product.name}
                    </h3>
                    <span className="text-xs text-muted-foreground">
                      {product.tag}
                    </span>
                  </div>
                </div>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {product.description}
                </p>
              </article>
            )
          })}
        </div>
      </Container>
    </Section>
  )
}
