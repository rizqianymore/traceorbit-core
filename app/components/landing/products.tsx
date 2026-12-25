import { LineChart, Lock, Radar, ShieldCheck } from "lucide-react"
import type {
  AnimationEvent as ReactAnimationEvent,
  PointerEvent as ReactPointerEvent,
} from "react"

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
    iconKind: "tracemark",
  },
  {
    name: "GravitonShield OS",
    tag: "Anti-Spyware OS",
    description:
      "Sistem operasi hardened berbasis isolasi proses, proteksi anti-spyware tingkat kernel, firewall ketat, dan enkripsi disk penuh agar perangkat analis tetap aman dari penyadapan di lapangan.",
    icon: Lock,
    iconKind: "lock",
  },
  {
    name: "TraceOrbit Core",
    tag: "Korelasi Data",
    description:
      "Menyatukan data sensor lapangan, log jaringan, feed berita ekonomi, dan titik geospasial (termasuk zona merah dan jalur logistik) ke dalam satu peta situasi yang utuh dan mudah dibaca.",
    icon: Radar,
    iconKind: "radar",
  },
  {
    name: "TraceOrbit Sentinel",
    tag: "Respons & Audit",
    description:
      "Asisten AI operasional yang menganalisis anomali, menyusun rekomendasi taktis dengan referensi lokasi langsung di peta, dan mencatat setiap persetujuan manusia ke dalam jejak audit permanen.",
    icon: ShieldCheck,
    iconKind: "shield",
  },
]

function setSpotlight(event: ReactPointerEvent<HTMLElement>) {
  const rect = event.currentTarget.getBoundingClientRect()
  event.currentTarget.style.setProperty(
    "--tr-mx",
    `${event.clientX - rect.left}px`
  )
  event.currentTarget.style.setProperty(
    "--tr-my",
    `${event.clientY - rect.top}px`
  )
}

function handlePointerEnter(event: ReactPointerEvent<HTMLElement>) {
  if (event.pointerType !== "mouse") return

  setSpotlight(event)
  const row = event.currentTarget
  if (row.querySelector(".tr-prod-radar-sweep, .tr-prod-icon--shield")) {
    row.classList.add("is-icon-animating")
  }
}

function handlePointerMove(event: ReactPointerEvent<HTMLElement>) {
  if (event.pointerType !== "mouse") return

  setSpotlight(event)
}

function handleIconAnimationEnd(event: ReactAnimationEvent<HTMLElement>) {
  if (
    event.animationName === "tr-prod-radar-sweep" ||
    event.animationName === "tr-prod-shield-pulse"
  ) {
    event.currentTarget.classList.remove("is-icon-animating")
  }
}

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

        <Stagger>
          {products.map((product, index) => {
            const Icon = product.icon
            return (
              <StaggerItem key={product.name}>
                <article
                  className="tr-product-row grid gap-4 py-8 md:grid-cols-[3rem_minmax(0,1fr)_minmax(0,1.6fr)] md:gap-8"
                  onPointerEnter={handlePointerEnter}
                  onPointerMove={handlePointerMove}
                  onAnimationEnd={handleIconAnimationEnd}
                >
                  <span className="tr-prod-num text-sm text-muted-foreground tabular-nums">
                    0{index + 1}
                  </span>
                  <div className="flex flex-col gap-2">
                    <span className="tr-prod-icon-box">
                      <Icon
                        className={`tr-prod-icon tr-prod-icon--${product.iconKind}`}
                        strokeWidth={1.5}
                      />
                      {product.iconKind === "radar" ? (
                        <span
                          className="tr-prod-radar-sweep"
                          aria-hidden="true"
                        />
                      ) : null}
                    </span>
                    <h3 className="tr-prod-name text-lg font-medium tracking-tight sm:text-xl">
                      {product.name}
                    </h3>
                    <p className="tr-prod-tag text-sm text-muted-foreground">
                      {product.tag}
                    </p>
                  </div>
                  <p className="tr-prod-desc max-w-2xl text-base leading-relaxed text-muted-foreground">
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
