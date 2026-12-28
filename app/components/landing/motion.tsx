import { motion, useReducedMotion } from "motion/react"
import type { ReactNode } from "react"

export const easeOut = [0.22, 1, 0.36, 1] as const

export function Reveal({
  children,
  className,
}: {
  children: ReactNode
  className?: string
  delay?: number
  distance?: number
}) {
  return <div className={className}>{children}</div>
}

export function Stagger({
  children,
  className,
}: {
  children: ReactNode
  className?: string
  delay?: number
  step?: number
  onMount?: boolean
}) {
  return <div className={className}>{children}</div>
}

export function StaggerItem({
  children,
  className,
}: {
  children: ReactNode
  className?: string
  distance?: number
}) {
  return <div className={className}>{children}</div>
}

export function FadeIn({
  children,
  className,
}: {
  children: ReactNode
  className?: string
  delay?: number
  distance?: number
}) {
  return <div className={className}>{children}</div>
}
