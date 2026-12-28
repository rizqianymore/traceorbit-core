# Supabase untuk TraceOrbit

Dashboard memakai Supabase untuk Auth dan penyimpanan audit, umpan balik, serta
riwayat analisis. Semua akses database lewat server React Router (`*.server.ts`),
tidak ada klien Supabase di browser dan tidak ada token di localStorage.

## 1. Jalankan skema

Skema bersumber dari migrasi bernomor di [`migrations/`](./migrations). `schema.sql`
adalah hasil gabungan untuk kenyamanan SQL Editor:

```bash
npm run db:bundle   # tulis ulang schema.sql dari migrations/*.sql
```

Buka **Supabase Dashboard → SQL Editor**, tempel isi [`schema.sql`](./schema.sql),
lalu Run. Skrip ini membuat:

| Tabel                | Isi                                                 |
| -------------------- | --------------------------------------------------- |
| `profiles`           | Profil per user (dibuat otomatis oleh trigger)      |
| `audit_logs`         | Jawaban agent, keputusan analis, tinjauan snapshot  |
| `agent_feedback`     | Penilaian jempol dan koreksi untuk jawaban Trace AI |
| `analysis_history`   | Riwayat prompt, jawaban, overlay, peta koneksi      |
| `snapshots`          | Arsip snapshot live/ekonomi dari job cron           |
| `rate_limit_buckets` | Bucket rate limit terdistribusi (tanpa policy RLS)  |

Fungsi penting:

- `append_audit_log` / `append_agent_feedback` — INSERT terkunci ke sesi user.
- `hit_rate_limit(key, limit, window_seconds)` — rate limit atomik antar replika.
- `admin_list_members()` / `admin_set_member_role(id, role)` — panel anggota;
  keduanya memeriksa `profiles.role` pemanggil sendiri dan menolak perubahan
  role akun sendiri.
- `admin_insight()` — satu panggilan JSON untuk analitik panel admin: hitungan
  baris, peran, audit per jam/pelaku, mutu feedback, riwayat, kesegaran snapshot,
  serta aktivitas 24 jam per anggota. Hanya admin.
- `cleanup_expired_data()` — retensi 24 jam (data user) + 48 jam (snapshot).

Skrip juga mengaktifkan RLS, mengatur policy per tabel, dan memberi grant
Data API ke role `authenticated`. Aman dijalankan ulang. Jangan edit
`schema.sql` manual: CI memeriksa drift terhadap `migrations/`.

Catatan akses:

- `audit_logs` dan `agent_feedback` hanya bisa dibaca pemilik baris atau user
  dengan `profiles.role = 'admin'`.
- Penulisan `audit_logs` dan `agent_feedback` tidak lewat INSERT langsung;
  aplikasi memanggil fungsi `append_audit_log` / `append_agent_feedback`
  (`SECURITY DEFINER`) yang mengisi `user_id` dan `actor` dari sesi serta
  `auth.users`, sehingga `actor`/`kind` tidak bisa dipalsukan dari klien.
- `profiles` hanya mengizinkan update kolom `full_name`; kolom `role` hanya
  berubah lewat `admin_set_member_role` (admin saja). Default akun baru adalah
  `analyst`. Admin pertama diangkat manual di SQL Editor:
  `update public.profiles set role = 'admin' where email = 'admin@domain';`
- `snapshots` boleh dibaca user login; hanya job cron (service role) yang menulis.
- `rate_limit_buckets` tidak punya policy maupun grant; hanya bisa disentuh
  lewat fungsi `hit_rate_limit`.

## 2. Isi env

Di `.env` server (jangan di-commit):

```env
SUPABASE_URL=https://<project-ref>.supabase.co
SUPABASE_ANON_KEY=<publishable-key>
```

Nama `VITE_SUPABASE_URL` dan `VITE_SUPABASE_PUBLISHABLE_KEY` tetap dibaca
sebagai fallback, jadi konfigurasi lama tidak perlu diubah.

Query user berjalan dengan sesi user sehingga RLS berlaku. `service role`
hanya dipakai job server (cron/seed), tidak pernah di jalur request user:

```env
SUPABASE_SECRET_KEY=<service-role-key>   # atau SUPABASE_SERVICE_ROLE_KEY
CRON_SECRET=<minimal-16-karakter>
```

## 3. Perilaku setelah aktif

- `/dashboard/*` wajib login, tanpa sesi dialihkan ke `/login`.
- `/login` mendukung masuk, daftar, dan lupa kata sandi. Tautan konfirmasi dan
  reset diarahkan ke `/auth/callback`, lalu `/reset-password` untuk reset.
