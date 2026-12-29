import {
  Activity,
  ArrowLeftRight,
  ChartCandlestick,
  CloudSun,
  Landmark,
  Plane,
  Rss,
  ShieldAlert,
  type LucideIcon,
} from "lucide-react"

export type SourceIllustration =
  | "seismic"
  | "weather"
  | "flight"
  | "market"
  | "currency"
  | "shield"
  | "economy"
  | "news"

export type ConnectedSource = {
  id: string
  source: string
  category: string
  summary: string
  icon: LucideIcon
  illustration: SourceIllustration
}

export const CONNECTED_SOURCES: ConnectedSource[] = [
  {
    id: "bmkg",
    source: "BMKG",
    category: "Aktivitas seismik",
    summary:
      "Data gempa terkini Indonesia lengkap dengan magnitudo, kedalaman, koordinat lokasi, dan status potensi tsunami yang dibaca langsung di peta.",
    icon: Activity,
    illustration: "seismic",
  },
  {
    id: "open-meteo",
    source: "Open-Meteo",
    category: "Cuaca & kualitas udara",
    summary:
      "Pemantauan suhu, kelembapan, arah dan kecepatan angin, curah hujan, serta kualitas udara PM2.5 dan AQI di 21 kota besar.",
    icon: CloudSun,
    illustration: "weather",
  },
  {
    id: "opensky",
    source: "OpenSky & ADSB.lol",
    category: "Jalur penerbangan",
    summary:
      "Posisi pesawat ADS-B wilayah udara Indonesia dengan ketinggian, kecepatan jelajah, arah terbang, dan jalur pergerakan.",
    icon: Plane,
    illustration: "flight",
  },
  {
    id: "tradingview",
    source: "TradingView Scanner",
    category: "Pergerakan pasar",
    summary:
      "Kuotasi Brent, WTI, gas alam, emas, perak, IHSG, yield SUN 10 tahun, serta pergerakan saham energi domestik.",
    icon: ChartCandlestick,
    illustration: "market",
  },
  {
    id: "frankfurter",
    source: "Frankfurter (ECB)",
    category: "Kurs rupiah",
    summary:
      "Kurs referensi harian terhadap rupiah untuk USD, EUR, SGD, JPY, dan mata uang mitra dagang utama.",
    icon: ArrowLeftRight,
    illustration: "currency",
  },
  {
    id: "cisa-kev",
    source: "CISA KEV",
    category: "Risiko keamanan",
    summary:
      "Katalog kerentanan yang aktif dieksploitasi untuk memantau risiko teknis pada layanan dan infrastruktur digital.",
    icon: ShieldAlert,
    illustration: "shield",
  },
  {
    id: "world-bank",
    source: "World Bank Open Data",
    category: "Indikator ekonomi",
    summary:
      "Indikator makroekonomi tahunan Indonesia seperti pertumbuhan PDB dan inflasi sebagai konteks jangka menengah.",
    icon: Landmark,
    illustration: "economy",
  },
  {
    id: "rss",
    source: "RSS Media Nasional & Global",
    category: "Arus informasi",
    summary:
      "Aliran judul berita ekonomi, pasar, dan geopolitik dari sumber media Indonesia maupun internasional dengan waktu terbit WIB.",
    icon: Rss,
    illustration: "news",
  },
]
