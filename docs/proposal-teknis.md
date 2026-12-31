# Proposal Teknis — TraceOrbit

> Draft isi untuk **Tech League 2026 — Software Development (GDGoC IPB)**.
> Salin ke template cover resmi (`ipb.link/cover-proposal-tech-league`), lalu ikuti
> format: Times New Roman 14 (judul) / 12 (isi), spasi 1,5, justified, A4 portrait,
> margin kiri 4 cm dan atas/kanan/bawah 3 cm, maks. 10 halaman isi.
> Nama berkas: `SoftDev_<Nama Tim>_<Nama Ketua Tim>_Proposal.pdf`.
> Ganti seluruh `<...>` dengan data tim sebelum submit (6 Januari 2027, 23.59 WIB).

**Anggaran halaman (maks. 10 halaman isi, tabel & diagram ikut dihitung):**

| Bagian | Target | Catatan jika melebihi |
| --- | --- | --- |
| B Latar belakang | 1,5 hlm | Padatkan B.3 menjadi 3 butir |
| C Solusi | 1,5 hlm | Tabel C.3 boleh dipindah ke lampiran |
| D Rancangan teknis | 3 hlm | Diagram ASCII diganti diagram vektor agar ringkas |
| E Rencana pengerjaan | 1 hlm | Gabungkan E.1 dan E.2 bila sempit |
| F Dampak | 1 hlm | — |
| G Kesimpulan | 0,75 hlm | — |
| H Pustaka (di luar 10 hlm) | 1 hlm | Maksimal 10 rujukan |
| I Lampiran (di luar 10 hlm) | 5 hlm | 6 screenshot + 3 blok kode |

Draft ini ±2.800 kata (sekitar 8 halaman isi pada TNR 12/spasi 1,5). Jika
melebihi, potong dulu B.1 dan C.3, bukan D (bagian D bernilai 15% pada kriteria
arsitektur).

## A. Sampul (Cover)

Gunakan template resmi `ipb.link/cover-proposal-tech-league` tanpa mengubah
tata letaknya, lalu isi data pada tabel identitas di atas. Sampul tidak dihitung
dalam 10 halaman isi.

## Identitas Karya

| Item | Isi |
| --- | --- |
| Nama tim | `<Nama Tim>` |
| Ketua tim | `<Nama Ketua> — <NIM/NISN>` |
| Anggota | Raka Rizqi; Josua Fransisco; Arjuna Pratama Wibowo; Victor Dominicus |
| Judul karya | **TraceOrbit — Ruang Kendali Intelijen Ekonomi Digital dengan Agen AI yang Dapat Diaudit** |
| Bentuk produk | Aplikasi web (React Router SSR, responsif desktop & mobile) |
| Repositori | `https://github.com/rizqianymore/traceorbit-core` (publik) |
| Live demo | `https://traceorbit-core-production.up.railway.app/` |
| Akun demo | `analyst@traceorbit.id` / `TraceOrbit#Demo2026` (role `analyst`) |

---

## B. Latar Belakang Masalah

### B.1 Masalah nyata

Ekonomi digital Indonesia bergerak lebih cepat daripada kemampuan analis
memverifikasinya. Satu analis di tim treasury, risk, atau intelijen pasar hari ini
harus memantau secara bersamaan: kurs dan kuotasi pasar, rilis makro, berita
ekonomi dari belasan kanal, peristiwa bencana yang mengganggu rantai pasok, dan
sinyal keamanan siber. Data tersedia, tetapi tersebar pada puluhan API dan feed
dengan format, latensi, dan tingkat kepercayaan yang berbeda.

Akibatnya muncul tiga masalah operasional yang konkret:

1. **Waktu reaksi lebih lambat dari peristiwa.** Analis menghabiskan waktu
   memindahkan angka antar tab sebelum sempat menilai dampaknya.
2. **Chatbot AI menambah risiko, bukan mengurangi.** Asisten teks generatif yang
   menjawab dari ingatan model sering menghasilkan angka yang tidak dapat
   diverifikasi, tanpa jejak sumber, dan tanpa cara menghentikan aksi yang salah.
3. **Keputusan tidak dapat diaudit.** Rekomendasi yang tersebar di percakapan
   tidak menunjukkan data apa yang dipakai, tool apa yang dijalankan, dan siapa
   yang menyetujuinya — padahal inilah yang dituntut fungsi kepatuhan.

