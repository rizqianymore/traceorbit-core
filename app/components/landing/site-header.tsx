import { useEffect, useState } from "react"
import { Menu } from "lucide-react"

import { Button } from "~/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "~/components/ui/sheet"
import { Container } from "~/components/landing/container"
import { Logo } from "~/components/landing/logo"

const navLinks = [
  { href: "#cara-kerja", label: "Cara kerja" },
  { href: "#arsitektur", label: "Arsitektur" },
  { href: "#platform", label: "Platform" },
  { href: "#kapabilitas", label: "Kemampuan" },
  { href: "#sektor", label: "Bidang" },
  { href: "#faq", label: "FAQ" },
]

export function SiteHeader() {
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)

    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })

    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  return (
    <header className="site-header" data-scrolled={scrolled ? "true" : "false"}>
      <Container className="flex h-16 items-center gap-6 lg:grid lg:grid-cols-[1fr_auto_1fr] lg:gap-8">
        <a
          href="#top"
          aria-label="TraceOrbit"
          className="justify-self-start"
        >
          <Logo className="text-base sm:text-lg" />
        </a>

        <nav
          aria-label="Navigasi utama"
          className="hidden items-center justify-center gap-6 lg:flex"
        >
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="text-base text-muted-foreground transition-colors hover:text-foreground"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-3 sm:gap-4 lg:ml-0 lg:justify-self-end">
          <a
            href="/login"
            className="hidden text-base text-muted-foreground transition-colors hover:text-foreground sm:block"
          >
            Masuk
          </a>
          <Button
            className="tr-btn-sm hidden sm:inline-flex"
            nativeButton={false}
            render={<a href="#kontak" />}
          >
            Get Started
          </Button>

          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon"
                  className="lg:hidden"
                  aria-label="Buka menu navigasi"
                />
              }
            >
              <Menu />
            </SheetTrigger>
            <SheetContent
              side="right"
              className="w-80 max-w-[85vw] border-border/60 bg-[#101010] text-foreground"
            >
              <SheetHeader>
                <SheetTitle className="font-semibold text-foreground">
                  TraceOrbit
                </SheetTitle>
                <SheetDescription>
                  Navigasi ke bagian utama halaman.
                </SheetDescription>
              </SheetHeader>
              <nav className="flex flex-col px-4">
                {navLinks.map((link) => (
                  <a
                    key={link.href}
                    href={link.href}
                    onClick={() => setOpen(false)}
                    className="border-b border-border/60 py-3 text-base text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {link.label}
                  </a>
                ))}
                <a
                  href="/login"
                  onClick={() => setOpen(false)}
                  className="border-b border-border/60 py-3 text-base text-muted-foreground transition-colors hover:text-foreground"
                >
                  Masuk
                </a>
              </nav>
              <SheetFooter>
                <Button
                  size="lg"
                  nativeButton={false}
                  render={<a href="#kontak" onClick={() => setOpen(false)} />}
                >
                  Get Started
                </Button>
              </SheetFooter>
            </SheetContent>
          </Sheet>
        </div>
      </Container>
    </header>
  )
}
