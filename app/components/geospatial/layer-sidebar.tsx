import { useMemo, useState, type ReactNode } from "react"
import {
  Activity,
  ChevronDown,
  ChevronRight,
  Circle,
  CircleDot,
  CloudSun,
  Compass,
  Crosshair,
  Eye,
  EyeOff,
  Fan,
  Grid3x3,
  Hexagon,
  Layers,
  Link2,
  LoaderCircle,
  Navigation,
  Newspaper,
  PanelLeftClose,
  Plane,
  Radar,
  RotateCcw,
  Search,
  Shapes,
  ShieldAlert,
  Tags,
  Wind,
  TrendingUp,
  TriangleAlert,
} from "lucide-react"

import { Switch } from "~/components/ui/switch"
import { ALL_CATEGORIES, useGeoLayerStore } from "~/components/geospatial/store"
import {
  categoryColor,
  categoryLabel,
  type LiveCategory,
  type LiveSignal,
  type LiveSnapshot,
} from "~/lib/live-types"
import type { RedZonePlanData } from "~/lib/red-zones"

export function LayerSearch({
  value,
  onChange,
}: {
  value: string
  onChange: (value: string) => void
}) {
  return (
    <label className="relative block">
      <span className="sr-only">Cari layer</span>
      <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Cari layer…"
        aria-label="Cari layer"
        className="h-8 w-full rounded-lg border border-white/10 bg-white/[0.03] pr-2.5 pl-8 text-[11px] text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-white/20 focus:ring-2 focus:ring-ring/40"
      />
    </label>
  )
}

export function LayerVisibility({
  visible,
  label,
  onToggle,
}: {
  visible: boolean
  label: string
  onToggle: () => void
}) {
  const Icon = visible ? Eye : EyeOff
  return (
    <button
      type="button"
      aria-label={visible ? `Sembunyikan ${label}` : `Tampilkan ${label}`}
      aria-pressed={visible}
      title={visible ? `Sembunyikan ${label}` : `Tampilkan ${label}`}
      onClick={onToggle}
      className="flex size-5 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-white/[0.06] hover:text-foreground"
    >
      <Icon className="size-3" />
    </button>
  )
}

export type LayerDefinition = {
  id: string
  label: string
  description?: string
  color?: string
  icon?: ReactNode
  count?: number | string
  checked: boolean
  disabled?: boolean
  loading?: boolean
  auto?: boolean
  onToggle: () => void
}

export function LayerToggle({
  label,
  description,
  color,
  icon,
  count,
  checked,
  disabled,
  loading,
  auto,
  onToggle,
}: LayerDefinition) {
  return (
    <div
      title={
        auto ? "Diatur otomatis oleh sistem sesuai konteks peta" : undefined
      }
      className={`flex items-center gap-2 rounded-lg px-2 py-1.5 transition-colors ${
        disabled ? "opacity-50" : "hover:bg-white/[0.04]"
      }`}
    >
      <span
        className="flex size-5 shrink-0 items-center justify-center rounded-md bg-white/[0.04]"
        style={color ? { color } : undefined}
      >
        {icon ?? (
          <span
            className="size-1.5 rounded-full"
            style={{ backgroundColor: color ?? "currentColor" }}
          />
        )}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[11px] leading-tight font-medium text-foreground/90">
          {label}
        </span>
        {description ? (
          <span className="mt-0.5 block truncate text-[9px] leading-tight text-muted-foreground">
            {description}
          </span>
        ) : null}
      </span>
      {loading ? (
        <LoaderCircle className="size-3 shrink-0 animate-spin text-muted-foreground" />
      ) : count !== undefined ? (
        <span className="shrink-0 rounded-full bg-white/[0.05] px-1.5 py-0.5 text-[9px] tabular-nums text-muted-foreground">
          {count}
        </span>
      ) : null}
      {auto ? (
        <span
          className={`shrink-0 rounded-full px-1.5 py-0.5 text-[8px] leading-none ${
            checked
              ? "bg-muted text-foreground"
              : "bg-white/[0.04] text-muted-foreground"
          }`}
        ></span>
      ) : null}
      <Switch
        size="sm"
        checked={checked}
        disabled={disabled || loading || auto}
        aria-label={`Tampilkan layer ${label}`}
        onCheckedChange={onToggle}
        className="shrink-0"
      />
    </div>
  )
}

