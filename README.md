# TraceOrbit

Platform intelijen ekonomi, pasar, rantai pasok, dan keamanan operasional untuk tema
**Tech League 2026 — Software Development (GDGoC IPB)**, _"Agentic Era: Human-AI
Collaboration in the Digital Economy"_. Semua data berasal dari API publik real-time,
tanpa data dummy. Keputusan akhir tetap di tangan manusia (_human-in-the-loop_).

**Live demo:** <https://traceorbit-core-production.up.railway.app/>

## Fitur Utama

- **Intelijen live & ekonomi real-time** — gempa BMKG, cuaca Open-Meteo, kerentanan
  CISA KEV, berita RSS/GDACS, posisi pesawat ADS-B, kurs ECB, kuotasi pasar
  (IHSG, saham IDX, valas, obligasi, komoditas), makro World Bank, kripto CoinGecko,
  dan berita ekonomi dari 12 kanal.
- **Native LLM tool calling** — `/api/agent` menjalankan loop `tools`/`tool_calls`
  OpenAI-compatible (maks. 3 putaran) sehingga model memilih dan mengeksekusi tool
  nyata (`get_live_signals`, `get_economy_snapshot`, `search_live_news`,
  `get_city_weather`, `plan_red_zone`) sebelum menyusun analisis.
- **Jejak eksekusi transparan** — setiap panggilan tool dikembalikan sebagai
  `toolTrace` (nama, argumen, status, ringkasan, durasi) dan ditampilkan pada panel
  chat serta dicatat di `audit_logs`.
- **Peta taktis & connection map** — MapLibre GL dengan overlay geospasial
  (ring, sector, fov, azimuth, buffer, ellipse, corridor, radar, voronoi, dll.),
  auto-fokus peta, zona merah radius risiko, dan graf hubungan entitas.
- **Human-in-the-loop + audit trail** — rekomendasi agent menunggu tombol
  Setujui/Tolak; setiap keputusan manusia ditulis ke audit (Supabase atau JSONL lokal)
  dengan retensi 24 jam.
- **RBAC admin / analyst / viewer** — ditegakkan di server, bukan hanya di UI.
  Viewer tidak dapat menulis audit, feedback, maupun bertanya ke agent.
- **Rate limit terdistribusi** — Postgres (`hit_rate_limit`) bila sesi tersedia,
  fallback in-memory; origin check, validasi Zod, dan batas ukuran body pada semua POST.

## Tech Stack

| Lapisan     | Teknologi                                       | Versi (`package.json`) |
| ----------- | ----------------------------------------------- | ---------------------- |
| Runtime     | Node.js                                         | 24 (CI & Docker)       |
| Framework   | React Router (SSR)                              | `^8.5.4`               |
| Bahasa      | TypeScript                                      | `^5.9.3`               |
| Build       | Vite                                            | `^8.0.3`               |
| Styling     | Tailwind CSS                                    | `^4.2.2`               |
| UI kit      | shadcn/ui (Base UI) + `lucide-react`            | `^4.24.1` / `^1.9.0`   |
| AI          | AI SDK, AI Elements, provider OpenAI-compatible | `^7.1.16`              |
| Peta        | MapLibre GL + Turf                              | `^6.22.0` / `^7.5.1`   |
| Chart       | Recharts + shadcn/ui Chart                      | `^3.8.0`               |
| Data & Auth | Supabase JS + `@supabase/ssr`                   | `^2.121.0` / `^0.12.7` |
| Validasi    | Zod                                             | `^4.6.7`               |
| Test        | Vitest                                          | `^5.1.2`               |

## Prasyarat Sistem

- **Node.js 24** dan npm 11+ (selaras dengan `.github/workflows/ci.yml`).
- **Proyek Supabase** (Postgres + Auth) untuk mode produksi; tanpa Supabase,
  dashboard bersikap fail-closed dan hanya audit/retensi lokal yang aktif.
- **API key LLM** yang kompatibel dengan endpoint `/chat/completions`
  (Aivokey, OpenAI, DeepSeek, Gemini-compatible gateway, dll.).
