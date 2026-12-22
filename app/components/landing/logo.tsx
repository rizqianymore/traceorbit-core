import { cn } from "cn"

export function Logo({ className }: { className?: string }) {
  return <span className={cn("logo-wordmark", className)}>TraceOrbit</span>
}
