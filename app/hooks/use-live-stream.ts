import { useEffect, useRef, useState } from "react"

export type LiveStreamKind = "live" | "economy"

type Payload<T> = {
  kind: LiveStreamKind
  at: string
  snapshot: T
}

export function useLiveStream<T>(options: {
  kind: LiveStreamKind
  enabled: boolean
  onSnapshot: (snapshot: T, at: string) => void
}) {
  const { kind, enabled, onSnapshot } = options
  const [connected, setConnected] = useState(false)
  const callbackRef = useRef(onSnapshot)

  useEffect(() => {
    callbackRef.current = onSnapshot
  }, [onSnapshot])

  useEffect(() => {
    if (!enabled || typeof EventSource === "undefined") return
    let active = true
    const source = new EventSource(`/api/live/stream?kind=${kind}`)

    const handleSnapshot = (event: MessageEvent<string>) => {
      if (!active) return
      try {
        const payload = JSON.parse(event.data) as Payload<T>
        if (payload && payload.snapshot) {
          callbackRef.current(payload.snapshot, payload.at)
        }
      } catch {}
    }

    const handleOpen = () => {
      if (active) setConnected(true)
    }

    const handleError = () => {
      if (active) setConnected(false)
    }

    source.addEventListener("snapshot", handleSnapshot as EventListener)
    source.addEventListener("open", handleOpen)
    source.addEventListener("error", handleError)

    return () => {
      active = false
      source.removeEventListener("snapshot", handleSnapshot as EventListener)
      source.removeEventListener("open", handleOpen)
      source.removeEventListener("error", handleError)
      source.close()
      setConnected(false)
    }
  }, [kind, enabled])

  return { connected }
}
