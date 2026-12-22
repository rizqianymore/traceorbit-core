import type { LiveCategory, LiveSignal } from "~/lib/live-types"
import type { MapScenario } from "~/components/geospatial/store"

export type AutoOverlayPlan = {
  showLinks: boolean
  showZones: boolean
  showAllLabels: boolean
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
}

type AutoOverlayContext = {
  selected: LiveSignal | null
  hasRedZone: boolean
  filter: LiveCategory | "semua"
  scenario?: MapScenario
}

const MISSILE_ALERT_REGEX =
  /\b(rudal|missile|drone|shahed|serangan udara|airstrike|air strike|pemboman|ledakan|explosion|radar|pertahanan udara|jet tempur|pesawat tempur|intercept|intersepsi)\b/i

const BASE: AutoOverlayPlan = {
  showLinks: true,
  showZones: true,
  showAllLabels: false,
  showGrid: false,
  showRadius: false,
  showFences: false,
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
}

export function buildAutoOverlayPlan({
  selected,
  hasRedZone,
  filter,
  scenario = "indonesia",
}: AutoOverlayContext): AutoOverlayPlan {
  const plan: AutoOverlayPlan = { ...BASE }

  if (false && !hasRedZone && !selected) {
    return {
      ...plan,
      showZones: false,
      showLinks: true,
      showRadar: true,
    }
  }

  if (hasRedZone) {
    return {
      ...plan,

      showZones: false,
      showRedZones: true,
      showAzimuth: true,
    }
  }

  if (selected) {
    const category = selected.category
    switch (category) {
      case "gempa":
        return {
          ...plan,
          showFences: true,
          showEllipse: true,
        }
      case "cuaca":
        return {
          ...plan,
          showRadius: true,
          showFov: true,
          showBearing: true,
        }
      case "penerbangan":
        return {
          ...plan,
          showSector: true,
          showBearing: true,
        }
      case "berita": {
        const isAlert = MISSILE_ALERT_REGEX.test(
          `${selected.title} ${selected.detail} ${selected.metric}`
        )
        if (isAlert) {
          return {
            ...plan,
            showZones: false,
            showRadar: true,
          }
        }
        return {
          ...plan,
          showZones: false,
          showFootprint: true,
        }
      }
      case "siber":
        return {
          ...plan,
          showRadar: true,
          showVoronoi: true,
        }
      case "pasar":
        return {
          ...plan,
          showBuffer: true,
        }
      default:
        return {
          ...plan,
          showRadius: true,
          showFences: true,
        }
    }
  }

  switch (filter) {
    case "siber":
      return { ...plan, showRadar: true, showVoronoi: true }
    case "gempa":
      return { ...plan, showCoordCircles: true }
    case "cuaca":
      return { ...plan, showFov: true, showBearing: true }
    case "penerbangan":
      return { ...plan, showSector: true, showBearing: true }
    case "berita":
      return { ...plan, showZones: false, showCoverage: true }
    case "pasar":
      return { ...plan, showBuffer: true }
    default:
      return plan
  }
}
