import { useEffect, useState } from "react"
import { Link } from "react-router"

import { Button } from "~/components/ui/button"

const STORAGE_KEY = "traceorbit_cookie_consent"

export function CookieConsent() {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY)
      if (!saved) setVisible(true)
    } catch {
      // Abaikan bila localStorage tidak tersedia.
    }
  }, [])

  function decide(value: "accepted" | "rejected") {
    try {
      window.localStorage.setItem(STORAGE_KEY, value)
    } catch {
      // Abaikan bila localStorage tidak tersedia.
    }
    setVisible(false)
  }

  if (!visible) return null

  return (
    <div
      role="dialog"
      aria-label="Persetujuan cookie"
      className="fixed inset-x-4 bottom-4 z-50 mx-auto flex max-w-2xl flex-col gap-3 rounded-md border bg-card/95 p-4 text-sm backdrop-blur sm:flex-row sm:items-center sm:justify-between"
    >
      <p className="text-xs leading-relaxed text-muted-foreground">
        Kami menggunakan cookie esensial untuk autentikasi dan keamanan login.{" "}
        <Link
          to="/terms"
          className="font-medium text-foreground underline underline-offset-4"
        >
          Ketentuan layanan
        </Link>
        .
      </p>
      <div className="flex shrink-0 items-center gap-2">
        <Button size="sm" variant="outline" onClick={() => decide("rejected")}>
          Tolak
        </Button>
        <Button size="sm" onClick={() => decide("accepted")}>
          Terima
        </Button>
      </div>
    </div>
  )
}
