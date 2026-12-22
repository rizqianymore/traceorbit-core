import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "~/components/ui/accordion"
import { Card } from "~/components/landing/card"
import {
  Container,
  Section,
  SectionHeading,
} from "~/components/landing/container"
import { Reveal } from "~/components/landing/motion"

const faqs = [
  {
    value: "item-1",
    question: "Apa hubungan TraceOrbit, Phantom-9, dan ekonomi digital?",
    answer:
      "TraceOrbit adalah perusahaan keamanan siber. Phantom-9 adalah ruang kerja agentic AI yang membantu tim ekonomi digital mendeteksi dan menyelidiki ancaman transaksi. Agent bekerja cepat, manusia tetap memegang keputusan akhir.",
  },
  {
    value: "item-2",
    question: "Bagaimana data dari sumber berbeda bisa terhubung?",
    answer:
      "Data seperti alamat IP, lokasi, transaksi, dan catatan perangkat diubah menjadi informasi yang saling terhubung berdasarkan kesamaan, waktu, atau pola kejadian.",
  },
  {
    value: "item-3",
    question: "Apakah data kami aman dan tidak keluar dari sistem kami?",
    answer:
      "Ya. Semua akses melewati koneksi terenkripsi dan hanya bisa dibuka oleh akun tim yang berwenang. Hak akses bisa diatur per peran, dan setiap aktivitas tercatat.",
  },
  {
    value: "item-4",
    question: "Apa peran Trace AI saat investigasi?",
    answer:
      "Trace AI adalah agent investigasi. Ia merangkum ribuan catatan mencurigakan, menunjukkan jalur transaksi paling penting, menyusun hipotesis, dan menawarkan pilihan tindakan beserta tingkat keyakinannya.",
  },
  {
    value: "item-5",
    question: "Bisakah saya mencoba simulasi ancaman sekarang?",
    answer:
      "Untuk sekarang demo dijalankan bersama tim kami. Isi formulir di bagian Kontak, lalu kami atur sesi dengan data simulasi yang sudah disiapkan.",
  },
  {
    value: "item-6",
    question: "Apakah agent bisa bertindak sendiri?",
    answer:
      "Tidak. Agent hanya menyiapkan analisis dan rekomendasi. Tindakan berisiko seperti pemblokiran atau eskalasi menunggu persetujuan analis, dan setiap keputusan tercatat di jejak audit.",
  },
]

export function Faq() {
  return (
    <Section id="faq">
      <Container className="flex flex-col gap-12">
        <Reveal>
          <SectionHeading
            eyebrow="FAQ"
            title="Pertanyaan yang sering diajukan"
          />
        </Reveal>

        <Reveal delay={0.08} className="w-full">
          <Card className="px-5 py-2 sm:px-6">
            <Accordion defaultValue={["item-1"]}>
              {faqs.map((faq) => (
                <AccordionItem
                  key={faq.value}
                  value={faq.value}
                  className="py-2"
                >
                  <AccordionTrigger className="py-2 text-left text-lg font-medium hover:no-underline">
                    {faq.question}
                  </AccordionTrigger>
                  <AccordionContent className="pb-4 leading-relaxed text-muted-foreground">
                    {faq.answer}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </Card>
        </Reveal>
      </Container>
    </Section>
  )
}