### B.2 Target pengguna

**Satu pelanggan utama:** analis intelijen pasar dan risiko di perusahaan
menengah–besar (treasury, risk management, supply chain, atau unit intelijen
korporat) yang membutuhkan satu layar situasi untuk keputusan harian.

**Pengguna sekunder:** manajer/kepala unit yang memberi persetujuan atas
rekomendasi, dan tim kepatuhan yang membaca jejak audit.

### B.3 Bukti pendukung

- Feed resmi yang dipakai tersedia dan dapat diverifikasi: BMKG (gempa),
  Open-Meteo (cuaca), CISA KEV (kerentanan yang dieksploitasi), ECB/Frankfurter
  (kurs acuan), World Bank Open Data (makro), CoinGecko (kripto), serta RSS
  Antara, CNBC, CNN Indonesia, Tempo, Katadata, Kontan, Detik, Republika, BBC,
  MarketWatch, Google News, dan Bing News.
- Latensi data berbeda per sumber (kurs ECB bertanggal acuan harian; kuotasi
  TradingView tertunda 10–15 menit). Perbedaan ini harus ditampilkan, bukan
  disembunyikan — TraceOrbit mencantumkan stempel waktu dan umur data pada
  setiap jawaban agent.
- Rendahnya kepercayaan pada keluaran AI tanpa sumber adalah alasan
  human-in-the-loop menjadi syarat tema, bukan pilihan desain.

### B.4 Batasan ruang lingkup

- Cakupan geografis: Indonesia sebagai fokus, dengan pembanding ASEAN dan pasar
  global.
- Keputusan investasi/eksekusi transaksi **tidak** dilakukan sistem; sistem
  berhenti pada analisis dan rekomendasi.
- Tidak ada data pelanggan internal; hanya data publik terbuka.
- Kualitas jawaban bergantung pada ketersediaan API publik dan provider LLM
  yang dikonfigurasi operator.

---

## C. Solusi yang Ditawarkan

### C.1 Bentuk produk

Aplikasi web SSR satu halaman kerja (bukan chatbot telanjang), terdiri dari:
peta situasi, panel sinyal live, panel ekonomi, ruang chat agent, jejak tool,
pusat audit, dan panel admin. Semua angka berasal dari endpoint real-time; tidak
ada data dummy pada jalur produksi.

### C.2 Lima fitur utama

1. **Ruang situasi live** — gempa BMKG, cuaca, kerentanan CISA KEV, berita
   GDACS/RSS, posisi pesawat ADS-B, kurs ECB, kuotasi pasar (IHSG, saham IDX,
   valas, obligasi, komoditas), makro World Bank, kripto, dan berita ekonomi dari
   12 kanal, disajikan dengan stempel waktu dan status kesegaran data.
2. **Agen AI dengan native tool calling** — model memilih dan menjalankan lima
   tool nyata (`get_live_signals`, `get_economy_snapshot`, `search_live_news`,
   `get_city_weather`, `plan_red_zone`) dalam loop maksimal tiga putaran sebelum
   menyusun analisis. Bukan prompt-response wrapper.
3. **Jejak eksekusi yang terlihat** — setiap panggilan tool dikembalikan sebagai
   `toolTrace` (nama, argumen, status, ringkasan, durasi) dan ditampilkan pada
   panel chat yang dapat diperluas, serta dicatat ke `audit_logs`.
4. **Human-in-the-loop teruji** — rekomendasi agent tidak langsung dieksekusi;
   analis menekan **Setujui** atau **Tolak**, keputusan ditulis ke audit dengan
   identitas pelaku dan waktu. Viewer ditolak 403 di server, bukan hanya di UI.
5. **Peta taktis & zona risiko** — MapLibre GL dengan overlay geospasial
   (ring, sector, fov, azimuth, buffer, ellipse, corridor, radar, voronoi),
   fokus peta otomatis dari jawaban agent, zona merah radius risiko, dan graf
   hubungan entitas dari audit.

### C.3 Keunggulan dibanding solusi eksisting

