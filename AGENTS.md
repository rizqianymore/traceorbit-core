# AGENTS.md — Panduan AI Coding Agent untuk TraceOrbit

## Konteks Proyek

- **Stack:** React Router v8, TypeScript, Tailwind CSS v4, `shadcn/ui`, AI Elements, MapLibre GL, Recharts.
- **Konfigurasi AI:** `opencode.json` & `.env` (`AI_API_URL`, `AI_API_KEY`, `AI_MODEL`).

## Aturan Wajib

1. **Jangan gunakan data dummy** jika endpoint/store real-time sudah tersedia (`/api/economy`, `/api/agent`).
2. **Jangan gunakan `uppercase`** pada label atau heading kecil di dashboard.
3. **Hindari border ganda** pada kartu, sidebar, dan tooltip peta (`.maplibregl-popup-content` sudah di-reset di `app/app.css`).
4. **Gunakan komponen yang sudah terpasang:**
   - UI dasar: `~/components/ui/*` (`button`, `card`, `chart`, `scroll-area`, `sidebar`, dll.)
   - Chat AI: `~/components/ai-elements/message`
5. **Selalu verifikasi** perubahan dengan `npm run build` sebelum melaporkan selesai.
6. **Skema database:** ubah `supabase/migrations/*.sql`, lalu jalankan `npm run db:bundle`.

   Jangan edit `supabase/schema.sql` manual; CI menolak jika tidak sinkron dengan migrasi.

7. **Test & CI:** `npm test` (vitest) wajib lulus. Workflow `.github/workflows/ci.yml`
   menjalankan cek drift skema, typecheck, test, dan build.
8. **Endpoint baru** daftarkan di `app/routes.ts`, pakai `checkRateLimitAsync(resolved, ...)`
   untuk rate limit terdistribusi, `resolveUser`/`requireApiUser` untuk sesi, dan
   validasi body dengan Zod di `app/lib/api-schemas.ts`. Job server pakai
   `CRON_SECRET` + `createSupabaseAdmin`, bukan sesi user.
