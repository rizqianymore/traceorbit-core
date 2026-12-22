import { useEffect, useRef, useState } from "react"

export function useMarqueeVisibility() {
  const ref = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const node = ref.current
    if (!node) return

    const observer = new IntersectionObserver(
      ([entry]) => setVisible(entry.isIntersecting),
      { rootMargin: "200px" }
    )

    observer.observe(node)

    return () => observer.disconnect()
  }, [])

  return { ref, visible }
}
