import type { LiveCategory, LiveSignal } from "~/lib/live-types"

export type AutoOverlayPlan = {
  showLinks: boolean
  showZones: boolean
  showAllLabels: boolean
  showGrid: boolean
  showRadius: boolean
  showFences: boolean
  showRedZones: boolean
}

type AutoOverlayContext = {
  selected: LiveSignal | null
  hasRedZone: boolean
  filter: LiveCategory | "semua"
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
}

export function buildAutoOverlayPlan({
  selected,
  hasRedZone,
  filter,
}: AutoOverlayContext): AutoOverlayPlan {
  const plan: AutoOverlayPlan = { ...BASE }

  if (hasRedZone) {
    return {
      ...plan,
      showZones: false,
      showRedZones: true,
      showFences: true,
    }
  }

  if (selected) {
    const category = selected.category
    switch (category) {
      case "gempa":
        return { ...plan, showRadius: true, showFences: true }
      case "cuaca":
        return { ...plan, showRadius: true }
      case "penerbangan":
        return { ...plan, showRadius: true }
      case "berita": {
        const isAlert = MISSILE_ALERT_REGEX.test(
          `${selected.title} ${selected.detail} ${selected.metric}`
        )
        return { ...plan, showZones: !isAlert, showRadius: true }
      }
      case "siber":
        return { ...plan, showRadius: true }
      case "pasar":
        return { ...plan, showRadius: true }
      default:
        return { ...plan, showRadius: true, showFences: true }
    }
  }

  switch (filter) {
    case "siber":
    case "cuaca":
    case "penerbangan":
    case "pasar":
      return { ...plan, showRadius: true }
    case "gempa":
      return { ...plan, showRadius: true, showFences: true }
    case "berita":
      return { ...plan, showZones: true }
    default:
      return plan
  }
}
