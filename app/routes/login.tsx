import { useState } from "react"

import { ArrowLeft, Eye, EyeOff } from "lucide-react"

import type { Route } from "./+types/login"

import { Logo } from "~/components/landing/logo"
import { Alert, AlertDescription, AlertTitle } from "~/components/ui/alert"
import { Button } from "~/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "~/components/ui/card"
import { Checkbox } from "~/components/ui/checkbox"
import {
  Field,
  FieldGroup,
  FieldLabel,
} from "~/components/ui/field"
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

export default function Login() {
  const [showPassword, setShowPassword] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)

  return (
    <main
      id="main"
      tabIndex={-1}
      className="flex min-h-svh flex-col items-center justify-center gap-6 p-6 outline-none md:p-10"
    >
      <div className="flex w-full max-w-sm flex-col gap-6">
        <a href="/" aria-label="TraceOrbit — beranda" className="self-center">
          <Logo className="text-2xl" />
        </a>

        <Card>
          <CardHeader className="text-center">
            <CardTitle className="text-xl">Masuk</CardTitle>
            <CardDescription>
              Gunakan akun tim Anda untuk membuka ruang kerja.
            </CardDescription>
          </CardHeader>

          <CardContent>
            <form
              id="login-form"
              onSubmit={(event) => {
                event.preventDefault()
                setNotice(
                  "Halaman ini masih demo. Autentikasi belum terhubung ke server."
                )
              }}
            >
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor="email">Email</FieldLabel>
                  <Input
                    id="email"
                    type="email"
                    name="email"
                    placeholder="nama@organisasi.id"
                    autoComplete="email"
                    required
                  />
                </Field>

                <Field>
                  <div className="flex items-center justify-between gap-2">
                    <FieldLabel htmlFor="password">Kata sandi</FieldLabel>
                    <button
                      type="button"
                      onClick={() =>
                        setNotice(
                          "Pemulihan kata sandi belum tersedia di demo ini. Hubungi tim TraceOrbit."
                        )
                      }
                      className="text-sm text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
                    >
                      Lupa kata sandi?
                    </button>
                  </div>
                  <InputGroup>
                    <InputGroupInput
                      id="password"
                      type={showPassword ? "text" : "password"}
                      name="password"
                      placeholder="Kata sandi"
                      autoComplete="current-password"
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
                </Field>

                <Field orientation="horizontal">
                  <Checkbox id="ingat" name="ingat" />
                  <FieldLabel htmlFor="ingat" className="font-normal">
                    Ingat saya
                  </FieldLabel>
                </Field>

                {notice ? (
                  <Alert>
                    <AlertTitle>Mode demo</AlertTitle>
                    <AlertDescription>{notice}</AlertDescription>
                  </Alert>
                ) : null}
              </FieldGroup>
            </form>
          </CardContent>

          <CardFooter className="flex-col gap-2">
            <Button type="submit" form="login-form" className="w-full">
              Masuk
            </Button>
            <Button
              variant="outline"
              className="w-full"
              render={<a href="/dashboard" />}
            >
              Buka dashboard demo
            </Button>
            <p className="text-center text-sm text-muted-foreground">
              Demo — autentikasi belum terhubung ke server.
            </p>
          </CardFooter>
        </Card>

        <p className="text-center text-sm text-muted-foreground">
          Belum punya akses?{" "}
          <a
            href="/#kontak"
            className="font-medium text-foreground underline-offset-4 hover:underline"
          >
            Hubungi kami
          </a>
        </p>

        <a
          href="/"
          className="mx-auto inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft data-icon="inline-start" />
          Kembali ke beranda
        </a>
      </div>
    </main>
  )
}
