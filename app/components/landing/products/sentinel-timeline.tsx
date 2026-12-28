import { useState } from "react"

import { WORKFLOW_STEPS } from "~/lib/workflow-steps"

const APPROVAL_STAGE = "03"

export default function SentinelTimeline() {
  const [activeStage, setActiveStage] = useState(APPROVAL_STAGE)
  const [decision, setDecision] = useState<"setuju" | "tolak" | null>(null)

  return (
    <div className="flex h-full flex-col" data-product-viz="sentinel">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
        <span className="font-mono text-[var(--brand)]">Simulasi alur</span>
        <span>Pratinjau baca-saja · tanpa AI atau penulisan</span>
      </div>

      <ol className="mt-4 flex flex-1 flex-col">
        {WORKFLOW_STEPS.map((step) => {
          const isOpen = activeStage === step.stage
          const isDecision = step.stage === APPROVAL_STAGE
          return (
            <li
              key={step.stage}
              className="relative border-t border-white/10 first:border-t-0"
            >
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={`sentinel-step-${step.stage}`}
                onClick={() => setActiveStage(isOpen ? "" : step.stage)}
                className="flex w-full items-start gap-3 py-2.5 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand)]"
              >
                <span className="mt-0.5 font-mono text-[10px] tabular-nums text-muted-foreground/60">
                  {step.stage}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-baseline gap-x-2">
                    <span className="text-sm font-medium text-foreground">
                      {step.title}
                    </span>
                    <span className="text-[10px] text-muted-foreground">
                      {step.agent}
                    </span>
                  </span>
                  {isDecision ? (
                    <span className="mt-1 block font-mono text-[10px] text-[var(--brand)]">
                      Gerbang persetujuan manusia
                    </span>
                  ) : null}
                </span>
              </button>
              {isOpen ? (
                <div id={`sentinel-step-${step.stage}`} className="pb-3 pl-7">
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {step.description}
                  </p>
                </div>
              ) : null}
            </li>
          )
        })}
      </ol>

      <div className="mt-3 border border-white/15 bg-[#0d0d0d] p-3">
        <p className="text-[10px] font-mono text-[var(--brand)]">
          Tahap 03 · Persetujuan manusia
        </p>
        <p className="mt-1 text-sm leading-snug text-foreground">
          Tidak ada aksi otomatis. Keputusan akhir di tangan analis manusia.
        </p>
        <div className="mt-2.5 flex flex-wrap gap-2">
          {(["setuju", "tolak"] as const).map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={decision === value}
              onClick={() => setDecision(value)}
              className={`min-h-8 border px-3 text-[11px] transition-colors ${
                decision === value
                  ? "border-[var(--brand)] text-foreground"
                  : "border-white/15 text-muted-foreground hover:border-white/35 hover:text-foreground"
              }`}
            >
              {value === "setuju" ? "Setujui" : "Tolak"}
            </button>
          ))}
          <span className="self-center text-[10px] text-muted-foreground/70">
            {decision
              ? "Pratinjau saja. Tidak ada perubahan yang disimpan."
              : "Kontrol ini hanya pratinjau antarmuka."}
          </span>
        </div>
      </div>

      <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground/70">
        Alur mengikuti tahap produk. Tanpa data aktivitas publik, urutan ini
        simulasi.
      </p>
    </div>
  )
}
