let loaded = false

/**
 * Muat variabel dari .env untuk proses server (production `npm start`
 * tidak memuat .env otomatis). Di dev, Vite sudah memuatnya; pemanggilan
 * kedua tidak mengubah nilai yang ada.
 */
export function loadServerEnv() {
  if (loaded) return
  loaded = true
  try {
    process.loadEnvFile()
  } catch {
    // .env opsional; variabel bisa diberikan lewat environment host
  }
}

loadServerEnv()
