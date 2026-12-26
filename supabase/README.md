# Supabase untuk TraceOrbit

Dashboard memakai Supabase untuk Auth dan penyimpanan audit, umpan balik, serta
riwayat analisis. Semua akses database lewat server React Router (`*.server.ts`),
tidak ada klien Supabase di browser dan tidak ada token di localStorage.

## 1. Jalankan skema

Buka **Supabase Dashboard → SQL Editor**, tempel isi [`schema.sql`](./schema.sql),
lalu Run. Skrip ini membuat:

| Tabel              | Isi                                                 |
| ------------------ | --------------------------------------------------- |
| `profiles`         | Profil per user (dibuat otomatis oleh trigger)      |
| `audit_logs`       | Jawaban agent, keputusan analis, tinjauan snapshot  |
| `agent_feedback`   | Penilaian jempol dan koreksi untuk jawaban Trace AI |
| `analysis_history` | Riwayat prompt, jawaban, overlay, peta koneksi      |

Skrip juga mengaktifkan RLS, mengatur policy per tabel, dan memberi grant
Data API ke role `authenticated`. Aman dijalankan ulang.

Catatan akses:

- `audit_logs` dan `agent_feedback` hanya bisa dibaca pemilik baris atau user
  dengan `profiles.role = 'admin'`.
- Penulisan `audit_logs` dan `agent_feedback` tidak lewat INSERT langsung;
  aplikasi memanggil fungsi `append_audit_log` / `append_agent_feedback`
  (`SECURITY DEFINER`) yang mengisi `user_id` dan `actor` dari sesi serta
  `auth.users`, sehingga `actor`/`kind` tidak bisa dipalsukan dari klien.
- `profiles` hanya mengizinkan update kolom `full_name`.

## 2. Isi env

Di `.env` server (jangan di-commit):

```env
SUPABASE_URL=https://<project-ref>.supabase.co
SUPABASE_ANON_KEY=<publishable-key>
```

Nama `VITE_SUPABASE_URL` dan `VITE_SUPABASE_PUBLISHABLE_KEY` tetap dibaca
sebagai fallback, jadi konfigurasi lama tidak perlu diubah.

`SUPABASE_SERVICE_ROLE_KEY` tidak dipakai. Semua query berjalan dengan sesi
user sehingga RLS berlaku.

## 3. Perilaku setelah aktif

- `/dashboard/*` wajib login, tanpa sesi dialihkan ke `/login`.
- `/login` mendukung masuk, daftar, dan lupa kata sandi. Tautan konfirmasi dan
  reset diarahkan ke `/auth/callback`, lalu `/reset-password` untuk reset.
- `/api/agent`, `/api/audit`, `/api/feedback`, `/api/history`, `/api/ontology`,
  `/api/live`, `/api/ekonomi`, `/api/berita-ekonomi` menolak permintaan tanpa
  sesi dengan 401; UI otomatis mengalihkan ke halaman masuk.
- `/api/agent` dibatasi 12 pertanyaan per menit per user (fallback IP).
  Endpoint baca dibatasi 60-120 permintaan per menit, endpoint tulis 30 per
  menit, dan login/reset 10-15 per menit.
- Aktor dan `kind` pada catatan audit diisi server/fungsi database (`human`
  dari email sesi, `agent` selalu `Trace AI`, `system` selalu `Sistem`), bukan
  dari body request.
- `/api/history` mendukung `?limit=&offset=` dan `DELETE ?id=` untuk riwayat
  milik user sendiri.
- `/api/health` mengecek keterjangkauan Supabase Auth dan konfigurasi AI.
- `/api/ontology` hanya membaca audit milik penyimpanan yang sesuai sesi.

## 4. Tanpa Supabase

Di development (`NODE_ENV` bukan `production`), jika env Supabase kosong,
dashboard tetap terbuka dan audit/feedback ditulis ke `data/audit-log.jsonl`
serta `data/feedback-log.jsonl`. File lokal dipadatkan otomatis saat melewati
512 KB (menyimpan 500 entri terakhir). Halaman Pengaturan menampilkan
penyimpanan mana yang sedang aktif.

Di production, server bersikap fail-closed: `/dashboard/*` dialihkan ke
`/login?error=supabase_not_configured`, dan endpoint API mengembalikan 503 sampai
`SUPABASE_URL` dan `SUPABASE_ANON_KEY` diisi.

## 5. Menjalankan skema ulang

Skema aman dijalankan ulang. Versi terbaru mencabut grant update penuh pada
`profiles` dan hanya mengizinkan update kolom `full_name`, sehingga user tidak
bisa mengubah `role` sendiri.

## 6. Retensi data 24 jam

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