| Aspek | Chatbot AI generik | Terminal data / dashboard pasif | TraceOrbit |
| --- | --- | --- | --- |
| Sumber angka | Dari ingatan model | Manual, tab terpisah | Tool live, tercatat per panggilan |
| Aksi sistem | Tidak ada | Tidak ada | Panggil API, kueri DB, tulis audit, gambar peta |
| Penghentian aksi | Tidak ada | — | Gerbang persetujuan manusia |
| Audit | Tidak ada | Log terpisah | `audit_logs` + ekspor CSV/JSON |
| Kontrol akses | Tidak ada | Bervariasi | RBAC server-side admin/analyst/viewer |
| Batas biaya | Tidak terkendali | — | Rate limit 12/menit + kuota harian per user |

### C.4 Pembagian peran agen AI dan manusia

| Tahap | Agen AI | Manusia |
| --- | --- | --- |
| Menerima tujuan | Menafsirkan pertanyaan, memecah sub-tugas | Menentukan pertanyaan/tujuan |
| Mengumpulkan bukti | Memilih & menjalankan tool, membaca snapshot | Memverifikasi sumber bila perlu |
| Menyusun analisis | Membuat narasi + rekomendasi + fokus peta | Menilai kelayakan |
| Aksi kritis | Mengusulkan, tidak mengeksekusi | **Menyetujui / menolak** (checkpoint) |
| Pasca-keputusan | Mencatat `toolTrace` dan hasil | Bertanggung jawab atas keputusan |

---

## D. Rancangan Teknis

### D.1 Diagram arsitektur sistem

```text
┌──────────────────────────── Browser (React 19, Tailwind v4, shadcn/ui) ───────────────────────────┐
│  Landing  │  Dashboard: peta MapLibre · sinyal live · ekonomi · chat agent · audit · admin        │
└───────────────▲───────────────────────────────────────────────┬──────────────────────────────────┘
                │ HTML/SSR + SSE (/api/live/stream)             │ fetch JSON (cookie sesi Supabase)
┌───────────────┴───────────────────────────────────────────────▼──────────────────────────────────┐
│                       React Router v8 SSR (Node 24) — route loader/action + API routes            │
│  /api/agent · /api/live · /api/ekonomi · /api/berita-ekonomi · /api/audit · /api/feedback         │
│  /api/history · /api/ontology · /api/admin/members · /api/health · /api/cron/snapshot            │
│                                                                                                  │
│  Lapisan lib (server-only):                                                                      │
│   agent-tools.server ── tool registry + Zod + timeout 25 s                                        │
│   live-data.server ──── snapshot live (TTL cache)                                                 │
│   economy-data.server ─ snapshot ekonomi                                                            │
│   news-search.server ── Google/Bing News RSS                                                       │
│   red-zone.server ───── rencana zona risiko                                                         │
│   supabase.server ───── sesi, RBAC, RPC;  audit-store.server ─── Supabase / JSONL lokal            │
└───────────┬───────────────────────────────┬───────────────────────────────┬──────────────────────┘
            │ OpenAI-compatible /chat/completions │ Supabase Postgres + Auth        │ API publik (HTTPS)
            ▼                               ▼                               ▼
   Provider LLM (tools/tool_calls)   profiles · audit_logs ·           BMKG · Open-Meteo · CISA KEV
                                      agent_feedback · analysis_history ECB · World Bank · CoinGecko
                                      rate_limit_buckets · snapshots    RSS berita · ADS-B · GDACS
```

### D.2 Alur kerja pengguna dan interaksi agen

1. Analis login (Supabase Auth) → dashboard memuat snapshot live + ekonomi.
2. Analis mengirim pertanyaan pada `/api/agent`, mis. *"Analisis kurs USD/IDR
   hari ini dan cek cuaca Jakarta"*.
3. Server memeriksa sesi, role, rate limit (12/menit), kuota harian (200/user),
   origin, dan skema body (Zod), lalu menyusun system prompt + konteks snapshot.
4. Model membalas dengan `tool_calls`; server memvalidasi argumen dengan Zod,
   menjalankan handler (timeout 25 s, error tidak pernah dilempar ke client),
   mengembalikan hasil sebagai pesan `role: "tool"`, dan mengulang maksimal 3
   putaran. Bila provider menolak `tools` (4xx), sistem otomatis mengulang tanpa
   tools agar kompatibel.
5. Jawaban final berupa JSON terstruktur: `reply`, `focusId`, `mapFocus`,
   `recommendations`, `redZones`, `news`, `connectionMap`, `overlays`,
   `toolTrace`.
6. UI menampilkan panel **panggilan tool** yang dapat diperluas, memfokuskan
   peta, dan menampilkan kartu rekomendasi.
