import { cn } from "cn"

/*
 * Permukaan card standar untuk seluruh halaman.
 * Hanya border tipis: tanpa latar, blur, shadow, atau gradient.
 */
export function Card({
  className,
  children,
}: {
  className?: string
  children: React.ReactNode
}) {
  return (
    <div className={cn("rounded-sm border border-border/60", className)}>
      {children}
    </div>
  )
}
