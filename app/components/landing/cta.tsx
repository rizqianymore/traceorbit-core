import { useState } from "react"

import { Button } from "~/components/ui/button"
import { Card } from "~/components/landing/card"
import { Container, Section } from "~/components/landing/container"
import { Reveal } from "~/components/landing/motion"

const inputClass =
  "w-full rounded-sm border border-border/60 bg-transparent px-3 py-2.5 text-base text-foreground placeholder:text-muted-foreground/60 focus:border-foreground/40 focus:outline-none"

export function CallToAction() {
  const [sent, setSent] = useState(false)

  return (
    <Section id="kontak">
      <Container>
        <Reveal>
          <Card className="grid gap-8 p-6 sm:p-8 lg:grid-cols-2 lg:gap-12 lg:p-10">
            <div className="flex flex-col gap-4">
              <p className="text-base text-muted-foreground">Kontak</p>
              <h2 className="text-3xl font-medium tracking-tight text-balance sm:text-4xl">
                Ubah data yang berserakan menjadi keputusan cepat.
              </h2>
              <p className="leading-relaxed text-muted-foreground">
                Ceritakan kebutuhan tim Anda. Kami akan menunjukkan bagaimana
                agent Phantom-9 memetakan transaksi dan menyusun rekomendasi,
                sementara tim Anda memegang keputusan akhir.
              </p>
            </div>

            <form
              className="flex flex-col gap-4"
              onSubmit={(event) => {
                event.preventDefault()
                event.currentTarget.reset()
                setSent(true)
              }}
            >
              <label className="flex flex-col gap-1.5 text-base">
                <span className="text-muted-foreground">Nama</span>
                <input
                  className={inputClass}
                  type="text"
                  name="nama"
                  placeholder="Nama lengkap"
                  autoComplete="name"
                  required
                />
              </label>

              <label className="flex flex-col gap-1.5 text-base">
                <span className="text-muted-foreground">Email</span>
                <input
                  className={inputClass}
                  type="email"
                  name="email"
                  placeholder="nama@organisasi.id"
                  autoComplete="email"
                  required
                />
              </label>

              <label className="flex flex-col gap-1.5 text-base">
                <span className="text-muted-foreground">Pesan</span>
                <textarea
                  className={`${inputClass} min-h-28 resize-none`}
                  name="pesan"
                  placeholder="Apa yang ingin Anda selesaikan?"
                  required
                />
              </label>

              <div className="flex flex-col gap-3">
                <Button type="submit" size="lg" className="self-start">
                  Kirim pesan
                </Button>
                <p
                  className="text-sm text-muted-foreground"
                  role="status"
                  aria-live="polite"
                >
                  {sent
                    ? "Pesan diterima di halaman ini. Formulir demo belum terhubung ke server."
                    : "Formulir demo — pesan belum dikirim ke server."}
                </p>
              </div>
            </form>
          </Card>
        </Reveal>
      </Container>
    </Section>
  )
}
