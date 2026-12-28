import { useState } from "react"
import { Eye, EyeOff } from "lucide-react"

import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "~/components/ui/input-group"

export function PasswordField({
  autoComplete,
  label = "Kata sandi",
  name = "password",
  placeholder = "Kata sandi",
}: {
  autoComplete: string
  label?: string
  name?: string
  placeholder?: string
}) {
  const [show, setShow] = useState(false)

  return (
    <label className="flex flex-col gap-1.5 text-sm">
      <span className="font-medium">{label}</span>
      <InputGroup>
        <InputGroupInput
          type={show ? "text" : "password"}
          name={name}
          placeholder={placeholder}
          autoComplete={autoComplete}
          minLength={6}
          required
        />
        <InputGroupAddon align="inline-end">
          <InputGroupButton
            size="icon-xs"
            onClick={() => setShow((value) => !value)}
            aria-label={show ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
            aria-pressed={show}
          >
            {show ? <EyeOff /> : <Eye />}
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
    </label>
  )
}
