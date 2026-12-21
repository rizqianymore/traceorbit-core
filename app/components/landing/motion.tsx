import { motion, useReducedMotion } from "motion/react"
import type { ReactNode } from "react"

/*
 * Animasi standar untuk landing page.
 *
 * Prinsip:
 * - Halus dan singkat: hanya opacity + pergeseran vertikal kecil.
 * - Sekali jalan: animasi tidak diulang saat pengguna scroll naik-turun.
 * - Menghormati preferensi "reduce motion" dari sistem operasi.
 */

export const easeOut = [0.22, 1, 0.36, 1] as const

export function Reveal({
  children,
  className,
  delay = 0,
  distance = 16,
}: {
  children: ReactNode
  className?: string
  delay?: number
  distance?: number
}) {
  const reduceMotion = useReducedMotion()

  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: reduceMotion ? 0 : distance }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -80px 0px" }}
      transition={{ duration: 0.6, ease: easeOut, delay }}
    >
      {children}
    </motion.div>
  )
}

export function Stagger({
  children,
  className,
  delay = 0,
  step = 0.08,
  onMount = false,
}: {
  children: ReactNode
  className?: string
  delay?: number
  step?: number
  onMount?: boolean
}) {
  const trigger = onMount
    ? ({ animate: "show" } as const)
    : ({
        whileInView: "show",
        viewport: { once: true, margin: "0px 0px -80px 0px" },
      } as const)

  return (
    <motion.div
      className={className}
      initial="hidden"
      {...trigger}
      variants={{
        hidden: {},
        show: {
          transition: { staggerChildren: step, delayChildren: delay },
        },
      }}
    >
      {children}
    </motion.div>
  )
}

export function StaggerItem({
  children,
  className,
  distance = 14,
}: {
  children: ReactNode
  className?: string
  distance?: number
}) {
  const reduceMotion = useReducedMotion()

  return (
    <motion.div
      className={className}
      variants={{
        hidden: { opacity: 0, y: reduceMotion ? 0 : distance },
        show: {
          opacity: 1,
          y: 0,
          transition: { duration: 0.5, ease: easeOut },
        },
      }}
    >
      {children}
    </motion.div>
  )
}

export function FadeIn({
  children,
  className,
  delay = 0,
  distance = 12,
}: {
  children: ReactNode
  className?: string
  delay?: number
  distance?: number
}) {
  const reduceMotion = useReducedMotion()

  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: reduceMotion ? 0 : distance }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: easeOut, delay }}
    >
      {children}
    </motion.div>
  )
}
