import fs from "node:fs"
import { randomBytes } from "node:crypto"
import { createClient } from "@supabase/supabase-js"

function loadEnv() {
  if (!fs.existsSync(".env")) return
  for (const raw of fs.readFileSync(".env", "utf8").split("\n")) {
    const line = raw.trim()
    if (!line || line.startsWith("#")) continue
    const idx = line.indexOf("=")
    if (idx < 0) continue
    const key = line.slice(0, idx).trim()
    const value = line
      .slice(idx + 1)
      .trim()
      .replace(/^["']|["']$/g, "")
    if (!process.env[key]) process.env[key] = value
  }
}

loadEnv()

const url = process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL
const secretKey =
  process.env.SUPABASE_SECRET_KEY ??
  process.env.SUPABASE_SERVICE_ROLE_KEY ??
  process.env.SUPABASE_SERVICE_KEY

if (!url || !secretKey) {
  console.error("Missing SUPABASE_URL or SUPABASE_SECRET_KEY in .env")
  process.exit(1)
}

const supabase = createClient(url, secretKey, {
  auth: { autoRefreshToken: false, persistSession: false },
})

const seedEmail = process.env.SEED_USER_EMAIL ?? "admin@traceorbit.id"
const generatedPassword = `${randomBytes(12).toString("base64url")}Aa1!`
const seedPassword = process.env.SEED_USER_PASSWORD ?? generatedPassword
const seedName = process.env.SEED_USER_NAME ?? "Admin TraceOrbit"
const seedRole = process.env.SEED_USER_ROLE ?? "admin"

if (seedPassword.length < 8) {
  console.error("SEED_USER_PASSWORD minimal 8 karakter")
  process.exit(1)
}

if (!["admin", "analyst", "viewer"].includes(seedRole)) {
  console.error("SEED_USER_ROLE harus admin, analyst, atau viewer")
  process.exit(1)
}

async function main() {
  let userId = null

  const { data: created, error: createError } =
    await supabase.auth.admin.createUser({
      email: seedEmail,
      password: seedPassword,
      email_confirm: true,
      user_metadata: { full_name: seedName },
    })

  if (createError) {
    const { data: list } = await supabase.auth.admin.listUsers()
    const existing = list?.users?.find((u) => u.email === seedEmail)
    if (!existing) {
      throw new Error(
        `Gagal membuat/menemukan user seed: ${createError.message}`
      )
    }
    userId = existing.id
    console.log(`User sudah ada: ${seedEmail} (${userId})`)

    // Selalu sinkronkan password dengan nilai seed agar kredensial yang
    // dicetak (dan ditulis di README) benar-benar bisa dipakai login.
    const { error: updateError } = await supabase.auth.admin.updateUserById(
      userId,
      { password: seedPassword, user_metadata: { full_name: seedName } }
    )
    if (updateError) {
      throw new Error(`Gagal memperbarui password seed: ${updateError.message}`)
    }
  } else {
    userId = created.user.id
    console.log(`User dibuat: ${seedEmail} (${userId})`)
  }

  const { error: profileError } = await supabase.from("profiles").upsert({
    id: userId,
    email: seedEmail,
    full_name: seedName,
    role: seedRole,
    status: "approved",
  })
  if (profileError) {
    throw new Error(`Gagal menyiapkan profil seed: ${profileError.message}`)
  }

  const { error: auditError } = await supabase.from("audit_logs").insert([
    {
      user_id: userId,
      actor: "System",
      kind: "system",
      action: "Inisialisasi database",
      detail: "Schema dan akun seed TraceOrbit siap digunakan.",
    },
    {
      user_id: userId,
      actor: seedName,
      kind: "human",
      action: "Meninjau snapshot live",
      detail: "Verifikasi awal koneksi Supabase Auth dan PostgreSQL.",
    },
  ])
  if (auditError) {
    console.warn("Peringatan seed audit_logs:", auditError.message)
  } else {
    console.log("Seed audit_logs berhasil.")
  }

  console.log("\nSelesai! Login di /login dengan:")
  console.log(`Email   : ${seedEmail}`)
  if (process.env.SEED_USER_PASSWORD) {
    console.log("Password: (dari SEED_USER_PASSWORD)")
  } else {
    console.log(
      `Password: ${seedPassword} (simpan sekarang, tidak ditampilkan lagi)`
    )
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
