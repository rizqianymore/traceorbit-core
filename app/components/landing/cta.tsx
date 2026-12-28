import { useState } from "react"

import { Button } from "~/components/ui/button"
import { Card } from "~/components/landing/card"
import { Container, Section } from "~/components/landing/container"
import { Reveal } from "~/components/landing/motion"
import { PostHeroBackdrop } from "~/components/landing/post-hero-backdrop"

export function CallToAction() {
  const [sent, setSent] = useState(false)

  return (
    <Section id="kontak" className="relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0 z-0">
        <PostHeroBackdrop />
      </div>

      <Container className="relative z-10">
        <Reveal>
          <Card className="grid gap-8 bg-card/90 p-6 backdrop-blur-sm sm:p-8 lg:grid-cols-2 lg:gap-12 lg:p-10">
            <div className="flex flex-col gap-4">
              <p className="flex items-center gap-3 text-base text-muted-foreground">
                Kontak
              </p>
              <h2 className="text-3xl leading-[1.15] font-medium tracking-tight text-balance sm:text-4xl">
                Ubah data yang berserakan menjadi keputusan cepat.
              </h2>
              <p className="text-base leading-relaxed text-muted-foreground">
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
                  className="tr-input"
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
                  className="tr-input"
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
                  className="tr-input min-h-28 resize-none"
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
                    : "Formulir demo: pesan belum dikirim ke server."}
                </p>
              </div>
            </form>
          </Card>
        </Reveal>
      </Container>
    </Section>
  )
}