7. Analis menekan Setujui/Tolak → `POST /api/audit` (`kind: "human"`) mencatat
   keputusan; riwayat tersimpan pada `analysis_history`.
8. Job cron tiap 30 menit menyimpan snapshot dan membersihkan data kedaluwarsa.

### D.3 Spesifikasi integrasi AI

- **Pola integrasi:** OpenAI-compatible `POST {AI_API_URL}/chat/completions`
  dengan `tools` + `tool_choice: "auto"`; `temperature 0.1`, `max_tokens`
  terkonfigurasi, `reasoning_effort: "low"`, timeout 90 s.
- **Model:** dikonfigurasi operator melalui `AI_MODEL` (default
  `deepseek-v4.1-flash`), sehingga vendor dapat diganti tanpa mengubah kode.
- **Loop:** maksimal 3 putaran tool + 1 jawaban final, maksimal 5 panggilan per
  putaran, hasil tool dipotong 12.000 karakter.
- **Daftar tool yang dipanggil agen:**

| Tool | Argumen (Zod) | Sumber eksternal | Kegunaan |
| --- | --- | --- | --- |
| `get_live_signals` | `category?` (enum), `limit?` (1–12) | BMKG, Open-Meteo, CISA KEV, RSS/GDACS, pasar, ADS-B | Bukti kejadian sebelum menyebut angka |
| `get_economy_snapshot` | — | TradingView Scanner, ECB, World Bank, CoinGecko, RSS ekonomi | Kuotasi, kurs, makro, kripto, berita |
| `search_live_news` | `query` (2–120) | Google News RSS, Bing News RSS | Berita on-demand per kata kunci |
| `get_city_weather` | `city` (2–40) | Open-Meteo geocoding + forecast | Cuaca kota & 3 hari ke depan |
| `plan_red_zone` | kota/area + parameter radius | Turf + geocoding | Rencana zona risiko untuk peta |

- **Keamanan & keandalan:** setiap tool memiliki timeout 25 s, validasi skema,
  cache TTL, dan hasil error terstruktur (`{ error }`) yang tetap dikirim ke
  model alih-alih menggagalkan seluruh permintaan.
- **Transparansi:** `toolTrace` dikirim ke UI dan diringkas ke `audit_logs`
  bersama pertanyaan, jawaban, dan identitas peminta.

### D.4 Tech stack dan dependency utama

| Lapisan | Teknologi | Versi |
| --- | --- | --- |
| Runtime | Node.js | 24 |
| Framework | React Router (SSR) | `^8.5.4` |
| UI | React | `^19.3.1` |
| Bahasa | TypeScript | `^5.9.3` |
| Build | Vite | `^8.0.3` |
| Styling | Tailwind CSS | `^4.2.2` |
| Komponen | shadcn/ui (Base UI), `lucide-react` | `^1.91.0` |
| Animasi | Motion | `^15.0.2` |
| AI | AI SDK, AI Elements | `^7.1.16` |
| Peta | MapLibre GL, Turf | `^6.22.0`, `^7.5.1` |
| Chart | Recharts | `^3.8.0` |
| Data & Auth | `@supabase/supabase-js`, `@supabase/ssr` | `^2.121.0`, `^0.12.7` |
| Validasi | Zod | `^4.6.7` |
| Test | Vitest | `^5.1.2` |
| Deploy | Docker + Railway | — |

**Basis data (6 tabel):** `profiles`, `audit_logs`, `agent_feedback`,
`analysis_history`, `rate_limit_buckets`, `snapshots`. RLS aktif pada seluruh
tabel; fungsi RPC `hit_rate_limit`, `append_audit_log`, `admin_set_member_role`,
`cleanup_expired_data` menjaga penulisan tetap server-side. Retensi: audit &
riwayat 24 jam, snapshot 48 jam, bucket rate limit 1 hari.

---

## E. Rencana Pengerjaan

### E.1 Pembagian peran

| Anggota | Peran teknis | Tanggung jawab utama |
| --- | --- | --- |
| `<Nama Ketua>` | Ketua & integrasi | Koordinasi, integrasi agen, proposal, demo |
| Raka Rizqi | Backend, database & AI | API route, tool registry, Supabase/RPC, seed |
| Josua Fransisco | Tech lead & DevOps | Arsitektur SSR, Docker/Railway, CI, cron |
| Arjuna Pratama Wibowo | UI/UX & frontend | Dashboard, chat/trace UI, peta, desain |
| Victor Dominicus | QA, performa & SEO | Vitest, typecheck, build, audit aksesibilitas |

