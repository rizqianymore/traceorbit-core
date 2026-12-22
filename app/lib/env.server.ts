let loaded = false

export function loadServerEnv() {
  if (loaded) return
  loaded = true
  try {
    process.loadEnvFile()
  } catch {}
}

loadServerEnv()