- `/api/agent`, `/api/audit`, `/api/feedback`, `/api/history`, `/api/ontology`,
  `/api/live`, `/api/ekonomi`, `/api/berita-ekonomi` menolak permintaan tanpa
  sesi dengan 401; UI otomatis mengalihkan ke halaman masuk.
- `/api/agent` dibatasi 12 pertanyaan per menit per user (fallback IP) dan
  `AGENT_DAILY_LIMIT` (default 200) per hari. Endpoint baca dibatasi 60-120
  permintaan per menit, endpoint tulis 30 per menit, ekspor audit 30 per menit,
  dan koneksi SSE maksimal 4 terbuka per user (400 per instance).
- Login dibatasi 8 percobaan per 5 menit per akun (bucket ber-hash, bukan email
  mentah). Batas per IP (15/menit) hanya aktif bila alamat klien diketahui
  (`TRUST_PROXY=1`), supaya bucket IP "unknown" tidak mengunci semua akun.
  Reset kata sandi dibatasi 10 per menit per sesi user.
- Function `hit_rate_limit` menolak bucket `:user:` milik user lain, scope di
  luar daftar yang dikenal, dan parameter ekstrem, sehingga user login tidak
  bisa mengunci kuota user lain lewat RPC langsung.
- Aktor dan `kind` pada catatan audit diisi server/fungsi database (`human`
  dari email sesi, `agent` selalu `Trace AI`, `system` selalu `Sistem`), bukan
  dari body request.
- `/api/history` mendukung `?limit=&offset=` dan `DELETE ?id=` untuk riwayat
  milik user sendiri.
- `/api/health` mengecek keterjangkauan Supabase Auth, kelengkapan tabel, konfigurasi AI,
  dan kesiapan cron.
- `/api/ontology` hanya membaca audit milik penyimpanan yang sesuai sesi.
- `/api/live/stream` mengirim snapshot lewat SSE; dashboard berhenti polling
  selama koneksi SSE aktif dan kembali ke revalidasi bila koneksi putus.

## 4. Job terjadwal

`POST /api/cron/snapshot` (header `Authorization: Bearer $CRON_SECRET`) mengambil
snapshot `live` dan `economy`, menyimpannya ke tabel `snapshots`, lalu memanggil
`cleanup_expired_data()`. Endpoint mengembalikan 503 jika `CRON_SECRET` kosong,
`SUPABASE_SECRET_KEY` tidak diisi, atau tabel `snapshots` belum dibuat.

Jadwal bawaan ada di `.github/workflows/cron-snapshot.yml` (tiap 30 menit, butuh
secret repo `APP_BASE_URL` dan `CRON_SECRET`). Bisa juga dipanggil dari cron
sistem mana pun:

```bash
curl -fsS -X POST -H "Authorization: Bearer $CRON_SECRET" \
  https://traceorbit.id/api/cron/snapshot
```

## 5. Tanpa Supabase

Di development (`NODE_ENV` bukan `production`), jika env Supabase kosong,
dashboard tetap terbuka dan audit/feedback ditulis ke `data/audit-log.jsonl`
serta `data/feedback-log.jsonl`. File lokal dipadatkan otomatis saat melewati
512 KB (menyimpan 500 entri terakhir). Halaman Pengaturan menampilkan
penyimpanan mana yang sedang aktif.

Di production, server bersikap fail-closed: `/dashboard/*` dialihkan ke
`/login?error=supabase_not_configured`, dan endpoint API mengembalikan 503 sampai
`SUPABASE_URL` dan `SUPABASE_ANON_KEY` diisi.

## 6. Menjalankan skema ulang

Skema aman dijalankan ulang. Versi terbaru mencabut grant update penuh pada
`profiles` dan hanya mengizinkan update kolom `full_name`, sehingga user tidak
bisa mengubah `role` sendiri.

## 7. Retensi data 24 jam

Data `audit_logs`, `agent_feedback`, dan `analysis_history` yang lebih dari 24
jam dihapus otomatis oleh fungsi `cleanup_expired_data()`. Rentang 24 jam
di-hardcode di database dan tidak bisa diperpendek oleh pemanggil. Aplikasi
memanggil fungsi ini paling banyak sekali per jam saat ada aktivitas baca/tulis,
tanpa memblokir respons. Data baru tetap langsung masuk setelah pembersihan.

Fallback JSONL lokal juga memfilter entri >24 jam saat dibaca dan memadatkan
file secara berkala.

Opsional: jika ingin pembersihan berjalan walau aplikasi tidak dibuka, aktifkan
`pg_cron` di Supabase lalu jadwalkan:

```sql
select cron.schedule(
  'traceorbit-cleanup-24h',
  '0 * * * *',
  $$select public.cleanup_expired_data()$$
);
```
