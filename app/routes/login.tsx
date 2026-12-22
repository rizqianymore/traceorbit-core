import { useState } from "react"

import { Eye, EyeOff } from "lucide-react"

import type { Route } from "./+types/login"

import { Button } from "~/components/ui/button"
import { Input } from "~/components/ui/input"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "~/components/ui/input-group"

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Masuk — TraceOrbit" },
    {
      name: "description",
      content: "Masuk ke ruang kerja TraceOrbit.",
    },
    { name: "robots", content: "noindex" },
  ]
}

type Mode = "masuk" | "daftar"

export default function Login() {
  const [mode, setMode] = useState<Mode>("masuk")
  const [showPassword, setShowPassword] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)

  const isRegister = mode === "daftar"

  return (
    <main
      id="main"
      tabIndex={-1}
      className="flex min-h-svh items-center justify-center bg-background p-6 outline-none"
    >
      <div className="flex w-full max-w-sm flex-col gap-8">
        <a
          href="/"
          aria-label="TraceOrbit — beranda"
          className="text-xl font-medium tracking-tight text-foreground"
        >
          TraceOrbit
        </a>

        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-1.5">
            <h1 className="text-2xl font-medium tracking-tight">
              {isRegister ? "Buat akun" : "Masuk"}
            </h1>
            <p className="text-sm text-muted-foreground">
              {isRegister
                ? "Daftar untuk membuka ruang kerja TraceOrbit."
                : "Gunakan akun tim Anda untuk membuka ruang kerja."}
            </p>
          </div>

          <form
            onSubmit={(event) => {
              event.preventDefault()
              setNotice(
                isRegister
                  ? "Pendaftaran belum tersedia. Hubungi tim TraceOrbit untuk akses."
                  : "Autentikasi belum terhubung ke server."
              )
            }}
            className="flex flex-col gap-4"
          >
            {isRegister ? (
              <label className="flex flex-col gap-1.5 text-sm">
                <span className="font-medium">Nama</span>
                <Input
                  type="text"
                  name="name"
                  placeholder="Nama lengkap"
                  autoComplete="name"
                  required
                />
              </label>
            ) : null}

            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium">Email</span>
              <Input
                type="email"
                name="email"
                placeholder="nama@organisasi.id"
                autoComplete="email"
                required
              />
            </label>

            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium">Kata sandi</span>
              <InputGroup>
                <InputGroupInput
                  type={showPassword ? "text" : "password"}
                  name="password"
                  placeholder="Kata sandi"
                  autoComplete={
                    isRegister ? "new-password" : "current-password"
                  }
                  required
                />
                <InputGroupAddon align="inline-end">
                  <InputGroupButton
                    size="icon-xs"
                    onClick={() => setShowPassword((value) => !value)}
                    aria-label={
                      showPassword
                        ? "Sembunyikan kata sandi"
                        : "Tampilkan kata sandi"
                    }
                    aria-pressed={showPassword}
                  >
                    {showPassword ? <EyeOff /> : <Eye />}
                  </InputGroupButton>
                </InputGroupAddon>
              </InputGroup>
            </label>

            {notice ? (
              <p className="text-sm text-muted-foreground">{notice}</p>
            ) : null}

            <Button type="submit" className="mt-1 w-full">
              {isRegister ? "Daftar" : "Masuk"}
            </Button>
          </form>

          <div className="flex flex-col gap-2 text-sm text-muted-foreground">
            {isRegister ? (
              <p>
                Sudah punya akun?{" "}
                <button
                  type="button"
                  onClick={() => {
                    setMode("masuk")
                    setNotice(null)
                  }}
                  className="font-medium text-foreground underline-offset-4 hover:underline"
                >
                  Masuk
                </button>
              </p>
            ) : (
              <p>
                Belum punya akun?{" "}
                <button
                  type="button"
                  onClick={() => {
                    setMode("daftar")
                    setNotice(null)
                  }}
                  className="font-medium text-foreground underline-offset-4 hover:underline"
                >
                  Daftar
                </button>
              </p>
            )}
            <a
              href="/dashboard"
              className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
            >
              Buka dashboard demo
            </a>
          </div>
        </div>
      </div>
    </main>
  )
}
