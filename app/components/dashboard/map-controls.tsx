import {
  CloudSun,
  Layers,
  LoaderCircle,
  MoonStar,
  Newspaper,
  Radar,
  Radio,
  RotateCcw,
  Satellite,
  ShieldAlert,
  SlidersHorizontal,
  Sun,
  Tags,
  TriangleAlert,
  X,
} from "lucide-react"

import type { MapRef } from "~/components/ui/map"
import { LayerSearch, useGeoLayerStore } from "~/components/geospatial"
import type { BasemapMode, MapScenario } from "~/components/geospatial/store"

const buttonClass =
  "flex size-8 items-center justify-center transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset"

const BASEMAPS: Array<{
  id: BasemapMode
  label: string
  icon: React.ReactNode
}> = [
    { id: "dark", label: "Gelap", icon: <MoonStar className="size-3" /> },
    { id: "light", label: "Terang", icon: <Sun className="size-3" /> },
    { id: "satellite", label: "Satelit", icon: <Satellite className="size-3" /> },
  ]

const SCENARIOS: Array<{
  id: MapScenario
  label: string
  icon: React.ReactNode
}> = [
    { id: "indonesia", label: "Indonesia", icon: <Radar className="size-3" /> },
  ]

export function MapControls({
  mapRef,
  layerSidebarOpen,
  onToggleLayerSidebar,
  showLinks,
  showNews,
  newsLoading,
  showZones,
  showAllLabels,
  criticalOnly,
  onToggleLinks,
  onToggleNews,
  onToggleZones,
  onToggleLabels,
  onToggleCritical,
}: {
  mapRef: React.RefObject<MapRef | null>
  layerSidebarOpen: boolean
  onToggleLayerSidebar: () => void
  showLinks: boolean
  showNews: boolean
  newsLoading: boolean
  showZones: boolean
  showAllLabels: boolean
  criticalOnly: boolean
  onToggleLinks: () => void
  onToggleNews: () => void
  onToggleZones: () => void
  onToggleLabels: () => void
  onToggleCritical: () => void
}) {
  const store = useGeoLayerStore()
  const panelOpen = store.mapPanelOpen
  const setPanelOpen = store.setMapPanelOpen

  return (
    <div className="absolute top-2 right-2 z-30 flex items-start gap-2">
      {panelOpen ? (
        <div className="mt-10 w-64 max-w-[calc(100vw-4rem)] rounded-lg border border-border bg-background/95 p-2.5 shadow-lg backdrop-blur">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-[11px] font-medium">Tampilan & layer</p>
            <button
              type="button"
              onClick={() => setPanelOpen(false)}
              aria-label="Tutup pengaturan peta"
              title="Tutup pengaturan peta"
              className="flex size-5 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              <X className="size-3" />
            </button>
          </div>
          <div className="flex flex-col gap-2">
            <div
              role="group"
              aria-label="Skenario pemantauan"
              className="grid grid-cols-1 gap-1 rounded-lg bg-white/[0.03] p-1"
            >
              {SCENARIOS.map((item) => {
                const active = store.scenario === item.id
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      store.setScenario(item.id)
                      store.setLayerQuery("")
                    }}
                    className={`flex items-center justify-center gap-1 rounded-md px-1 py-1 text-[10px] font-medium transition-colors ${active
                        ? "bg-white/10 text-foreground"
                        : "text-muted-foreground hover:text-foreground"
                      }`}
                  >
                    {item.icon}
                    <span className="truncate">{item.label}</span>
                  </button>
                )
              })}
            </div>
            <div
              role="group"
              aria-label="Gaya peta"
              className="grid grid-cols-3 gap-1 rounded-lg bg-white/[0.03] p-1"
            >
              {BASEMAPS.map((basemap) => {
                const active = store.basemap === basemap.id
                return (
                  <button
                    key={basemap.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => store.setBasemap(basemap.id)}
                    className={`flex items-center justify-center gap-1 rounded-md px-1 py-1 text-[10px] font-medium transition-colors ${active
                        ? "bg-white/10 text-foreground"
                        : "text-muted-foreground hover:text-foreground"
                      }`}
                  >
                    {basemap.icon}
                    {basemap.label}
                  </button>
                )
              })}
            </div>
            <LayerSearch
              value={store.layerQuery}
              onChange={(value) => {
                store.setLayerQuery(value)
                if (value.trim()) store.setLayerSidebarOpen(true)
              }}
            />
            <button
              type="button"
              onClick={store.resetLayers}
              className="flex items-center justify-center gap-1 rounded-md border border-border/60 px-2 py-1 text-[10px] text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              <RotateCcw className="size-3" />
              Reset layer
            </button>
          </div>
        </div>
      ) : null}

      <div className="flex flex-col overflow-hidden rounded-md border border-border bg-background shadow-sm [&>button:not(:last-child)]:border-b [&>button:not(:last-child)]:border-border">
        <button
          type="button"
          title={
            panelOpen ? "Tutup pengaturan peta" : "Buka pengaturan peta & layer"
          }
          aria-label={
            panelOpen ? "Tutup pengaturan peta" : "Buka pengaturan peta & layer"
          }
          aria-pressed={panelOpen}
          onClick={() => setPanelOpen(!panelOpen)}
          className={`${buttonClass} ${panelOpen ? "bg-accent text-foreground" : "text-muted-foreground"
            }`}
        >
          <SlidersHorizontal className="size-4" />
        </button>
        <button
          type="button"
          title={
            layerSidebarOpen
              ? "Sembunyikan panel layer"
              : "Tampilkan panel layer"
          }
          aria-label={
            layerSidebarOpen
              ? "Sembunyikan panel layer"
              : "Tampilkan panel layer"
          }
          aria-pressed={layerSidebarOpen}
          onClick={onToggleLayerSidebar}
          className={`${buttonClass} ${layerSidebarOpen
              ? "bg-accent text-foreground"
              : "text-muted-foreground"
            }`}
        >
          <Layers className="size-4" />
        </button>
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
          className={`${buttonClass} ${showLinks ? "bg-accent text-foreground" : "text-muted-foreground"
            }`}
        >
          <Radio className="size-4" />
        </button>
        <button
          type="button"
          title={showNews ? "Sembunyikan berita" : "Tampilkan berita"}
          aria-label={showNews ? "Sembunyikan berita" : "Tampilkan berita"}
          aria-pressed={showNews}
          onClick={onToggleNews}
          className={`${buttonClass} ${showNews ? "bg-accent text-foreground" : "text-muted-foreground"
            }`}
        >
          {newsLoading ? (
            <LoaderCircle className="size-4 animate-spin" />
          ) : (
            <Newspaper className="size-4" />
          )}
        </button>
        <button
          type="button"
          title={
            showZones
              ? "Sembunyikan zona terdampak"
              : "Tampilkan zona terdampak"
          }
          aria-label={
            showZones
              ? "Sembunyikan zona terdampak"
              : "Tampilkan zona terdampak"
          }
          aria-pressed={showZones}
          onClick={onToggleZones}
          className={`${buttonClass} ${showZones ? "bg-accent text-foreground" : "text-muted-foreground"
            }`}
        >
          <Radar className="size-4" />
        </button>
        <button
          type="button"
          title={showAllLabels ? "Sembunyikan label" : "Tampilkan semua label"}
          aria-label={
            showAllLabels ? "Sembunyikan label" : "Tampilkan semua label"
          }
          aria-pressed={showAllLabels}
          onClick={onToggleLabels}
          className={`${buttonClass} ${showAllLabels
              ? "bg-accent text-foreground"
              : "text-muted-foreground"
            }`}
        >
          <Tags className="size-4" />
        </button>
        <button
          type="button"
          title={
            criticalOnly ? "Tampilkan semua risiko" : "Fokus risiko tinggi"
          }
          aria-label={
            criticalOnly ? "Tampilkan semua risiko" : "Fokus risiko tinggi"
          }
          aria-pressed={criticalOnly}
          onClick={onToggleCritical}
          className={`${buttonClass} ${criticalOnly ? "bg-accent text-foreground" : "text-muted-foreground"
            }`}
        >
          <TriangleAlert className="size-4" />
        </button>
      </div>
    </div>
  )
}