- **Docker** (opsional) untuk build/deploy image produksi.
- Akun Cloudflare Turnstile (opsional) bila CAPTCHA login diaktifkan.

## Environment Variables

Salin `.env.example` menjadi `.env` lalu isi nilainya.

| Variabel                                                     | Wajib      | Fungsi                                                                      |
| ------------------------------------------------------------ | ---------- | --------------------------------------------------------------------------- |
| `AI_API_URL`                                                 | ya         | Base URL provider OpenAI-compatible (default `https://api.aivokey.dev/v1`). |
| `AI_API_KEY`                                                 | ya         | Kunci API LLM; jika kosong `/api/agent` menolak dengan 500.                 |
| `AI_MODEL`                                                   | ya         | Nama model (default `deepseek-v4.1-flash`).                                 |
| `AI_MAX_TOKENS`                                              | tidak      | Batas token jawaban (500–6000, default 6000).                               |
| `AGENT_DAILY_LIMIT`                                          | tidak      | Kuota pertanyaan agent per user per hari (default 200).                     |
| `HTTP_USER_AGENT`                                            | tidak      | Override User-Agent untuk request ke sumber publik.                         |
| `TRUST_PROXY`                                                | tidak      | `1`/`true` hanya di balik reverse proxy tepercaya agar IP header dipakai.   |
| `SUPABASE_URL`                                               | produksi   | URL proyek Supabase (fallback `VITE_SUPABASE_URL`).                         |
| `SUPABASE_ANON_KEY`                                          | produksi   | Anon key untuk sesi user (fallback `VITE_SUPABASE_PUBLISHABLE_KEY`).        |
| `SUPABASE_PUBLISHABLE_KEY` / `VITE_SUPABASE_PUBLISHABLE_KEY` | tidak      | Alias kunci publishable baru.                                               |
| `VITE_SUPABASE_URL`                                          | tidak      | Fallback URL Supabase untuk build Vite.                                     |
| `SUPABASE_SECRET_KEY` / `SUPABASE_SERVICE_ROLE_KEY`          | admin/seed | Service role; **jangan** diekspos ke browser. Dipakai cron & seed.          |
| `CRON_SECRET`                                                | cron       | Minimal 16 karakter; tanpa nilai ini endpoint cron fail-closed 503.         |
| `LOG_LEVEL`                                                  | tidak      | `debug`/`info`/`warn`/`error` (default `info`).                             |
| `SEED_USER_EMAIL`                                            | seed       | Email akun seed (default `admin@traceorbit.id`).                            |
| `SEED_USER_PASSWORD`                                         | seed       | Password akun seed; acak bila kosong.                                       |
| `SEED_USER_NAME`                                             | seed       | Nama tampilan akun seed.                                                    |
| `SEED_USER_ROLE`                                             | seed       | Role akun seed: `admin` (default) atau `analyst`.                           |
| `VITE_TURNSTILE_SITE_KEY`                                    | captcha    | Site key Turnstile untuk form login/register.                               |
| `TURNSTILE_SECRET_KEY`                                       | captcha    | Secret key Turnstile untuk verifikasi server-side.                          |
| `APP_BASE_URL`                                               | cron GH    | Base URL aplikasi untuk job GitHub Actions `cron-snapshot`.                 |

## Getting Started

```bash
# 1. Install dependensi (Node 24)
npm install

# 2. Siapkan environment
cp .env.example .env
#    isi AI_API_KEY, AI_API_URL, AI_MODEL, SUPABASE_URL, SUPABASE_ANON_KEY

# 3. Siapkan skema database
npm run db:bundle          # regenerate supabase/schema.sql dari migrasi
#    tempel isi supabase/schema.sql di Supabase SQL Editor lalu Run

# 4. (Opsional) buat akun seed/demo
SEED_USER_ROLE=analyst npm run seed

# 5. Jalankan mode pengembangan
npm run dev                # http://localhost:5173
```

Build & jalankan produksi:

```bash
npm run build
npm start                  # react-router-serve ./build/server/index.js
```

Docker:

```bash
docker build -t traceorbit .
docker run --env-file .env -p 3000:3000 traceorbit
```

