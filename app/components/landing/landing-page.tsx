import { About } from "~/components/landing/about"
import { AgentArchitecture } from "~/components/landing/agent-architecture"
import { AgentFlow } from "~/components/landing/agent-flow"
import { CallToAction } from "~/components/landing/cta"
import { Capabilities } from "~/components/landing/capabilities"
import { ConnectedSources } from "~/components/landing/connected-sources"
import { DataSources } from "~/components/landing/data-sources"
import { Faq } from "~/components/landing/faq"
import { Hero } from "~/components/landing/hero"
import { Platforms } from "~/components/landing/platforms"
import { PostHeroBackdrop } from "~/components/landing/post-hero-backdrop"
import { Products } from "~/components/landing/products"
import { Sectors } from "~/components/landing/sectors"
import { SiteFooter } from "~/components/landing/site-footer"
import { SiteHeader } from "~/components/landing/site-header"

export function LandingPage() {
  return (
    <div className="tr-landing flex min-h-svh flex-col bg-[#000000]">
      <a
        href="#main"
        className="sr-only bg-primary px-3 py-2 text-sm text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50"
      >
        Lewati ke konten
      </a>
      <SiteHeader />
      <main id="main" tabIndex={-1} className="flex-1 outline-none">
        <Hero />
        <div className="tr-posthero-stage">
          <PostHeroBackdrop />
          <div className="tr-posthero-stage-content">
            <DataSources />
            <About />
            <Products />
            <ConnectedSources />
            <Platforms />
            <AgentFlow />
            <AgentArchitecture />
            <Capabilities />
            <Sectors />
            <Faq />
            <CallToAction />
            <SiteFooter />
          </div>
        </div>
      </main>
    </div>
  )
}
