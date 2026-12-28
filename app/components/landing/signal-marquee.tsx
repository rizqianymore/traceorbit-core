import { Container, Section, SectionHeading } from "~/components/landing/container"

const signals = [
  {
    source: "BMKG",
    summary:
      "Data gempa terkini Indonesia lengkap dengan magnitudo, kedalaman, koordinat lokasi, dan status potensi tsunami yang dibaca langsung di peta.",
  },
  {
    source: "Open-Meteo",
    summary:
      "Pemantauan suhu, kelembapan, arah dan kecepatan angin, curah hujan, serta kualitas udara PM2.5 dan AQI di 21 kota besar.",
  },
  {
    source: "OpenSky & ADSB.lol",
    summary:
      "Posisi pesawat ADS-B wilayah udara Indonesia dengan ketinggian, kecepatan jelajah, arah terbang, dan jalur pergerakan.",
  },
  {
    source: "TradingView Scanner",
    summary:
      "Kuotasi Brent, WTI, gas alam, emas, perak, IHSG, yield SUN 10 tahun, serta pergerakan saham energi domestik.",
  },
  {
    source: "Frankfurter (ECB)",
    summary:
      "Kurs referensi harian terhadap rupiah untuk USD, EUR, SGD, JPY, dan mata uang mitra dagang utama.",
  },
  {
    source: "CISA KEV",
    summary:
      "Katalog kerentanan yang aktif dieksploitasi untuk memantau risiko teknis pada layanan dan infrastruktur digital.",
  },
  {
    source: "World Bank Open Data",
    summary:
      "Indikator makroekonomi tahunan Indonesia seperti pertumbuhan PDB dan inflasi sebagai konteks jangka menengah.",
  },
  {
    source: "RSS Media Nasional & Global",
    summary:
      "Aliran judul berita ekonomi, pasar, dan geopolitik dari sumber media Indonesia maupun internasional dengan waktu terbit WIB.",
  },
]

const track = [...signals, ...signals]

export function SignalMarquee() {
  return (
    <Section id="sumber-sinyal">
      <style>{`
        @keyframes tr-signal-scroll {
          from { transform: translateX(0); }
          to { transform: translateX(-50%); }
        }
        .tr-signal-track {
          display: flex;
          width: max-content;
          gap: 1.25rem;
          animation: tr-signal-scroll 48s linear infinite;
        }
        .tr-signal-wrap:hover .tr-signal-track {
          animation-play-state: paused;
        }
        @media (prefers-reduced-motion: reduce) {
          .tr-signal-track {
            animation: none;
          }
        }
      `}</style>

      <Container className="flex flex-col gap-10">
        <SectionHeading
          eyebrow="Sumber terhubung"
          title="Data nyata yang dibaca Trace AI."
          description="Seluruh analisis, overlay peta, dan rantai dampak dibangun dari feed publik yang benar-benar terhubung di aplikasi ini."
        />
      </Container>

      <div className="tr-signal-wrap mt-10 w-full overflow-hidden">
        <div className="tr-signal-track">
          {track.map((item, idx) => (
            <article
              key={`${item.source}-${idx}`}
              className="flex min-h-[19rem] w-[17.5rem] shrink-0 flex-col justify-between bg-card p-6 sm:min-h-[21rem] sm:w-[20rem] sm:p-7"
              style={{
                clipPath: "polygon(0 0, 86% 0, 100% 14%, 100% 100%, 0 100%)",
              }}
            >
              <p className="text-sm font-medium tracking-wide text-foreground">
                {item.source}
              </p>
              <p className="text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
                {item.summary}
              </p>
            </article>
          ))}
        </div>
      </div>
    </Section>
  )
}
