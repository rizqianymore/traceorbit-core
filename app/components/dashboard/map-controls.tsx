import { CloudSun, Radio, RotateCcw, Tags, TriangleAlert } from "lucide-react"

import type { MapRef } from "~/components/ui/map"

const buttonClass =
  "flex size-8 items-center justify-center transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset"

export function MapControls({
  mapRef,
  showLinks,
  showAllLabels,
  criticalOnly,
  onToggleLinks,
  onToggleLabels,
  onToggleCritical,
}: {
  mapRef: React.RefObject<MapRef | null>
  showLinks: boolean
  showAllLabels: boolean
  criticalOnly: boolean
  onToggleLinks: () => void
  onToggleLabels: () => void
  onToggleCritical: () => void
}) {
  return (
    <div className="absolute top-2 right-2 z-10 flex flex-col overflow-hidden rounded-md border border-border bg-background shadow-sm [&>button:not(:last-child)]:border-b [&>button:not(:last-child)]:border-border">
      <button
        type="button"
        title="Perbesar (Zoom In)"
        aria-label="Perbesar"
        onClick={() => mapRef.current?.zoomIn({ duration: 300 })}
        className={buttonClass}
      >
        <span className="text-sm font-medium">+</span>
      </button>
      <button
        type="button"
        title="Perkecil (Zoom Out)"
        aria-label="Perkecil"
        onClick={() => mapRef.current?.zoomOut({ duration: 300 })}
        className={buttonClass}
      >
        <span className="text-sm font-medium">−</span>
      </button>
      <button
        type="button"
        title="Tampilan 3D (Pitch 45°)"
        aria-label="Tampilan 3D"
        onClick={() =>
          mapRef.current?.easeTo({
            pitch: mapRef.current.getPitch() > 10 ? 0 : 45,
            duration: 500,
          })
        }
        className={`${buttonClass} text-[11px] font-medium`}
      >
        3D
      </button>
      <button
        type="button"
        title="Fokus Papua (Redzone)"
        aria-label="Fokus Papua"
        onClick={() =>
          mapRef.current?.flyTo({
            center: [138.5, -3.5],
            zoom: 6.2,
            duration: 800,
          })
        }
        className={`${buttonClass} text-[10px] font-medium text-red-400`}
      >
        RZ
      </button>
      <button
        type="button"
        title="Kembali ke Indonesia"
        aria-label="Kembali ke Indonesia"
        onClick={() =>
          mapRef.current?.flyTo({
            center: [118, -2.5],
            zoom: 4.2,
            bearing: 0,
            pitch: 0,
            duration: 700,
          })
        }
        className={buttonClass}
      >
        <RotateCcw className="size-4" />
      </button>
      <button
        type="button"
        title="Fokus Jakarta"
        aria-label="Fokus Jakarta"
        onClick={() =>
          mapRef.current?.flyTo({
            center: [106.8456, -6.2088],
            zoom: 9.6,
            duration: 700,
          })
        }
        className={buttonClass}
      >
        <CloudSun className="size-4" />
      </button>
      <button
        type="button"
        title={showLinks ? "Sembunyikan koneksi" : "Tampilkan koneksi"}
        aria-label={showLinks ? "Sembunyikan koneksi" : "Tampilkan koneksi"}
        aria-pressed={showLinks}
        onClick={onToggleLinks}
        className={`${buttonClass} ${
          showLinks ? "bg-accent text-foreground" : "text-muted-foreground"
        }`}
      >
        <Radio className="size-4" />
      </button>
      <button
        type="button"
        title={showAllLabels ? "Sembunyikan label" : "Tampilkan semua label"}
        aria-label={
          showAllLabels ? "Sembunyikan label" : "Tampilkan semua label"
        }
        aria-pressed={showAllLabels}
        onClick={onToggleLabels}
        className={`${buttonClass} ${
          showAllLabels ? "bg-accent text-foreground" : "text-muted-foreground"
        }`}
      >
        <Tags className="size-4" />
      </button>
      <button
        type="button"
        title={criticalOnly ? "Tampilkan semua risiko" : "Fokus risiko tinggi"}
        aria-label={
          criticalOnly ? "Tampilkan semua risiko" : "Fokus risiko tinggi"
        }
        aria-pressed={criticalOnly}
        onClick={onToggleCritical}
        className={`${buttonClass} ${
          criticalOnly ? "bg-accent text-foreground" : "text-muted-foreground"
        }`}
      >
        <TriangleAlert className="size-4" />
      </button>
    </div>
  )
}
