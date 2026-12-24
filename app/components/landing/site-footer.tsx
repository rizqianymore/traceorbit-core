import { siGoogle } from "simple-icons"

import { Container } from "~/components/landing/container"
import { Logo } from "~/components/landing/logo"
import { Reveal } from "~/components/landing/motion"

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
    <footer className="border-t border-border/60 py-12 sm:py-16">
      <Container className="flex flex-col gap-12">
        <div className="grid gap-10 md:grid-cols-[minmax(0,1fr)_auto] md:gap-16">
          <Reveal className="flex max-w-md flex-col gap-4">
            <a href="#top" aria-label="TraceOrbit" className="self-start">
              <Logo className="text-2xl" />
            </a>
            <p className="text-base leading-relaxed text-muted-foreground">
              Agent Phantom-9 dari TraceOrbit membantu tim ekonomi digital
              memahami dan merespons ancaman dengan lebih cepat.
            </p>
            <a
              href="#kontak"
              className="self-start text-base font-medium underline-offset-4 hover:underline"
            >
              Hubungi kami
            </a>
          </Reveal>

          <Reveal delay={0.08}>
            <div className="grid grid-cols-2 gap-10 sm:gap-16">
              {footerGroups.map((group) => (
                <div key={group.title} className="flex flex-col gap-4">
                  <p className="text-sm text-muted-foreground">{group.title}</p>
                  <nav
                    aria-label={group.title}
                    className="flex flex-col gap-3"
                  >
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
          </Reveal>
        </div>

        <div className="flex flex-col gap-4 border-t border-border/60 pt-6 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} TraceOrbit — Prototipe demo, GDGoC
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
