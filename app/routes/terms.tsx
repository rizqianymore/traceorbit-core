import type { Route } from "./+types/terms"
import { Link } from "react-router"
import { ArrowLeft } from "lucide-react"

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Ketentuan Layanan | TraceOrbit" },
    {
      name: "description",
      content: "Ketentuan layanan dan kebijakan cookie TraceOrbit.",
    },
  ]
}

export default function TermsPage() {
  return (
    <main className="min-h-screen bg-[#000000] text-foreground">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 py-12 sm:px-6 sm:py-16">
        <header className="flex flex-col gap-3 border-b border-white/10 pb-6">
          <Link
            to="/"
            className="inline-flex w-fit items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" />
            Kembali ke beranda
          </Link>
          <h1 className="text-3xl font-medium tracking-tight">
            Ketentuan Layanan
          </h1>
          <p className="text-sm text-muted-foreground">
            Terakhir diperbarui: 28 Desember 2026
          </p>
        </header>

        <section className="flex flex-col gap-2 text-sm leading-relaxed text-muted-foreground">
          <h2 className="text-base font-medium text-foreground">
            1. Penggunaan layanan
          </h2>
          <p>
            TraceOrbit menyediakan platform analisis data real-time, korelasi
            geospasial, dan pencatatan audit untuk organisasi yang berwenang.
            Pengguna wajib menjaga kerahasiaan kredensial akun dan tidak
            menyalahgunakan layanan untuk aktivitas ilegal.
          </p>
        </section>

        <section className="flex flex-col gap-2 text-sm leading-relaxed text-muted-foreground">
          <h2 className="text-base font-medium text-foreground">
            2. Akun dan persetujuan akses
          </h2>
          <p>
            Setiap pendaftaran akun baru memerlukan verifikasi email dan
            persetujuan manual dari administrator sebelum dapat mengakses
            dashboard. Administrator berhak menonaktifkan atau menolak akun
            yang tidak sesuai kebijakan organisasi.
          </p>
        </section>

        <section className="flex flex-col gap-2 text-sm leading-relaxed text-muted-foreground">
          <h2 className="text-base font-medium text-foreground">
            3. Data dan audit
          </h2>
          <p>
            Aktivitas penting, perubahan hak akses, dan persetujuan rekomendasi
            AI dicatat dalam jejak audit untuk keperluan keamanan dan kepatuhan.
            Data pasar dan feed publik yang ditampilkan bersifat informatif dan
            perlu diverifikasi sebelum keputusan operasional.
          </p>
        </section>

        <section className="flex flex-col gap-2 text-sm leading-relaxed text-muted-foreground">
          <h2 className="text-base font-medium text-foreground">
            4. Kebijakan cookie
          </h2>
          <p>
            TraceOrbit menggunakan cookie esensial untuk sesi autentikasi dan
            keamanan login (termasuk perlindungan Cloudflare Turnstile). Kami
            tidak menjual data pribadi pengguna atau menggunakan cookie iklan
            pihak ketiga.
          </p>
        </section>

        <section className="flex flex-col gap-2 text-sm leading-relaxed text-muted-foreground">
          <h2 className="text-base font-medium text-foreground">
            5. Perubahan ketentuan
          </h2>
          <p>
            Ketentuan ini dapat diperbarui sewaktu-waktu sesuai kebutuhan
            layanan atau regulasi. Penggunaan berkelanjutan setelah pembaruan
            dianggap sebagai persetujuan atas ketentuan terbaru.
          </p>
        </section>
      </div>
    </main>
  )
}
