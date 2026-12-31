# TraceOrbit — Product Requirements Document (PRD)

## 1. Ringkasan Produk

**TraceOrbit** adalah platform intelijen ekonomi digital, pasar modal, rantai pasok, dan keamanan operasional bergaya Palantir yang dibangun untuk tema **Tech League 2026/2027 — GDGoC IPB**: _"Agentic Era: Human-AI Collaboration in the Digital Economy"_. Seluruh data bersifat **100% real-time dari API publik** (tanpa data statis atau dummy), dengan persetujuan akhir tetap di tangan manusia (_human-in-the-loop_).

## 2. Ekosistem Produk

1. **TraceOrbit Tracemark** — Analisa market, pergerakan kurs valas (USD/IDR, EUR/IDR, SGD/IDR), aliran modal, dan risiko kredit sektor strategis secara real-time.
2. **GravitonShield OS** — Sistem operasi hardened dengan isolasi proses, proteksi anti-spyware, dan enkripsi disk penuh untuk perangkat analis di lapangan.
3. **TraceOrbit Core** — Mesin korelasi data yang menyatukan sensor, log jaringan, berita ekonomi, dan titik geospasial (termasuk zona merah) ke dalam satu peta situasi.
4. **TraceOrbit Sentinel** — Asisten AI operasional yang menganalisis anomali, mengarahkan fokus peta (`flyTo`), dan menyiapkan rekomendasi taktis dengan jejak audit permanen.

## 3. Arsitektur & Stack

- **Framework:** React Router v8 (SSR + Client) + Vite + TypeScript
- **Styling & UI:** Tailwind CSS v4, `shadcn/ui` (Base UI), AI Elements (`app/components/ai-elements/message.tsx`), `lucide-react`
- **Peta:** MapLibre GL (`app/components/ui/map.tsx`, `app/components/dashboard/threat-network.tsx`)
- **Chart:** `shadcn/ui` Chart (`app/components/ui/chart.tsx`) + Recharts
- **Backend API Routes:**
  - `POST /api/agent` (`app/routes/api.agent.ts`): Asisten AI OpenAI-compatible dengan konteks peta + data ekonomi real-time serta native tool calling (`app/lib/agent-tools.server.ts`).
  - `GET /api/ekonomi` (`app/routes/api.ekonomi.ts`): Snapshot kurs, kuotasi pasar, makro, dan berita ekonomi real-time.
  - `GET /api/berita-ekonomi` (`app/routes/api.berita-ekonomi.ts`): Berita ekonomi live dari RSS publik.

## 4. Aturan Desain & UX

- **Tanpa `uppercase` berlebihan** pada label, badge, atau judul kartu.
- **Satu border bersih** per kartu/tooltip (tidak ada border ganda atau kartu bertumpuk).
- **Responsif penuh** untuk desktop dan mobile.
- **Verifikasi wajib:** `npm run build` harus lulus tanpa error sebelum selesai.
