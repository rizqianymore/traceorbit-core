# TraceOrbit

Platform intelijen ekonomi, pasar, rantai pasok, dan keamanan operasional.
React Router v8 (SSR) + TypeScript + Tailwind v4 + Supabase (Auth/Postgres).

## Menjalankan

```bash
npm install
cp .env.example .env      # isi AI_API_KEY, SUPABASE_URL, SUPABASE_ANON_KEY
npm run dev               # http://localhost:5173
```

Build produksi:

```bash
npm run build
npm start                 # react-router-serve ./build/server/index.js
```

Docker: `docker build -t traceorbit . && docker run --env-file .env -p 3000:3000 traceorbit`

## Backend

Server React Router sekaligus backend. Semua akses database lewat `app/lib/*.server.ts`;
tidak ada Supabase client atau token di browser.

### Endpoint

| Endpoint                       | Akses                | Fungsi                                       |
| ------------------------------ | -------------------- | -------------------------------------------- |
| `POST /api/agent`              | sesi user, 12/menit  | Trace AI, konteks peta + ekonomi real-time   |
| `GET /api/live`                | sesi user, 60/menit  | Snapshot sinyal live                         |
| `GET /api/live/stream`         | sesi user, 12 konek  | SSE snapshot live/economy (`?kind=economy`)  |
| `GET/POST /api/audit`          | sesi user            | Baca/tulis audit                             |
| `GET /api/audit/export`        | sesi user            | Ekspor audit CSV/JSON                        |
| `GET/POST /api/feedback`       | sesi user            | Umpan balik jawaban AI                       |
| `GET/DELETE /api/history`      | sesi user            | Riwayat analisis (`?limit=&offset=`, `?id=`) |
| `GET /api/ekonomi`             | sesi user, 60/menit  | Snapshot ekonomi + berita                    |
| `GET /api/berita-ekonomi`      | sesi user, 60/menit  | Berita ekonomi live                          |
| `GET /api/ontology`            | sesi user, 30/menit  | Graf entitas dari audit                      |
| `GET/PATCH /api/admin/members` | sesi admin, 30/menit | Daftar anggota dan ubah role                 |
| `GET /api/health`              | publik               | Status Supabase Auth, skema, AI, cron        |
| `POST /api/cron/snapshot`      | `CRON_SECRET`        | Job snapshot + pembersihan retensi           |

- Rate limit: Postgres (`hit_rate_limit`) bila sesi tersedia, fallback in-memory.
- Autentikasi: cookie httpOnly Supabase, RLS per user, `service role` hanya untuk cron.
- Retensi 24 jam untuk audit/feedback/riwayat, 48 jam untuk snapshot.
- Origin check pada semua POST, body dibatasi ukuran dan divalidasi Zod.
- Log terstruktur JSON (`LOG_LEVEL`), header `x-request-id`, security headers.

### Role dan admin panel

Tiga role, disimpan di `profiles.role` dan ditegakkan di server (bukan hanya
disembunyikan di UI):

| Role    | Baca data | Tulis audit/feedback, tanya agent | Kelola anggota |
| ------- | --------- | --------------------------------- | -------------- |
| admin   | ya        | ya                                | ya             |
| analyst | ya        | ya                                | tidak          |
| viewer  | ya        | ditolak 403                       | tidak          |

- `/dashboard/admin` hanya dirender untuk admin; non-admin mendapat pesan jelas.
- `PATCH /api/admin/members` memanggil RPC yang memeriksa role pemanggil sendiri,
  menolak perubahan role akun sendiri, dan menulis jejak audit otomatis.
- Semua endpoint tulis memakai `readOnlyDenial()` sehingga pengamat tidak bisa
  menulis walau memanggil API langsung.
- Akun baru otomatis masuk sebagai `analyst`; admin pertama diatur lewat SQL
  Editor (`update public.profiles set role = 'admin' where email = '...'`).

Panel `/dashboard/admin` juga memuat data dan analitik dari `admin_insight()`:
jumlah baris tiap tabel, peran anggota, aktivitas audit per jam dan per pelaku
(24 jam), mutu jawaban AI (naik/turun/koreksi), riwayat analisis, serta
kesegaran snapshot (48 jam). Angka mengikuti retensi, jadi 24 jam untuk
audit/feedback/riwayat dan 48 jam untuk snapshot. Tanpa Supabase, panel turun ke
agregasi file JSONL lokal dan menandainya jelas.

### Database

Sumber kebenaran skema ada di `supabase/migrations/*.sql`.

```bash
npm run db:bundle     # regenerate supabase/schema.sql dari migrasi
```

Lalu tempel isi `supabase/schema.sql` di Supabase SQL Editor → Run. Detail tabel,
policy RLS, fungsi, dan retensi ada di [`supabase/README.md`](./supabase/README.md).

### Job terjadwal

`.github/workflows/cron-snapshot.yml` memanggil `POST /api/cron/snapshot` tiap 30
menit (butuh secret `APP_BASE_URL` dan `CRON_SECRET` di repo GitHub). Job ini
menyimpan snapshot ke tabel `snapshots` dan membersihkan data kedaluwarsa, jadi
data tetap segar walau tidak ada user yang membuka dashboard.

### Test

```bash
npm run typecheck
npm test              # vitest: rate limit, guard, retensi, skema, cron, validasi
```

CI (`.github/workflows/ci.yml`) menjalankan cek drift `schema.sql`, typecheck,
test, dan build pada setiap push/PR.
