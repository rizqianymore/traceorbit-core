import { siGoogle } from "simple-icons"

import { Container } from "~/components/landing/container"
import { Logo } from "~/components/landing/logo"
import { Button } from "~/components/ui/button"

const footerGroups = [
  {
    title: "Jelajahi",
    links: [
      { label: "Tentang", href: "#tentang" },
      { label: "Pembuat", href: "#pembuat" },
      { label: "FAQ", href: "#faq" },
    ],
  },
  {
    title: "Produk",
    links: [
      { label: "Platform", href: "#platform" },
      { label: "Kemampuan", href: "#kapabilitas" },
      { label: "Bidang", href: "#sektor" },
    ],
  },
]

export function SiteFooter() {
  return (
    <footer className="overflow-hidden border-t border-border/70 bg-background pt-14 pb-8 sm:pt-20 sm:pb-10">
      <Container className="flex max-w-none flex-col gap-12 sm:gap-16">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="flex max-w-md flex-col gap-5 lg:col-span-5">
            <a href="#top" aria-label="TraceOrbit" className="self-start">
              <Logo className="text-2xl" />
            </a>
            <p className="text-base leading-relaxed text-muted-foreground">
              Agent Phantom-9 dari TraceOrbit membantu tim ekonomi digital
              memahami dan merespons ancaman dengan lebih cepat.
            </p>
            <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:flex-wrap sm:items-center">
              <Button
                className="w-full sm:w-auto"
                nativeButton={false}
                render={<a href="/login" />}
              >
                Masuk ke Dashboard
              </Button>
              <Button
                className="w-full sm:w-auto"
                variant="outline"
                nativeButton={false}
                render={<a href="#kontak" />}
              >
                Hubungi kami
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-10 sm:gap-16 lg:col-span-7 lg:justify-items-end">
            {footerGroups.map((group) => (
              <div key={group.title} className="flex flex-col gap-4">
                <p className="text-sm font-medium text-foreground">
                  {group.title}
                </p>
                <nav aria-label={group.title} className="flex flex-col gap-3">
                  {group.links.map((link) => (
                    <a
                      key={link.href}
                      href={link.href}
                      className="text-base text-muted-foreground transition-colors hover:text-foreground"
                    >
                      {link.label}
                    </a>
                  ))}
                </nav>
              </div>
            ))}
          </div>
        </div>

        <div
          aria-hidden="true"
          className="pointer-events-none select-none overflow-hidden border-b border-border/60 pb-4 sm:pb-6"
        >
          <p className="text-center font-[Michroma,sans-serif] text-[clamp(1.65rem,10.2vw,9.5rem)] leading-[0.88] tracking-[0.06em] whitespace-nowrap text-foreground/[0.06]">
            TRACEORBIT
          </p>
        </div>

        <div className="flex flex-col gap-4 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} TraceOrbit. Prototipe demo, GDGoC
            Catalyst 2026.
          </p>

          <div className="flex items-center gap-2">
            <svg
              viewBox="0 0 24 24"
              role="img"
              aria-label="Google"
              className="size-4 shrink-0 fill-current"
            >
              <path d={siGoogle.path} />
            </svg>
            <span>Google Developer Groups on Campus</span>
          </div>
        </div>
      </Container>
    </footer>
  )
}