### E.2 Jadwal pengembangan (7 Desember 2026 – 6 Januari 2027)

| Tahap | Tanggal | Keluaran |
| --- | --- | --- |
| Fondasi & audit | 7–13 Des | Skema migrasi 0001–0003, auth, RLS, rate limit |
| Dashboard live | 14–20 Des | Peta, sinyal, ekonomi, SSE, chart |
| Agen & HITL | 21–27 Des | `/api/agent`, audit, feedback, admin approval, RBAC |
| Tool calling | 28 Des–2 Jan | `agent-tools.server`, loop 3 putaran, trace UI, 75 test |
| Pengerasan | 3–5 Jan | Docker, health check, retensi, README, lisensi, deploy |
| Finalisasi | 6 Jan | Smoke test live, video, poster, unggah |

---

## F. Dampak dan Keberlanjutan

### F.1 Tolak ukur keberhasilan

- **Waktu analisis:** dari berpindah 4–6 tab menjadi satu pertanyaan + panel
  bukti; target < 60 detik untuk jawaban bersumber.
- **Ketertelusuran:** 100% jawaban agent membawa `toolTrace`; 100% keputusan
  manusia tercatat di audit dengan pelaku dan waktu.
- **Keandalan:** build, typecheck, dan 75 unit test hijau; health check melapor
  status Supabase, skema, AI, dan cron.
- **Kendali biaya:** rate limit 12/menit dan kuota 200 pertanyaan/user/hari.
- **Adopsi awal:** 3–5 analis pilot menilai kegunaan dan presisi sumber.

### F.2 Potensi implementasi nyata

Pola yang dibangun dapat dipakai langsung di treasury (pemantauan kurs dan
likuiditas), manajemen risiko rantai pasok (bencana + cuaca + berita), dan unit
intelijen korporat (sinyal siber + geopolitik). Karena seluruh data bersifat
publik, produk dapat dipasang tanpa integrasi data internal; penambahan feed
privat dilakukan sebagai modul tool baru tanpa mengubah loop agent.

### F.3 Rencana setelah kompetisi

1. **Tool tambahan** — kueri database internal, webhook tiket, ekspor laporan.
2. **Multi-tenant** — isolasi workspace dan kuota per organisasi.
3. **Evaluasi kualitas** — set uji jawaban + skor ketepatan sumber.
4. **Distribusi** — image Docker, helm chart, dan dokumentasi operator.
5. **Komersialisasi** — lisensi komersial per organisasi (lihat `LICENSE`).

---

## G. Kesimpulan dan Saran

TraceOrbit menunjukkan bahwa agen AI pada ekonomi digital dapat dibuat
**terverifikasi dan terkendali**: model tidak menjawab dari ingatan, tetapi
memanggil tool live yang terekam; aksi kritis menunggu persetujuan manusia; dan
setiap langkah dapat diaudit. Batasan teknis yang tersisa:

| Batasan | Saran penyempurnaan |
| --- | --- |
| Jawaban bergantung pada provider LLM eksternal | Fallback multi-provider + cache jawaban tervalidasi |
| Latensi sumber publik (10–15 menit pada kuotasi) | Tampilkan badge kesegaran per sumber, tambah sumber berbayar |
| Cakupan tool terbatas 5 fungsi | Registry tool terbuka + tool internal pelanggan |
| Uji kualitas jawaban belum terukur | Bangun set evaluasi dan metrik presisi sitasi |
| Retensi audit 24 jam | Kebijakan retensi per tenant + WORM export |

---

## H. Daftar Pustaka (IEEE)

[1] Badan Meteorologi, Klimatologi, dan Geofisika, "Gempabumi terkini," BMKG.
[Online]. Available: https://www.bmkg.go.id/ [Accessed: 31-Dec-2026].

[2] Open-Meteo, "Free Weather API," Open-Meteo. [Online]. Available:
https://open-meteo.com/ [Accessed: 31-Dec-2026].

[3] Cybersecurity and Infrastructure Security Agency, "Known Exploited
Vulnerabilities Catalog," CISA. [Online]. Available:
https://www.cisa.gov/known-exploited-vulnerabilities-catalog [Accessed:
31-Dec-2026].

