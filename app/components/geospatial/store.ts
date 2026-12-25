import { create } from "zustand"

import type { LiveCategory } from "~/lib/live-types"

export type BasemapMode = "dark" | "light" | "satellite"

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
  hiddenCategories: LiveCategory[]
  layerSidebarOpen: boolean
  mapPanelOpen: boolean
  layerQuery: string
  setBasemap: (basemap: BasemapMode) => void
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
        | "showNews"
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
  hiddenCategories: [] as LiveCategory[],
  layerSidebarOpen: true,
  mapPanelOpen: false,
  layerQuery: "",
}

export const useGeoLayerStore = create<GeoLayerStore>((set) => ({
  ...initialState,
  setBasemap: (basemap) => set({ basemap }),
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
