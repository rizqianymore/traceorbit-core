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
        "mx-auto w-full max-w-[80rem] px-5 sm:px-8 lg:px-12 2xl:px-16",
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
        "py-16 sm:py-24",
        size === "compact" && "py-12 sm:py-16",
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
        <p className="flex items-center gap-3 text-base text-muted-foreground">
          <span aria-hidden className="h-px w-6 shrink-0 bg-brand" />
          {eyebrow}
        </p>
      ) : null}
      <h2 className="text-3xl leading-[1.15] font-medium tracking-tight text-balance sm:text-4xl">
        {title}
      </h2>
      {description ? (
        <p className="max-w-2xl text-pretty text-base leading-relaxed text-muted-foreground">
          {description}
        </p>
      ) : null}
    </div>
  )
}
