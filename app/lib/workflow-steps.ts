export type WorkflowStep = {
  stage: string
  agent: string
  title: string
  description: string
}

export const WORKFLOW_STEPS: WorkflowStep[] = [
  {
    stage: "01",
    agent: "Orbit Core",
    title: "Deteksi",
    description:
      "Mengumpulkan sinyal cuaca dan AQI, gempa BMKG, posisi pesawat ADS-B, kerentanan CISA KEV, kurs ECB, dan berita live ke dalam satu peta situasi.",
  },
  {
    stage: "02",
    agent: "Trace AI",
    title: "Investigasi",
    description:
      "Membaca bukti terbaru lengkap dengan waktu WIB, menghubungkan dampak ekonomi dalam connection map, dan menggambar overlay taktis di peta.",
  },
  {
    stage: "03",
    agent: "Analis manusia",
    title: "Keputusan",
    description:
      "Manusia meninjau bukti, memeriksa celah data yang ditandai AI, lalu menyetujui atau menolak hingga tiga rekomendasi langkah tindak lanjut.",
  },
  {
    stage: "04",
    agent: "Sentinel & Atlas",
    title: "Aksi & audit",
    description:
      "Setiap keputusan, feedback, dan riwayat analisis disimpan permanen di Supabase dan dapat diekspor sebagai CSV atau JSON kapan saja.",
  },
]
