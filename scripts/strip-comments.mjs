import fs from "node:fs"
import path from "node:path"
import ts from "typescript"

const ROOT = process.cwd()
const DEFAULT_TARGETS = ["app"]
const IGNORED_DIRS = new Set([
  "node_modules",
  "build",
  ".react-router",
  ".git",
  "public",
])

function collectFiles(entry, out = []) {
  const full = path.resolve(ROOT, entry)
  if (!fs.existsSync(full)) return out
  const stat = fs.statSync(full)
  if (stat.isFile()) {
    out.push(full)
    return out
  }
  for (const item of fs.readdirSync(full, { withFileTypes: true })) {
    if (IGNORED_DIRS.has(item.name)) continue
    const next = path.join(full, item.name)
    if (item.isDirectory()) collectFiles(next, out)
    else if (item.isFile()) out.push(next)
  }
  return out
}

function stripTsComments(code, filePath) {
  const kind = filePath.endsWith(".tsx")
    ? ts.ScriptKind.TSX
    : filePath.endsWith(".jsx")
      ? ts.ScriptKind.JSX
      : filePath.endsWith(".js") || filePath.endsWith(".mjs")
        ? ts.ScriptKind.JS
        : ts.ScriptKind.TS

  const sourceFile = ts.createSourceFile(
    filePath,
    code,
    ts.ScriptTarget.Latest,
    true,
    kind
  )

  const ranges = []
  const seen = new Set()
  const addRange = (pos, end) => {
    const key = `${pos}:${end}`
    if (seen.has(key)) return
    seen.add(key)
    const text = code.slice(pos, end)
    if (text.startsWith("/// <reference") || text.includes("@ts-")) return
    ranges.push({ pos, end })
  }

  const collectRanges = (node) => {
    const leading = ts.getLeadingCommentRanges(code, node.pos)
    if (leading) {
      for (const c of leading) addRange(c.pos, c.end)
    }
    const trailing = ts.getTrailingCommentRanges(code, node.end)
    if (trailing) {
      for (const c of trailing) addRange(c.pos, c.end)
    }
    ts.forEachChild(node, collectRanges)
  }

  collectRanges(sourceFile)
  const eofLeading = ts.getLeadingCommentRanges(code, sourceFile.endOfFileToken.pos)
  if (eofLeading) {
    for (const c of eofLeading) addRange(c.pos, c.end)
  }

  if (ranges.length === 0) return code

  ranges.sort((a, b) => b.pos - a.pos)
  let output = code
  for (const { pos, end } of ranges) {
    let removeStart = pos
    let removeEnd = end
    const lineStart = output.lastIndexOf("\n", pos - 1) + 1
    const lineEndIdx = output.indexOf("\n", end)
    const lineEnd = lineEndIdx === -1 ? output.length : lineEndIdx
    const before = output.slice(lineStart, pos)
    const after = output.slice(end, lineEnd)
    if (before.trim() === "" && after.trim() === "") {
      removeStart = lineStart
      if (lineEndIdx !== -1) removeEnd = lineEndIdx + 1
    }
    output = output.slice(0, removeStart) + output.slice(removeEnd)
  }

  return output.replace(/\n{3,}/g, "\n\n")
}

function stripCssComments(code) {
  let out = ""
  let i = 0
  let inQuote = null

  while (i < code.length) {
    const ch = code[i]
    const next = code[i + 1]

    if (inQuote) {
      out += ch
      if (ch === "\\" && i + 1 < code.length) {
        out += code[i + 1]
        i += 2
        continue
      }
      if (ch === inQuote) inQuote = null
      i += 1
      continue
    }

    if (ch === '"' || ch === "'") {
      inQuote = ch
      out += ch
      i += 1
      continue
    }

    if (ch === "/" && next === "*") {
      const close = code.indexOf("*/", i + 2)
      if (close === -1) break
      i = close + 2
      continue
    }

    out += ch
    i += 1
  }

  return out.replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n")
}

const args = process.argv.slice(2)
const dryRun = args.includes("--dry-run")
const targets = args.filter((a) => !a.startsWith("--"))
const files = (targets.length ? targets : DEFAULT_TARGETS).flatMap((t) =>
  collectFiles(t)
)

let changed = 0
for (const file of files) {
  const ext = path.extname(file)
  if (![".ts", ".tsx", ".js", ".jsx", ".mjs", ".css"].includes(ext)) continue
  const original = fs.readFileSync(file, "utf8")
  const stripped =
    ext === ".css" ? stripCssComments(original) : stripTsComments(original, file)
  if (stripped !== original) {
    changed += 1
    const rel = path.relative(ROOT, file)
    if (dryRun) {
      console.log(`[dry-run] ${rel}`)
    } else {
      fs.writeFileSync(file, stripped, "utf8")
      console.log(`cleaned: ${rel}`)
    }
  }
}

console.log(
  dryRun
    ? `${changed} file(s) would be cleaned.`
    : `${changed} file(s) cleaned.`
)
