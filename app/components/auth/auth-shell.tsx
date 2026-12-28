import type { ReactNode } from "react"

export function AuthShell({
  title,
  description,
  configured,
  children,
  footer,
}: {
  title: string
  description: string
  configured: boolean
  children: ReactNode
  footer: ReactNode
}) {
  return (
    <main
      id="main"
      tabIndex={-1}
      className="grid min-h-svh bg-background outline-none lg:grid-cols-2"
    >
      <div className="relative hidden overflow-hidden border-r bg-black lg:block">
        <img
          src="/audience/incident.webp"
          alt="Ruang kendali TraceOrbit"
          className="absolute inset-0 h-full w-full object-cover opacity-80"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-black/40"
        />
        <div className="relative z-10 flex h-full flex-col justify-between p-10">
          <a
            href="/"
            aria-label="TraceOrbit, beranda"
            className="w-fit text-xl font-medium tracking-tight text-white"
          >
            TraceOrbit
          </a>
          <div className="max-w-md space-y-2">
            <p className="text-lg font-medium leading-snug text-white">
              Ruang kendali dari TraceOrbit untuk keputusan yang tidak bisa
              menunggu.
            </p>
            <p className="text-sm text-white/70">
              Agent mengumpulkan sinyal dan menyusun hipotesis; analis tetap
              memegang keputusan akhir.
            </p>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-center px-4 pt-8 pb-28 sm:p-8">
        <div className="flex w-full max-w-sm flex-col gap-6">
          <a
            href="/"
            aria-label="TraceOrbit, beranda"
            className="w-fit text-xl font-medium tracking-tight text-foreground lg:hidden"
          >
            TraceOrbit
          </a>

          <div className="flex flex-col gap-5 rounded-md border bg-card/40 p-5 sm:p-6">
            <div className="flex flex-col gap-1">
              <h1 className="text-xl font-medium tracking-tight">{title}</h1>
              <p className="text-sm text-muted-foreground">{description}</p>
            </div>

            {!configured ? (
              <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-sm text-amber-200">
                Supabase belum dikonfigurasi di server. Isi SUPABASE_URL dan
                SUPABASE_ANON_KEY pada .env, lalu jalankan ulang server.
              </p>
            ) : null}

            {children}

            <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-4 text-xs text-muted-foreground">
              {footer}
            </div>
          </div>
        </div>
      </div>
    </main>
  )
}
