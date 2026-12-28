export function downsampleIndices(count: number, maxPoints: number): number[] {
  if (count <= maxPoints || maxPoints < 3) {
    return Array.from({ length: count }, (_, index) => index)
  }
  const stride = Math.ceil(count / maxPoints)
  const indices: number[] = []
  for (let index = 0; index < count; index += stride) indices.push(index)
  if (indices.at(-1) !== count - 1) indices.push(count - 1)
  return indices
}

export function indexFromRatio(ratio: number, count: number): number {
  if (count <= 1) return 0
  const clamped = Math.min(1, Math.max(0, ratio))
  return Math.round(clamped * (count - 1))
}

export function linePath(
  values: Array<{ x: number; y: number }>,
  indices: number[]
): string {
  return indices
    .map((index, position) => {
      const point = values[index]
      if (!point) return ""
      return `${position === 0 ? "M" : "L"}${point.x.toFixed(2)} ${point.y.toFixed(2)}`
    })
    .filter(Boolean)
    .join(" ")
}