Verifikasi sebelum submit (sama dengan CI):

```bash
npm run db:bundle && git diff --exit-code supabase/schema.sql
npm run typecheck
npm test
npm run build
```

## Contoh Penggunaan

1. Login sebagai `analyst`, buka `/dashboard`, lalu tanyakan:

   > "Analisis kurs USD/IDR hari ini dan cek cuaca Jakarta"

2. Agent memanggil tool yang relevan, lalu membalas dengan JSON terstruktur.
   Contoh respons ringkas dari `POST /api/agent`:

   ```json
   {
     "configured": true,
     "reply": "**1) Situasi inti:** ...",
     "focusId": "kurs-usd-idr",
     "mapFocus": {
       "center": [106.8456, -6.2088],
       "zoom": 10,
       "label": "Jakarta"
     },
     "recommendations": [
       "Pantau pelemahan rupiah terhadap USD",
       "Cek eksposur impor energi"
     ],
     "connectionMap": null,
     "overlays": [],
     "toolTrace": [
       {
         "tool": "get_economy_snapshot",
         "args": {},
         "status": "ok",
         "summary": "78 kuotasi pasar · 42 berita ekonomi",
         "durationMs": 812
       },
       {
         "tool": "get_city_weather",
         "args": { "city": "Jakarta" },
         "status": "ok",
         "summary": "Jakarta: 29°C",
         "durationMs": 1043
       }
     ]
   }
   ```

   Panel chat menampilkan bagian **panggilan tool** yang bisa diperluas; klik untuk
   melihat argumen, status, ringkasan hasil, dan durasi tiap eksekusi.

3. Alur **Human-in-the-Loop**: rekomendasi agent muncul dengan tombol Setujui/Tolak.
   Keputusan dikirim ke `POST /api/audit` (`kind: "human"`), sehingga jejak audit
   mencatat siapa memutuskan apa, kapan.

## Akun Demo

Gunakan akun demo berikut untuk login di `/login` (sudah berstatus `approved`,
role `analyst`):

| Peran   | Email                   | Password              |
| ------- | ----------------------- | --------------------- |
| analyst | `analyst@traceorbit.id` | `TraceOrbit#Demo2026` |

Membuat/menyetel ulang akun demo lewat script seed:

```bash
SEED_USER_EMAIL=analyst@traceorbit.id \
SEED_USER_PASSWORD='TraceOrbit#Demo2026' \
SEED_USER_NAME='Analyst Demo' \
SEED_USER_ROLE=analyst \
npm run seed
```

Catatan keamanan:

- Akun demo ini khusus penjurian; **rotasi password** sebelum aplikasi dipakai
  publik luas dan perbarui tabel di atas.
- Jangan pernah commit password produksi/pribadi ke repositori publik; `.env`
  sudah di-ignore.
- Akun seed langsung berstatus `approved` sehingga bisa login melewati migrasi
  `0007_approval.sql`. Akun baru dari halaman register tetap `pending` sampai
  disetujui admin di `/dashboard/admin`.
- Service role (`SUPABASE_SECRET_KEY`) hanya untuk seed/cron, bukan untuk browser.

## Lisensi & Atribusi

**Proprietary — All Rights Reserved** © 2026 TraceOrbit Team.
Lihat [`LICENSE`](./LICENSE).

- Perangkat lunak ini **bukan open source** dan **tidak ada lisensi umum** yang
  diberikan. Menyalin, memodifikasi, membangun, men-deploy, mendistribusikan,
  menyublisensikan, menjual, atau memakai dalam bentuk apa pun — komersial
  maupun non-komersial — **wajib izin tertulis** dari TraceOrbit Team
  (`licensing@traceorbit.id`).
- Satu-satunya pengecualian: panitia/juri Tech League 2026 (GDGoC IPB) boleh
  melihat repositori publik dan mengakses aplikasi demo semata-mata untuk
  menilai karya; tanpa hak menyalin, mengubah, atau men-deploy ulang.
- Lisensi ini tidak memberikan hak atas nama atau logo TraceOrbit.

