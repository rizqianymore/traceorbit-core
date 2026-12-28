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
    let source: EventSource | null = new EventSource(
      `/api/live/stream?kind=${kind}`
    )

    const handleSnapshot = (event: MessageEvent<string>) => {
      try {
        const payload = JSON.parse(event.data) as Payload<T>
        if (payload && payload.snapshot) {
          callbackRef.current(payload.snapshot, payload.at)
        }
      } catch {}
    }

    source.addEventListener("snapshot", handleSnapshot as EventListener)
    source.addEventListener("open", () => setConnected(true))
    source.addEventListener("error", () => setConnected(false))

    return () => {
      source?.removeEventListener("snapshot", handleSnapshot as EventListener)
      source?.close()
      source = null
      setConnected(false)
    }
  }, [kind, enabled])

  return { connected }
}
