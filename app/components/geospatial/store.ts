import { create } from "zustand"

import type { LiveCategory } from "~/lib/live-types"

export type BasemapMode = "dark" | "light" | "satellite"

export type MapScenario = "indonesia" | "__removed__"

const ALL_CATEGORIES: LiveCategory[] = [
  "gempa",
  "cuaca",
  "penerbangan",
  "pasar",
  "berita",
  "siber",
]

type GeoLayerStore = {
  basemap: BasemapMode
  scenario: MapScenario
  autoLayers: boolean
  showLinks: boolean
  showNews: boolean
  showZones: boolean
  showAllLabels: boolean
  criticalOnly: boolean
  showGrid: boolean
  showRadius: boolean
  showFences: boolean
  showRedZones: boolean
  showSector: boolean
  showFov: boolean
  showAzimuth: boolean
  showBuffer: boolean
  showEllipse: boolean
  showFootprint: boolean
  showCoverage: boolean
  showBearing: boolean
  showRadar: boolean
  showVoronoi: boolean
  showCoordCircles: boolean
  hiddenCategories: LiveCategory[]
  layerSidebarOpen: boolean
  mapPanelOpen: boolean
  layerQuery: string
  setBasemap: (basemap: BasemapMode) => void
  setScenario: (scenario: MapScenario) => void
  setAutoLayers: (auto: boolean) => void
  applyOverlayPlan: (
    plan: Partial<
      Pick<
        GeoLayerStore,
        | "showLinks"
        | "showZones"
        | "showAllLabels"
        | "showGrid"
        | "showRadius"
        | "showFences"
        | "showRedZones"
        | "showSector"
        | "showFov"
        | "showAzimuth"
        | "showBuffer"
        | "showEllipse"
        | "showFootprint"
        | "showCoverage"
        | "showBearing"
        | "showRadar"
        | "showVoronoi"
        | "showCoordCircles"
      >
    >
  ) => void
  toggleLinks: () => void
  toggleNews: () => void
  toggleZones: () => void
  toggleAllLabels: () => void
  toggleCriticalOnly: () => void
  toggleGrid: () => void
  toggleRadius: () => void
  toggleFences: () => void
  toggleRedZones: () => void
  toggleSector: () => void
  toggleFov: () => void
  toggleAzimuth: () => void
  toggleBuffer: () => void
  toggleEllipse: () => void
  toggleFootprint: () => void
  toggleCoverage: () => void
  toggleBearing: () => void
  toggleRadar: () => void
  toggleVoronoi: () => void
  toggleCoordCircles: () => void
  toggleCategory: (category: LiveCategory) => void
  setAllCategoriesVisible: (visible: boolean) => void
  setOverlaysVisible: (visible: boolean) => void
  setLayerQuery: (query: string) => void
  setLayerSidebarOpen: (open: boolean) => void
  setMapPanelOpen: (open: boolean) => void
  resetLayers: () => void
}

const initialState = {
  basemap: "dark" as BasemapMode,
  scenario: "indonesia" as MapScenario,
  autoLayers: true,
  showLinks: true,
  showNews: true,
  showZones: true,
  showAllLabels: false,
  criticalOnly: false,
  showGrid: false,
  showRadius: true,
  showFences: true,
  showRedZones: true,
  showSector: false,
  showFov: false,
  showAzimuth: false,
  showBuffer: false,
  showEllipse: false,
  showFootprint: false,
  showCoverage: false,
  showBearing: false,
  showRadar: false,
  showVoronoi: false,
  showCoordCircles: false,
  hiddenCategories: [] as LiveCategory[],
  layerSidebarOpen: true,
  mapPanelOpen: false,
  layerQuery: "",
}

export const useGeoLayerStore = create<GeoLayerStore>((set) => ({
  ...initialState,
  setBasemap: (basemap) => set({ basemap }),
  setScenario: (scenario) => set({ scenario }),
  setAutoLayers: (autoLayers) => set({ autoLayers }),
  applyOverlayPlan: (plan) => set(plan),
  toggleLinks: () => set((state) => ({ showLinks: !state.showLinks })),
  toggleNews: () => set((state) => ({ showNews: !state.showNews })),
  toggleZones: () => set((state) => ({ showZones: !state.showZones })),
  toggleAllLabels: () =>
    set((state) => ({ showAllLabels: !state.showAllLabels })),
  toggleCriticalOnly: () =>
    set((state) => ({ criticalOnly: !state.criticalOnly })),
  toggleGrid: () => set((state) => ({ showGrid: !state.showGrid })),
  toggleRadius: () => set((state) => ({ showRadius: !state.showRadius })),
  toggleFences: () => set((state) => ({ showFences: !state.showFences })),
  toggleRedZones: () => set((state) => ({ showRedZones: !state.showRedZones })),
  toggleSector: () => set((state) => ({ showSector: !state.showSector })),
  toggleFov: () => set((state) => ({ showFov: !state.showFov })),
  toggleAzimuth: () => set((state) => ({ showAzimuth: !state.showAzimuth })),
  toggleBuffer: () => set((state) => ({ showBuffer: !state.showBuffer })),
  toggleEllipse: () => set((state) => ({ showEllipse: !state.showEllipse })),
  toggleFootprint: () =>
    set((state) => ({ showFootprint: !state.showFootprint })),
  toggleCoverage: () => set((state) => ({ showCoverage: !state.showCoverage })),
  toggleBearing: () => set((state) => ({ showBearing: !state.showBearing })),
  toggleRadar: () => set((state) => ({ showRadar: !state.showRadar })),
  toggleVoronoi: () => set((state) => ({ showVoronoi: !state.showVoronoi })),
  toggleCoordCircles: () =>
    set((state) => ({ showCoordCircles: !state.showCoordCircles })),
  toggleCategory: (category) =>
    set((state) => ({
      hiddenCategories: state.hiddenCategories.includes(category)
        ? state.hiddenCategories.filter((item) => item !== category)
        : [...state.hiddenCategories, category],
    })),
  setAllCategoriesVisible: (visible) =>
    set({ hiddenCategories: visible ? [] : [...ALL_CATEGORIES] }),
  setOverlaysVisible: (visible) =>
    set({
      showLinks: visible,
      showZones: visible,
      showGrid: visible,
      showRadius: visible,
      showFences: visible,
      showRedZones: visible,
      showSector: visible,
      showFov: visible,
      showAzimuth: visible,
      showBuffer: visible,
      showEllipse: visible,
      showFootprint: visible,
      showCoverage: visible,
      showBearing: visible,
      showRadar: visible,
      showVoronoi: visible,
      showCoordCircles: visible,
      showAllLabels: visible,
    }),
  setLayerQuery: (layerQuery) => set({ layerQuery }),
  setLayerSidebarOpen: (layerSidebarOpen) => set({ layerSidebarOpen }),
  setMapPanelOpen: (mapPanelOpen) => set({ mapPanelOpen }),
  resetLayers: () =>
    set({
      ...initialState,
      basemap: initialState.basemap,
      layerSidebarOpen: true,
    }),
}))

export { ALL_CATEGORIES }