export type LayerGroupData = {
  id: string
  label: string
  description?: string
  icon?: ReactNode
  layers: LayerDefinition[]
  visible?: boolean
  onToggleVisibility?: () => void
}

export function LayerGroup({
  group,
  query,
}: {
  group: LayerGroupData
  query: string
}) {
  const [collapsed, setCollapsed] = useState(false)
  const term = query.trim().toLowerCase()
  const layers = term
    ? group.layers.filter((layer) =>
        `${layer.label} ${layer.description ?? ""}`.toLowerCase().includes(term)
      )
    : group.layers

  if (term && layers.length === 0) return null

  const activeCount = layers.filter((layer) => layer.checked).length

  return (
    <section className="flex flex-col gap-0.5">
      <div className="flex items-center gap-1 px-1 py-1">
        <button
          type="button"
          onClick={() => setCollapsed((value) => !value)}
          aria-expanded={!collapsed}
          className="flex min-w-0 flex-1 items-center gap-1.5 rounded-md px-1 py-0.5 text-left transition-colors hover:bg-white/[0.04]"
        >
          {collapsed ? (
            <ChevronRight className="size-3 shrink-0 text-muted-foreground" />
          ) : (
            <ChevronDown className="size-3 shrink-0 text-muted-foreground" />
          )}
          {group.icon ? (
            <span className="text-muted-foreground">{group.icon}</span>
          ) : null}
          <span className="truncate text-[10px] font-medium text-muted-foreground">
            {group.label}
          </span>
          <span className="ml-auto text-[9px] tabular-nums text-muted-foreground/70">
            {activeCount}/{layers.length}
          </span>
        </button>
        {group.onToggleVisibility ? (
          <LayerVisibility
            visible={group.visible ?? true}
            label={group.label}
            onToggle={group.onToggleVisibility}
          />
        ) : null}
      </div>
      {!collapsed ? (
        <div className="flex flex-col">
          {layers.map((layer) => (
            <LayerToggle key={layer.id} {...layer} />
          ))}
        </div>
      ) : null}
    </section>
  )
}

export function LayerTree({
  groups,
  query,
}: {
  groups: LayerGroupData[]
  query: string
}) {
  const hasAny = groups.some((group) =>
    group.layers.some((layer) =>
      `${layer.label} ${layer.description ?? ""}`
        .toLowerCase()
        .includes(query.trim().toLowerCase())
    )
  )
  if (query.trim() && !hasAny) {
    return (
      <p className="rounded-lg border border-dashed border-white/10 px-3 py-4 text-center text-[10px] text-muted-foreground">
        Tidak ada layer yang cocok dengan “{query.trim()}”.
      </p>
    )
  }
  return (
    <div className="flex flex-col gap-3">
      {groups.map((group) => (
        <LayerGroup key={group.id} group={group} query={query} />
      ))}
    </div>
  )
}

/* ------------------------------- Sidebar -------------------------------- */

const CATEGORY_ICONS: Record<LiveCategory, ReactNode> = {
  gempa: <Activity className="size-3" />,
  cuaca: <CloudSun className="size-3" />,
  penerbangan: <Plane className="size-3" />,
  pasar: <TrendingUp className="size-3" />,
  berita: <Newspaper className="size-3" />,
  siber: <ShieldAlert className="size-3" />,
}

