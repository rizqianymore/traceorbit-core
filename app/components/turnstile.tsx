import { useEffect, useRef } from "react"

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: HTMLElement,
        options: {
          sitekey: string
          theme?: "light" | "dark" | "auto"
          size?: "normal" | "compact" | "flexible"
        }
      ) => string
      remove: (widgetId?: string) => void
    }
  }
}

const SCRIPT_ID = "cf-turnstile-script"
const SCRIPT_SRC =
  "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"

export function Turnstile({
  siteKey,
  theme = "dark",
}: {
  siteKey: string
  theme?: "light" | "dark" | "auto"
}) {
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = containerRef.current
    if (!siteKey || !el) return

    let widgetId: string | null = null
    let cancelled = false

    const renderWidget = () => {
      if (cancelled || !el || !window.turnstile) return
      el.innerHTML = ""
      widgetId = window.turnstile.render(el, {
        sitekey: siteKey,
        theme,
        size: "flexible",
      })
    }

    if (window.turnstile) {
      renderWidget()
    } else {
      let script = document.getElementById(SCRIPT_ID) as HTMLScriptElement | null
      if (!script) {
        script = document.createElement("script")
        script.id = SCRIPT_ID
        script.src = SCRIPT_SRC
        script.async = true
        script.defer = true
        document.head.appendChild(script)
      }
      script.addEventListener("load", renderWidget)
      return () => {
        cancelled = true
        script?.removeEventListener("load", renderWidget)
        if (widgetId && window.turnstile) {
          try {
            window.turnstile.remove(widgetId)
          } catch {
            // abaikan
          }
        }
      }
    }

    return () => {
      cancelled = true
      if (widgetId && window.turnstile) {
        try {
          window.turnstile.remove(widgetId)
        } catch {
          // abaikan
        }
      }
    }
  }, [siteKey, theme])

  if (!siteKey) return null
  return <div ref={containerRef} className="w-full min-h-[65px]" />
}
