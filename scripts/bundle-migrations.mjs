#!/usr/bin/env node
// Menggabungkan supabase/migrations/*.sql menjadi supabase/schema.sql.
//
// schema.sql adalah hasil generate untuk kenyamanan SQL Editor Supabase.
// Sumber kebenaran tetap file migrasi bernomor; jangan edit schema.sql manual.
//
// Pakai: npm run db:bundle

import fs from "node:fs"
import path from "node:path"
import { pathToFileURL } from "node:url"

export const SCHEMA_HEADER = [
  "-- schema.sql — GENERATED FILE, jangan diedit manual.",
  "-- Sumber: supabase/migrations/*.sql",
  "-- Regenerate dengan: npm run db:bundle",
  "--",
  "-- Cara pakai: tempel seluruh isi file ini di Supabase SQL Editor lalu Run.",
  "-- Skrip idempoten dan aman dijalankan ulang.",
].join("\n")

export function bundleSchema(root = process.cwd()) {
  const migrationsDir = path.join(root, "supabase", "migrations")
  const outputPath = path.join(root, "supabase", "schema.sql")

  const files = fs
    .readdirSync(migrationsDir)
    .filter((name) => name.endsWith(".sql"))
    .sort((a, b) => a.localeCompare(b))

  if (files.length === 0) {
    throw new Error("Tidak ada file migrasi di supabase/migrations.")
  }

  const body = files
    .map((name) => {
      const sql = fs.readFileSync(path.join(migrationsDir, name), "utf8").trim()
      const bar = "=".repeat(60)
      return `-- ${bar}\n-- migrasi ${name}\n-- ${bar}\n\n${sql}\n`
    })
    .join("\n")

  const text = `${SCHEMA_HEADER}\n\n${body}`
  return { files, outputPath, text }
}

export function writeSchema(root = process.cwd()) {
  const result = bundleSchema(root)
  fs.writeFileSync(result.outputPath, result.text, "utf8")
  return result
}

const invokedDirectly =
  process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url

if (invokedDirectly) {
  const result = writeSchema()
  console.log(
    `schema.sql ditulis dari ${result.files.length} migrasi: ${result.files.join(", ")}`
  )
}
