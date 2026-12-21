import { cn } from "cn"

/*
 * Wordmark TraceOrbit berbasis teks.
 * Font Michroma, ditebalkan, dengan gradasi biru tipis di ujung kanan.
 */
export function Logo({ className }: { className?: string }) {
  return <span className={cn("logo-wordmark", className)}>TraceOrbit</span>
}