- Data publik: BMKG, Open-Meteo, Frankfurter/ECB, CISA KEV, GDACS, OpenSky
  Network/ADSB.lol, TradingView Scanner, World Bank Open Data, CoinGecko,
  Alternative.me, serta RSS Antara, CNBC, CNN Indonesia, Tempo, Katadata,
  Kontan, Detik, Republika, BBC, MarketWatch, Google News, dan Bing News.
- Pustaka: React Router, React, Tailwind CSS, shadcn/ui & Base UI, AI SDK,
  MapLibre GL, Turf, Recharts, Supabase, Zod, Vitest, dan `lucide-react`.
- Penggunaan AI: analisis naratif dihasilkan oleh model bahasa melalui endpoint
  OpenAI-compatible yang dikonfigurasi operator; semua angka dan fakta berasal
  dari tool/snapshot data live dan wajib diverifikasi manusia sebelum bertindak.

## Backend & Endpoint

Server React Router sekaligus backend. Semua akses database lewat
`app/lib/*.server.ts`; tidak ada Supabase client atau token di browser.

| Endpoint                       | Akses                | Fungsi                                       |
| ------------------------------ | -------------------- | -------------------------------------------- |
| `POST /api/agent`              | sesi user, 12/menit  | Trace AI + native tool calling               |
| `GET /api/live`                | sesi user, 60/menit  | Snapshot sinyal live                         |
| `GET /api/live/stream`         | sesi user, 12 konek  | SSE snapshot live/economy (`?kind=economy`)  |
| `GET/POST /api/audit`          | sesi user            | Baca/tulis audit                             |
| `GET /api/audit/export`        | sesi user            | Ekspor audit CSV/JSON                        |
| `GET/POST /api/feedback`       | sesi user            | Umpan balik jawaban AI                       |
| `GET/DELETE /api/history`      | sesi user            | Riwayat analisis (`?limit=&offset=`, `?id=`) |
| `GET /api/ekonomi`             | sesi user, 60/menit  | Snapshot ekonomi + berita                    |
| `GET /api/berita-ekonomi`      | sesi user, 60/menit  | Berita ekonomi live                          |
| `GET /api/ontology`            | sesi user, 30/menit  | Graf entitas dari audit                      |
| `GET/PATCH /api/admin/members` | sesi admin, 30/menit | Daftar anggota dan ubah role/status          |
| `GET /api/health`              | publik               | Status Supabase Auth, skema, AI, cron        |
| `POST /api/cron/snapshot`      | `CRON_SECRET`        | Job snapshot + pembersihan retensi           |

### Role dan admin panel

| Role    | Baca data | Tulis audit/feedback, tanya agent | Kelola anggota |
| ------- | --------- | --------------------------------- | -------------- |
| admin   | ya        | ya                                | ya             |
| analyst | ya        | ya                                | tidak          |
| viewer  | ya        | ditolak 403                       | tidak          |

`/dashboard/admin` hanya dirender untuk admin. `PATCH /api/admin/members` memanggil
RPC yang memeriksa role pemanggil sendiri, menolak perubahan role/status akun
sendiri, dan menulis jejak audit otomatis. Semua endpoint tulis memakai
`readOnlyDenial()` sehingga pengamat tidak bisa menulis walau memanggil API langsung.

### Database

Sumber kebenaran skema ada di `supabase/migrations/*.sql`.

```bash
npm run db:bundle     # regenerate supabase/schema.sql dari migrasi
```

Detail tabel, policy RLS, fungsi, dan retensi ada di
[`supabase/README.md`](./supabase/README.md).

### Job terjadwal

`.github/workflows/cron-snapshot.yml` memanggil `POST /api/cron/snapshot` tiap 30
menit (butuh secret `APP_BASE_URL` dan `CRON_SECRET` di repo GitHub). Job ini
menyimpan snapshot ke tabel `snapshots` dan membersihkan data kedaluwarsa.

### Test

```bash
npm run typecheck
npm test              # vitest: rate limit, guard, retensi, skema, cron, validasi, agent tools
```

CI (`.github/workflows/ci.yml`) menjalankan cek drift `schema.sql`, typecheck,
test, dan build pada setiap push/PR.