[4] European Central Bank, "Euro foreign exchange reference rates," ECB.
[Online]. Available: https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html
[Accessed: 31-Dec-2026].

[5] World Bank, "World Bank Open Data," World Bank. [Online]. Available:
https://data.worldbank.org/ [Accessed: 31-Dec-2026].

[6] CoinGecko, "Cryptocurrency Data API," CoinGecko. [Online]. Available:
https://www.coingecko.com/en/api [Accessed: 31-Dec-2026].

[7] OpenAI, "Function calling," OpenAI API Documentation. [Online]. Available:
https://platform.openai.com/docs/guides/function-calling [Accessed:
31-Dec-2026].

[8] Supabase, "Row Level Security," Supabase Documentation. [Online].
Available: https://supabase.com/docs/guides/database/postgres/row-level-security
[Accessed: 31-Dec-2026].

[9] React Router, "Framework Mode," React Router Documentation. [Online].
Available: https://reactrouter.com/ [Accessed: 31-Dec-2026].

[10] OWASP Foundation, "OWASP Application Security Verification Standard
5.0," OWASP. [Online]. Available: https://owasp.org/www-project-application-security-verification-standard/
[Accessed: 31-Dec-2026].

---

## I. Lampiran (maks. 5 halaman)

### I.1 Tangkapan layar wajib (3–6 gambar, satu baris keterangan per gambar)

| No | Gambar | Keterangan satu baris |
| --- | --- | --- |
| 1 | Dashboard utama | Peta situasi dan panel sinyal live dengan stempel waktu. |
| 2 | Panel ekonomi | Kuotasi pasar, kurs, makro, dan berita ekonomi real-time. |
| 3 | Chat agent + `toolTrace` | Dua panggilan tool berstatus `ok` beserta durasi. |
| 4 | Kartu rekomendasi + Setujui/Tolak | Gerbang human-in-the-loop sebelum aksi kritis. |
| 5 | Pusat audit | Riwayat keputusan manusia dan ekspor CSV/JSON. |
| 6 | Panel admin anggota | Role dan status approval anggota. |

### I.2 Diagram pendukung

- **ERD ringkas:** `profiles (id, email, role, status)` ← `audit_logs`,
  `agent_feedback`, `analysis_history` (FK `user_id`); `rate_limit_buckets`
  (key, window, hits); `snapshots` (kind, payload, captured_at).
- **Alur otorisasi:** cookie sesi → `resolveUser` → cek role/status → RPC →
  RLS → audit.

### I.3 Potongan kode (maks. 10 baris per blok, Courier New 10 pt)

```ts
// Definisi tool untuk provider OpenAI-compatible
{ type: "function", function: { name: "get_economy_snapshot",
  description: "Ambil snapshot ekonomi real-time: kuotasi pasar, kurs FX, ...",
  parameters: { type: "object", properties: {}, required: [] } } }
```

```ts
// Eksekusi tool: timeout 25 s dan error terstruktur
const result = await handler(args).catch((error) => ({
  error: error instanceof Error ? error.message : "Tool gagal",
}))
```

```ts
// Pesan tool dikembalikan ke model pada putaran berikutnya
chatMessages.push({ role: "tool", tool_call_id: call.id,
  content: JSON.stringify(execution.result).slice(0, 12_000) })
```

### I.4 Deklarasi orisinalitas dan pengerjaan (wajib, hal. 20 guidebook)

Bagian dasar aplikasi (landing page, kerangka dashboard, autentikasi Supabase)
telah dibangun sebelum masa kompetisi dan belum pernah memenangkan kompetisi
apa pun. Selama periode 7 Desember 2026 – 6 Januari 2027, tim mengembangkan
secara signifikan: native tool calling (`app/lib/agent-tools.server.ts`), loop
`tools`/`tool_calls`, panel `toolTrace`, gerbang persetujuan human-in-the-loop,
RBAC dengan status approval, rate limit terdistribusi, retensi audit, serta
seluruh pengujian dan dokumentasi. Alat bantu AI (asisten coding) digunakan
untuk brainstorming, debugging, dan dokumentasi, dan dideklarasikan pada Surat
Pernyataan Orisinalitas. Seluruh data yang ditampilkan adalah data publik
terbuka; tidak ada kode, aset, atau karya pihak lain tanpa atribusi.
