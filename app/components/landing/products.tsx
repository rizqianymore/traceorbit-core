import {
  lazy,
  Suspense,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from "react"
import { LineChart, Lock, Radar, ShieldCheck } from "lucide-react"

import {
  Container,
  Section,
  SectionHeading,
} from "~/components/landing/container"

const TracemarkChart = lazy(
  () => import("~/components/landing/products/tracemark-chart")
)
const GravitonShieldDiagram = lazy(
  () => import("~/components/landing/products/gravitonshield-diagram")
)
const CoreMap = lazy(() => import("~/components/landing/products/core-map"))
const SentinelTimeline = lazy(
  () => import("~/components/landing/products/sentinel-timeline")
)

const products = [
  {
    id: "tracemark",
    name: "TraceOrbit Tracemark",
    tag: "Analisa Pasar",
    description:
      "Memantau pergerakan IHSG, kurs referensi ECB (USD/IDR, EUR/IDR, SGD/IDR), yield SUN 10 tahun, komoditas energi (Brent, WTI, gas alam), serta logam mulia secara live untuk membaca tekanan pasar domestik.",
    icon: LineChart,
    hint: "Pilih instrumen dan rentang, lalu sorot grafik untuk membaca titik data.",
  },
  {
    id: "gravitonshield",
    name: "GravitonShield OS",
    tag: "Keamanan OS",
    description:
      "Konsep lingkungan kerja terisolasi dengan proteksi anti-spyware, pembatasan akses proses, dan enkripsi disk penuh untuk melindungi perangkat analis saat menangani data sensitif di lapangan.",
    icon: Lock,
    hint: "Pilih node diagram untuk membaca fungsi tiap lapisan proteksi.",
  },
  {
    id: "core",
    name: "TraceOrbit Core",
    tag: "Peta Live",
    description:
      "Menyatukan data gempa BMKG, cuaca dan AQI Open-Meteo di 21 kota, posisi pesawat ADS-B, kerentanan CISA KEV, serta RSS berita nasional dan global ke dalam satu peta situasi interaktif.",
    icon: Radar,
    hint: "Arahkan ke penanda gempa untuk melihat magnitudo, kedalaman, dan waktu.",
  },
  {
    id: "sentinel",
    name: "TraceOrbit Sentinel",
    tag: "AI & Audit",
    description:
      "Asisten Trace AI yang menganalisis sinyal aktif, menyusun peta koneksi dampak ekonomi, menggambar overlay risiko langsung di peta, dan mencatat setiap persetujuan analis ke log audit Supabase.",
    icon: ShieldCheck,
    hint: "Buka tahap alur untuk melihat urutan investigasi dan gerbang persetujuan.",
  },
] as const

type ProductId = (typeof products)[number]["id"]

const VIZ: Record<ProductId, React.ComponentType<{ visible: boolean }>> = {
  tracemark: TracemarkChart,
  gravitonshield: GravitonShieldDiagram,
  core: CoreMap,
  sentinel: SentinelTimeline,
}

export function Products() {
  const [activeId, setActiveId] = useState<ProductId>("tracemark")
  const [visible, setVisible] = useState(false)
  const [mounted, setMounted] = useState(false)
  const [indicator, setIndicator] = useState({
    left: 0,
    width: 0,
    ready: false,
  })
  const sectionRef = useRef<HTMLDivElement>(null)
  const listRef = useRef<HTMLDivElement>(null)

  useEffect(() => setMounted(true), [])

  useEffect(() => {
    const element = sectionRef.current
    if (!element) return
    const observer = new IntersectionObserver(
      (entries) => setVisible(entries.some((entry) => entry.isIntersecting)),
      { rootMargin: "120px 0px" }
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const list = listRef.current
    if (!list) return
    const measure = () => {
      const active = list.querySelector<HTMLElement>(
        `[data-product-tab="${activeId}"]`
      )
      if (!active) return
      setIndicator({
        left: active.offsetLeft,
        width: active.offsetWidth,
        ready: true,
      })
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(list)
    window.addEventListener("resize", measure)
    return () => {
      observer.disconnect()
      window.removeEventListener("resize", measure)
    }
  }, [activeId])

  const active =
    products.find((product) => product.id === activeId) ?? products[0]
  const Viz = VIZ[active.id]

  const moveTo = (index: number) => {
    const product = products[(index + products.length) % products.length]
    setActiveId(product.id)
    listRef.current
      ?.querySelector<HTMLElement>(`[data-product-tab="${product.id}"]`)
      ?.focus()
  }

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const index = products.findIndex((product) => product.id === activeId)
    if (event.key === "ArrowRight") {
      event.preventDefault()
      moveTo(index + 1)
    } else if (event.key === "ArrowLeft") {
      event.preventDefault()
      moveTo(index - 1)
    } else if (event.key === "Home") {
      event.preventDefault()
      moveTo(0)
    } else if (event.key === "End") {
      event.preventDefault()
      moveTo(products.length - 1)
    }
  }

  return (
    <Section id="produk" className="tr-products-section">
      <Container>
        <div ref={sectionRef} className="flex flex-col gap-8 sm:gap-10">
          <SectionHeading
            eyebrow="Produk"
            title="Empat modul utama TraceOrbit."
            description="Fokus pada data pasar, korelasi peta, dan jejak keputusan yang bisa diaudit."
          />

          <div className="flex flex-col gap-6">
            <div
              ref={listRef}
              role="tablist"
              aria-label="Modul TraceOrbit"
              onKeyDown={onKeyDown}
              className="tr-product-tabs relative flex gap-1 overflow-x-auto border-b border-white/14 pb-0"
            >
              {products.map((product, index) => {
                const selected = product.id === activeId
                return (
                  <button
                    key={product.id}
                    type="button"
                    role="tab"
                    id={`product-tab-${product.id}`}
                    data-product-tab={product.id}
                    aria-selected={selected}
                    aria-controls={`product-panel-${product.id}`}
                    tabIndex={selected ? 0 : -1}
                    onClick={() => setActiveId(product.id)}
                    className={`tr-product-tab relative shrink-0 whitespace-nowrap px-3 py-2.5 text-left transition-colors duration-300 sm:px-4 ${
                      selected
                        ? "text-foreground"
                        : "text-muted-foreground hover:text-foreground/75"
                    }`}
                  >
                    <span className="mr-2 font-mono text-[10px] tabular-nums text-muted-foreground/60">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <span className="text-sm">{product.name}</span>
                  </button>
                )
              })}
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute -bottom-px h-[2px] bg-[var(--brand)] transition-[transform,width] duration-[550ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                  indicator.ready ? "opacity-100" : "opacity-0"
                }`}
                style={{
                  width: `${indicator.width}px`,
                  transform: `translateX(${indicator.left}px)`,
                }}
              />
            </div>

            <div
              id={`product-panel-${active.id}`}
              role="tabpanel"
              aria-labelledby={`product-tab-${active.id}`}
              className="grid gap-6 lg:grid-cols-[minmax(0,0.4fr)_minmax(0,0.6fr)] lg:gap-10"
            >
              <div className="grid self-start lg:sticky lg:top-24">
                {products.map((product) => {
                  const isActive = product.id === active.id
                  return (
                    <div
                      key={product.id}
                      aria-hidden={!isActive}
                      className={`col-start-1 row-start-1 flex flex-col gap-4 ${
                        isActive ? "" : "invisible"
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="tr-product-icon-box inline-flex size-7 items-center justify-center border border-white/15">
                          <product.icon
                            className="size-4 text-muted-foreground"
                            aria-hidden="true"
                          />
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {product.tag}
                        </span>
                      </div>
                      <h3 className="text-xl leading-snug font-medium text-foreground sm:text-2xl">
                        {product.name}
                      </h3>
                      <p className="max-w-md text-sm leading-relaxed text-muted-foreground">
                        {product.description}
                      </p>
                      <p className="max-w-md text-xs leading-relaxed text-muted-foreground/60">
                        {product.hint}
                      </p>
                    </div>
                  )
                })}
              </div>

              <div className="tr-product-viz h-[560px] w-full overflow-y-auto overscroll-contain border border-white/10 bg-[#0a0a0a] p-4 sm:p-5 lg:h-[540px]">
                {mounted ? (
                  <Suspense
                    fallback={
                      <p className="text-xs text-muted-foreground">
                        Memuat visualisasi...
                      </p>
                    }
                  >
                    <Viz visible={visible} />
                  </Suspense>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    Memuat visualisasi...
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </Container>
    </Section>
  )
}
