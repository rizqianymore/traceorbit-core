import { cn } from "cn"

export function Container({
  className,
  children,
}: {
  className?: string
  children: React.ReactNode
}) {
  return (
    <div
      className={cn(
        "mx-auto w-full px-5 sm:px-8 lg:px-12 2xl:px-16",
        className
      )}
    >
      {children}
    </div>
  )
}

export function Section({
  id,
  className,
  children,
  size = "default",
}: {
  id?: string
  className?: string
  children: React.ReactNode
  size?: "default" | "compact"
}) {
  return (
    <section
      id={id}
      className={cn(
        "py-14 sm:py-20",
        size === "compact" && "py-10 sm:py-14",
        className
      )}
    >
      {children}
    </section>
  )
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  className,
}: {
  eyebrow?: string
  title: React.ReactNode
  description?: React.ReactNode
  className?: string
}) {
  return (
    <div className={cn("flex max-w-3xl flex-col gap-4", className)}>
      {eyebrow ? (
        <p className="text-base text-muted-foreground">{eyebrow}</p>
      ) : null}
      <h2 className="text-3xl font-medium tracking-tight text-balance sm:text-4xl">
        {title}
      </h2>
      {description ? (
        <p className="max-w-2xl text-pretty leading-relaxed text-muted-foreground">
          {description}
        </p>
      ) : null}
    </div>
  )
}
