import * as React from "react"
import { cn } from "cn"
import { BrainIcon, DotIcon, type LucideIcon } from "lucide-react"

import { Badge } from "~/components/ui/badge"
import {
  Trace,
  TraceCollapsible,
  TraceCollapsibleContent,
  TraceCollapsibleTrigger,
  TraceDescription,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from "~/components/ui/trace"

export type ChainOfThoughtProps = Omit<
  React.ComponentProps<typeof Trace>,
  "defaultValue"
> & {
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
}

export function ChainOfThought({
  className,
  open,
  defaultOpen,
  onOpenChange,
  children,
  ...props
}: ChainOfThoughtProps) {
  const collapsibleProps =
    open !== undefined
      ? { open, onOpenChange: onOpenChange ?? (() => {}) }
      : { defaultOpen, onOpenChange }

  return (
    <Trace className={className} {...props}>
      <TraceCollapsible {...collapsibleProps}>{children}</TraceCollapsible>
    </Trace>
  )
}

export type ChainOfThoughtHeaderProps = React.ComponentProps<
  typeof TraceCollapsibleTrigger
>

export function ChainOfThoughtHeader({
  className,
  children,
  ...props
}: ChainOfThoughtHeaderProps) {
  return (
    <TraceCollapsibleTrigger className={className} {...props}>
      <TraceLine>
        <TraceIcon>
          <BrainIcon />
        </TraceIcon>
        <TraceTitle>{children ?? "Chain of Thought"}</TraceTitle>
      </TraceLine>
    </TraceCollapsibleTrigger>
  )
}

export type ChainOfThoughtContentProps = React.ComponentProps<
  typeof TraceCollapsibleContent
>

export function ChainOfThoughtContent({
  className,
  children,
  ...props
}: ChainOfThoughtContentProps) {
  return (
    <TraceCollapsibleContent keepMounted className={className} {...props}>
      <Trace>{children}</Trace>
    </TraceCollapsibleContent>
  )
}

export type ChainOfThoughtStepProps = Omit<
  React.ComponentProps<typeof TraceLine>,
  "status"
> & {
  icon?: LucideIcon
  label: React.ReactNode
  description?: React.ReactNode
  status?: "complete" | "active" | "pending"
}

export function ChainOfThoughtStep({
  className,
  icon: Icon = DotIcon,
  label,
  description,
  status = "complete",
  children,
  ...props
}: ChainOfThoughtStepProps) {
  const mappedStatus =
    status === "active"
      ? "running"
      : status === "pending"
        ? "pending"
        : undefined

  return (
    <div className="flex flex-col gap-1.5">
      <TraceLine status={mappedStatus} className={className} {...props}>
        <TraceIcon>
          <Icon />
        </TraceIcon>
        <TraceTitle>{label}</TraceTitle>
        {description ? <TraceDescription>{description}</TraceDescription> : null}
      </TraceLine>
      {children ? <div className="pl-6">{children}</div> : null}
    </div>
  )
}

export type ChainOfThoughtSearchResultsProps = React.ComponentProps<"div">

export function ChainOfThoughtSearchResults({
  className,
  ...props
}: ChainOfThoughtSearchResultsProps) {
  return (
    <div
      className={cn("flex flex-wrap items-center gap-1.5", className)}
      {...props}
    />
  )
}

export type ChainOfThoughtSearchResultProps = React.ComponentProps<typeof Badge>

export function ChainOfThoughtSearchResult({
  className,
  variant = "secondary",
  ...props
}: ChainOfThoughtSearchResultProps) {
  return <Badge variant={variant} className={className} {...props} />
}

export type ChainOfThoughtImageProps = React.ComponentProps<"div"> & {
  caption?: string
}

export function ChainOfThoughtImage({
  className,
  children,
  caption,
  ...props
}: ChainOfThoughtImageProps) {
  return (
    <div className={cn("mt-2 space-y-2", className)} {...props}>
      <div className="relative flex max-h-[22rem] items-center justify-center overflow-hidden rounded-lg bg-muted p-3">
        {children}
      </div>
      {caption ? (
        <p className="text-xs text-muted-foreground">{caption}</p>
      ) : null}
    </div>
  )
}
