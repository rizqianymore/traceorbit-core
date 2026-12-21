import { useEffect, useRef, useState } from "react"

/*
 * Menjeda marquee saat berada di luar layar agar tidak ada animasi
 * yang berjalan sia-sia (hemat GPU dan baterai, terutama di mobile).
 */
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
