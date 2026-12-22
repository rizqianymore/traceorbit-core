import fs from "node:fs/promises"
import path from "node:path"
import ts from "typescript"

const args = process.argv.slice(2)
const shouldWrite = args.includes("--write")
const targetArg = args.find((arg) => !arg.startsWith("--")) ?? "app"
const targetDir = path.resolve(process.cwd(), targetArg)

const EXTENSIONS = new Set([".ts", ".tsx", ".js", ".jsx", ".mts", ".cts"])
const PRESERVE_PATTERN =
  /^(\/\/|\/\*)\s*(@ts-expect-error|@ts-ignore|@ts-nocheck|eslint-disable|prettier-ignore|!)/i

async function walk(target) {
  const stat = await fs.stat(target)
  if (stat.isFile()) return EXTENSIONS.has(path.extname(target)) ? [target] : []
  const entries = await fs.readdir(target, { withFileTypes: true })
  const files = []
  for (const entry of entries) {
    const full = path.join(target, entry.name)
    if (entry.isDirectory()) {
      if (
        entry.name === "node_modules" ||
        entry.name === ".git" ||
        entry.name === "build"
      )
        continue
      files.push(...(await walk(full)))
    } else if (EXTENSIONS.has(path.extname(entry.name))) {
      files.push(full)
    }
  }
  return files
}

function findComments(filePath, sourceText) {
  const kind =
    filePath.endsWith(".tsx") || filePath.endsWith(".jsx")
      ? ts.ScriptKind.TSX
      : ts.ScriptKind.TS
  const scanner = ts.createScanner(
    ts.ScriptTarget.Latest,
    false,
    ts.LanguageVariant.Standard,
    sourceText
  )
  const ranges = []
  let token = scanner.scan()
  while (token !== ts.SyntaxKind.EndOfFileToken) {
    if (
      token === ts.SyntaxKind.SingleLineCommentTrivia ||
      token === ts.SyntaxKind.MultiLineCommentTrivia
    ) {
      const start = scanner.getTokenPos()
      const end = scanner.getTextPos()
      const text = sourceText.slice(start, end)
      if (!PRESERVE_PATTERN.test(text)) {
        ranges.push({ start, end })
      }
    }
    token = scanner.scan()
  }
  return ranges
}

function stripRanges(text, ranges) {
  let out = ""
  let cursor = 0
  for (const { start, end } of ranges) {
    out += text.slice(cursor, start)
    cursor = end
  }
  out += text.slice(cursor)
  return out.replace(/\n{3,}/g, "\n\n")
}

async function main() {
  const files = await walk(targetDir)
  let totalComments = 0
  let changedFiles = 0

  for (const file of files) {
    const original = await fs.readFile(file, "utf8")
    const ranges = findComments(file, original)
    if (ranges.length === 0) continue

    totalComments += ranges.length
    changedFiles++
    const rel = path.relative(process.cwd(), file)
    console.log(
      `${shouldWrite ? "Cleaned" : "Would clean"} ${ranges.length} comment(s) in ${rel}`
    )

    if (shouldWrite) {
      const cleaned = stripRanges(original, ranges)
      await fs.writeFile(file, cleaned, "utf8")
    }
  }

  console.log(
    `\nDone (${shouldWrite ? "write" : "dry-run"}): ${totalComments} comment(s) across ${changedFiles} file(s).`
  )
  if (!shouldWrite && totalComments > 0) {
    console.log("Run with --write to apply changes.")
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