export function LayerSidebar({
  snapshot,
  newsLoading,
  onToggleNews,
  redZones,
  zoneCount,
}: {
  snapshot: LiveSnapshot
  newsLoading: boolean
  onToggleNews: () => void
  redZones: RedZonePlanData | null
  zoneCount: number
}) {
  const store = useGeoLayerStore()

  const counts = useMemo(() => {
    const result: Record<LiveCategory, number> = {
      gempa: 0,
      cuaca: 0,
      penerbangan: 0,
      pasar: 0,
      berita: 0,
      siber: 0,
    }
    for (const signal of snapshot.signals) result[signal.category] += 1
    return result
  }, [snapshot.signals])

  const liveCategories = ALL_CATEGORIES.filter(
    (category) => category !== "berita"
  )
  const anyCategoryHidden = liveCategories.some((category) =>
    store.hiddenCategories.includes(category)
  )

  const overlayFlags = [
    store.showLinks,
    store.showZones,
    store.showGrid,
    store.showRadius,
    store.showFences,
    store.showRedZones,
    store.showAllLabels,
  ]
  const allOverlaysVisible = overlayFlags.every(Boolean)

  const groups: LayerGroupData[] = [
    {
      id: "live",
      label: "Intelijen live",
      icon: <Radar className="size-3" />,
      visible: !anyCategoryHidden,
      onToggleVisibility: () =>
        store.setAllCategoriesVisible(anyCategoryHidden),
      layers: [
        ...liveCategories.map((category) => ({
          id: `category-${category}`,
          label: categoryLabel[category],
          color: categoryColor[category],
          icon: CATEGORY_ICONS[category],
          count: counts[category],
          checked: !store.hiddenCategories.includes(category),
          onToggle: () => store.toggleCategory(category),
        })),
        {
          id: "category-berita",
          label: "Berita live",
          color: categoryColor.berita,
          icon: CATEGORY_ICONS.berita,
          count: counts.berita > 0 ? counts.berita : undefined,
          description:
            counts.berita > 0 ? "RSS Indonesia + GDACS" : "Muat saat dibuka",
          checked: store.showNews,
          loading: newsLoading,
          disabled: false,
          onToggle: onToggleNews,
        },
      ],
    },
    {
      id: "overlays",
      label: "Overlay geospasial",
      icon: <Layers className="size-3" />,
      visible: allOverlaysVisible,
      onToggleVisibility: () => store.setOverlaysVisible(!allOverlaysVisible),
      layers: [
        {
          id: "links",
          label: "Koneksi sinyal",
          description: "Relasi spasial antar titik",
          icon: <Link2 className="size-3" />,
          color: "#38bdf8",
          count: snapshot.connections.length,
          checked: store.showLinks,
          onToggle: store.toggleLinks,
        },
        {
          id: "zones",
          label: "Zona terdampak",
          description: "Radius estimasi per sinyal",
          icon: <Radar className="size-3" />,
          color: "#f97316",
          count: zoneCount,
          checked: store.showZones,
          onToggle: store.toggleZones,
        },
        {
          id: "radius",
          label: "Radius analisis",
          description: "Lingkaran fokus objek terpilih",
          icon: <Radar className="size-3" />,
          color: "#a78bfa",
          checked: store.showRadius,
          onToggle: store.toggleRadius,
        },
        {
          id: "fences",
          label: "Geofence",
          description: "Batas luar wilayah pantau",
          icon: <Grid3x3 className="size-3" />,
          color: "#facc15",
          checked: store.showFences,
          onToggle: store.toggleFences,
        },
        {
          id: "redzone",
          label: "Zona merah AI",
          description: redZones
            ? `${redZones.hazard} · ${redZones.area}`
            : "Belum ada perintah zona merah",
          icon: <TriangleAlert className="size-3" />,
          color: "#ef4444",
          count: redZones?.zones.length,
          checked: store.showRedZones,
          onToggle: store.toggleRedZones,
        },
        {
          id: "grid",
          label: "Grid koordinat",
          description: "Gratikula dinamis mengikuti zoom",
          icon: <Grid3x3 className="size-3" />,
          checked: store.showGrid,
          onToggle: store.toggleGrid,
        },
        {
          id: "labels",
          label: "Semua label",
          description: "Tampilkan label seluruh sinyal",
          icon: <Tags className="size-3" />,
          checked: store.showAllLabels,
          onToggle: store.toggleAllLabels,
        },
      ],
    },
    {
      id: "directional",
      label: "Overlay tambahan",
      icon: <Compass className="size-3" />,
      layers: [
        {
          id: "sector",
          label: "Sector overlay",
          description: "Bidang arah pandang sektor",
          icon: <Compass className="size-3" />,
          color: "#38bdf8",
          checked: store.showSector,
          onToggle: store.toggleSector,
        },
        {
          id: "fov",
          label: "FOV cone",
          description: "Kerucut field of view",
          icon: <Eye className="size-3" />,
          color: "#c4b5fd",
          checked: store.showFov,
          onToggle: store.toggleFov,
        },
        {
          id: "azimuth",
          label: "Azimuth fan",
          description: "Kipas azimuth dari titik fokus",
          icon: <Fan className="size-3" />,
          color: "#a78bfa",
          checked: store.showAzimuth,
          onToggle: store.toggleAzimuth,
        },
        {
          id: "buffer",
          label: "Buffer zone",
          description: "Zona penyangga geospasial",
          icon: <CircleDot className="size-3" />,
          color: "#22d3ee",
          checked: store.showBuffer,
          onToggle: store.toggleBuffer,
        },
        {
          id: "ellipse",
          label: "Ellipse overlay",
          description: "Elips jangkauan berotasi",
          icon: <Shapes className="size-3" />,
          color: "#f472b6",
          checked: store.showEllipse,
          onToggle: store.toggleEllipse,
        },
        {
          id: "footprint",
          label: "Polygon footprint",
          description: "Jejak poligon wilayah terdampak",
          icon: <Hexagon className="size-3" />,
          color: "#f97316",
          checked: store.showFootprint,
          onToggle: store.toggleFootprint,
        },
        {
          id: "coverage",
          label: "Coverage area",
          description: "Gabungan cakupan zona aktif",
          icon: <Radar className="size-3" />,
          color: "#fb923c",
          checked: store.showCoverage,
          onToggle: store.toggleCoverage,
        },
        {
          id: "bearing",
          label: "Bearing visualization",
          description: "Garis arah dan sudut azimuth",
          icon: <Navigation className="size-3" />,
          color: "#e9d5ff",
          checked: store.showBearing,
          onToggle: store.toggleBearing,
        },
        {
          id: "radar",
          label: "Radar sweep",
          description: "Sapuan radar berputar",
          icon: <Wind className="size-3" />,
          color: "#38bdf8",
          checked: store.showRadar,
          onToggle: store.toggleRadar,
        },
        {
          id: "voronoi",
          label: "Voronoi polygon",
          description: "Sel terdekat antar sinyal",
          icon: <Shapes className="size-3" />,
          color: "#94a3b8",
          checked: store.showVoronoi,
          onToggle: store.toggleVoronoi,
        },
        {
          id: "coord-circles",
          label: "Lingkaran koordinat",
          description: "Cincin jarak konsentris",
          icon: <Circle className="size-3" />,
          color: "#94a3b8",
          checked: store.showCoordCircles,
          onToggle: store.toggleCoordCircles,
        },
      ],
    },
    {
      id: "risk",
      label: "Filter risiko",
      icon: <TriangleAlert className="size-3" />,
      layers: [
        {
          id: "critical",
          label: "Fokus kritis & tinggi",
          description: "Saring sinyal prioritas penanganan",
          icon: <TriangleAlert className="size-3" />,
          color: "#f87171",
          checked: store.criticalOnly,
          onToggle: store.toggleCriticalOnly,
        },
      ],
    },
  ]

  const managedGroups = groups.map((group) =>
    store.autoLayers && (group.id === "overlays" || group.id === "directional")
      ? {
          ...group,
          onToggleVisibility: undefined,
          layers: group.layers.map((layer) => ({ ...layer, auto: true })),
        }
      : group
  )

  return (
    <aside
      aria-label="Manajemen layer peta"
      className="absolute inset-y-0 left-0 z-30 flex w-72 max-w-[85vw] flex-col border-r border-white/10 bg-[#121212]/95 shadow-2xl backdrop-blur-md md:relative md:z-auto md:w-64 md:max-w-none md:shadow-none"
    >
      <div className="flex items-center gap-2 px-3 py-3">
        <span className="flex size-7 items-center justify-center rounded-lg bg-muted text-muted-foreground">
          <Layers className="size-3.5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[12px] leading-tight font-medium">Layer peta</p>
          <p className="truncate text-[9px] leading-tight text-muted-foreground">
            {snapshot.summary.sourcesOnline}/{snapshot.summary.sourcesTotal}{" "}
            sumber live · {snapshot.summary.signals} sinyal
          </p>
          {store.autoLayers ? null : null}
        </div>
        <button
          type="button"
          onClick={() => store.setLayerSidebarOpen(false)}
          aria-label="Tutup panel layer"
          title="Tutup panel layer"
          className="flex size-6 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-white/[0.06] hover:text-foreground"
        >
          <PanelLeftClose className="size-3.5" />
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-2 py-2.5">
        <LayerTree groups={managedGroups} query={store.layerQuery} />
      </div>

      <div className="flex items-center justify-between px-3 py-2.5">
        <span className="text-[9px] text-muted-foreground">
          {snapshot.connections.length} koneksi · {zoneCount} zona
        </span>
        <button
          type="button"
          onClick={store.resetLayers}
          className="flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[9px] text-muted-foreground transition-colors hover:bg-white/[0.06] hover:text-foreground"
        >
          <RotateCcw className="size-2.5" />
          Reset layer
        </button>
      </div>
    </aside>
  )
}
