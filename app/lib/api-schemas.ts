import { z } from "zod"

export const agentRequestSchema = z.object({
  message: z
    .string()
    .trim()
    .min(1, "Pesan tidak boleh kosong.")
    .max(2000, "Pesan terlalu panjang."),
  context: z
    .object({
      filter: z.string().max(80).optional(),
      snapshotGeneratedAt: z.string().max(64).optional(),
      sourcesOnline: z.number().optional(),
      sourcesTotal: z.number().optional(),
    })
    .optional(),
})

export const feedbackRequestSchema = z.object({
  verdict: z.enum(["up", "down"], "Verdict harus up atau down."),
  reply: z
    .string()
    .trim()
    .min(1, "Teks jawaban wajib diisi.")
    .max(20_000, "Teks jawaban terlalu panjang."),
  question: z.string().optional().default(""),
  correction: z.string().optional().default(""),
})

export const auditRequestSchema = z.object({
  action: z
    .string()
    .trim()
    .min(1, "Aksi wajib diisi.")
    .max(160, "Aksi maksimal 160 karakter."),
  detail: z.string().optional().default(""),
})

export const memberRoleSchema = z.object({
  userId: z.string().uuid("UserId tidak valid."),
  role: z.enum(["admin", "analyst", "viewer"], "Role tidak valid."),
})

export const memberStatusSchema = z.object({
  userId: z.string().uuid("UserId tidak valid."),
  status: z.enum(["pending", "approved", "rejected"], "Status tidak valid."),
})

export const uuidParamSchema = z.string().uuid("Parameter id tidak valid.")

export function issueMessage(error: z.ZodError) {
  return error.issues[0]?.message ?? "Body permintaan tidak valid."
}
