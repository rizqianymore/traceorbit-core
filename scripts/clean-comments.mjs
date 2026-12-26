import fs from "node:fs/promises"
import path from "node:path"
import ts from "typescript"

const args = process.argv.slice(2)
const shouldWrite = args.includes("--write")
const targets = args.filter((arg) => !arg.startsWith("--"))
if (targets.length === 0) targets.push("app")

const SCRIPT_EXTENSIONS = new Set([
  ".ts",
  ".tsx",
  ".js",
  ".jsx",
  ".mts",
  ".cts",
])

const PRESERVE_PATTERN =
  /^(\/\/|\/\*|<!--)\s*(@ts-expect-error|@ts-ignore|@ts-nocheck|@ts-check|eslint-disable|prettier-ignore|!)/i

async function walk(target) {
  const stat = await fs.stat(target)
  if (stat.isFile()) return [target]
  const entries = await fs.readdir(target, { withFileTypes: true })
  const files = []
  for (const entry of entries) {
    if (
      entry.name === "node_modules" ||
      entry.name === ".git" ||
      entry.name === "build" ||
      entry.name === ".react-router" ||
      entry.name === ".agents"
    ) {
      continue
    }
    const full = path.join(target, entry.name)
    if (entry.isDirectory()) files.push(...(await walk(full)))
    else files.push(full)
  }
  return files
}

function scriptKind(filePath) {
  if (filePath.endsWith(".tsx")) return ts.ScriptKind.TSX
  if (filePath.endsWith(".jsx")) return ts.ScriptKind.JSX
  if (filePath.endsWith(".js") || filePath.endsWith(".mjs")) {
    return ts.ScriptKind.JS
  }
  return ts.ScriptKind.TS
}

/** Kumpulkan rentang komentar lewat AST, bukan scanner. */
function findScriptComments(filePath, sourceText) {
  const sourceFile = ts.createSourceFile(
    filePath,
    sourceText,
    ts.ScriptTarget.Latest,
    true,
    scriptKind(filePath)
  )

  const ranges = new Map()

  const add = (range) => {
    if (!range) return
    const text = sourceText.slice(range.pos, range.end)
    if (PRESERVE_PATTERN.test(text)) return
    ranges.set(`${range.pos}:${range.end}`, {
      start: range.pos,
      end: range.end,
    })
  }

  /**
   * Telusuri semua node termasuk token (`getChildren`), supaya komentar di
   * dalam blok kosong seperti `catch { /* ... *\/ }` juga ikut terambil.
   */
  const visit = (node) => {
    for (const range of ts.getLeadingCommentRanges(
      sourceText,
      node.getFullStart()
    ) ?? []) {
      add(range)
    }
    for (const range of ts.getTrailingCommentRanges(
      sourceText,
      node.getEnd()
    ) ?? []) {
      add(range)
    }

    const children = node.getChildren(sourceFile)
    if (children.length === 0) return
    for (const child of children) visit(child)
  }

  visit(sourceFile)

  return [...ranges.values()].sort((a, b) => a.start - b.start)
}

const CSS_EXTENSIONS = new Set([".css"])

/** CSS: hanya `/* ... *\/`, dengan lompatan string agar tidak salah potong. */
function findCssComments(sourceText) {
  const ranges = []
  let index = 0
  while (index < sourceText.length) {
    const char = sourceText[index]
    const next = sourceText[index + 1]

    if (char === '"' || char === "'") {
      index++
      while (index < sourceText.length && sourceText[index] !== char) {
        if (sourceText[index] === "\\") index++
        index++
      }
      index++
      continue
    }

    if (char === "/" && next === "*") {
      const end = sourceText.indexOf("*/", index + 2)
      const stop = end === -1 ? sourceText.length : end + 2
      const text = sourceText.slice(index, stop)
      if (!PRESERVE_PATTERN.test(text)) ranges.push({ start: index, end: stop })
      index = stop
      continue
    }

    index++
  }
  return ranges
}

const SQL_EXTENSIONS = new Set([".sql"])

/** SQL: `--` sampai akhir baris, dan `/* ... *\/`. */
function findSqlComments(sourceText) {
  const ranges = []
  let index = 0
  while (index < sourceText.length) {
    const char = sourceText[index]
    const next = sourceText[index + 1]

    if (char === "'" || char === '"' || char === "$") {
      if (char === "$") {
        const tag = /^\$[A-Za-z_]*\$/.exec(sourceText.slice(index))
        if (tag) {
          const close = sourceText.indexOf(tag[0], index + tag[0].length)
          index = close === -1 ? sourceText.length : close + tag[0].length
          continue
        }
      }
      index++
      while (index < sourceText.length && sourceText[index] !== char) {
        index++
      }
      index++
      continue
    }

    if (char === "-" && next === "-") {
      const end = sourceText.indexOf("\n", index)
      const stop = end === -1 ? sourceText.length : end
      const text = sourceText.slice(index, stop)
      if (!PRESERVE_PATTERN.test(text)) ranges.push({ start: index, end: stop })
      index = stop
      continue
    }

    if (char === "/" && next === "*") {
      const end = sourceText.indexOf("*/", index + 2)
      const stop = end === -1 ? sourceText.length : end + 2
      const text = sourceText.slice(index, stop)
      if (!PRESERVE_PATTERN.test(text)) ranges.push({ start: index, end: stop })
      index = stop
      continue
    }

    index++
  }
  return ranges
}

const HTML_EXTENSIONS = new Set([".html", ".md"])

/** JSX: komentar berbentuk `{/* ... *\/}` termasuk kurung kurawalnya. */
function findJsxComments(sourceText) {
  const ranges = []
  let index = 0
  while (index < sourceText.length) {
    const start = sourceText.indexOf("{/*", index)
    if (start === -1) break
    const end = sourceText.indexOf("*/}", start + 3)
    if (end === -1) break
    const text = sourceText.slice(start, end + 3)
    if (!PRESERVE_PATTERN.test(text)) {
      ranges.push({ start, end: end + 3 })
    }
    index = end + 3
  }
  return ranges
}

/** Markdown/HTML: `<!-- ... -->`. */
function findHtmlComments(sourceText) {
  const ranges = []
  let index = 0
  while (index < sourceText.length) {
    const start = sourceText.indexOf("<!--", index)
    if (start === -1) break
    const end = sourceText.indexOf("-->", start + 4)
    const stop = end === -1 ? sourceText.length : end + 3
    const text = sourceText.slice(start, stop)
    if (!PRESERVE_PATTERN.test(text)) ranges.push({ start, end: stop })
    index = stop
  }
  return ranges
}

function stripRanges(sourceText, ranges) {
  let out = ""
  let cursor = 0

  for (const { start, end } of ranges) {
    const before = out.slice(-1)
    const after = sourceText[end]
    let keepStart = start
    let keepEnd = end

    // Buang sisa indentasi di baris komentar yang berdiri sendiri.
    if (before === "\n" || before === "") {
      let lineStart = keepStart
      while (lineStart > cursor && /[ \t]/.test(sourceText[lineStart - 1])) {
        lineStart--
      }
      keepStart = lineStart
    }

    // Buang satu newline sisa agar tidak menumpuk baris kosong.
    if (after === "\n" && (before === "\n" || before === "\r")) {
      keepEnd = end + 1
    } else if (after === "\r" && sourceText[end + 1] === "\n") {
      keepEnd = end + 2
    }

    out += sourceText.slice(cursor, keepStart)
    cursor = keepEnd
  }

  out += sourceText.slice(cursor)
  return out.replace(/\n{3,}/g, "\n\n")
}

function rangesFor(filePath, sourceText) {
  const ext = path.extname(filePath)
  if (SCRIPT_EXTENSIONS.has(ext)) {
    const ranges = findScriptComments(filePath, sourceText)
    if (ext === ".tsx" || ext === ".jsx") {
      ranges.push(...findJsxComments(sourceText))
    }
    return ranges
      .sort((a, b) => a.start - b.start)
      .filter(
        (range, index, list) =>
          index === 0 || range.start >= list[index - 1].end
      )
  }
  if (CSS_EXTENSIONS.has(ext)) return findCssComments(sourceText)
  if (SQL_EXTENSIONS.has(ext)) return findSqlComments(sourceText)
  if (HTML_EXTENSIONS.has(ext)) return findHtmlComments(sourceText)
  return []
}

async function main() {
  const files = []
  for (const target of targets) {
    files.push(...(await walk(path.resolve(process.cwd(), target))))
  }

  let totalComments = 0
  let changedFiles = 0

  for (const file of files) {
    const ext = path.extname(file)
    if (
      !SCRIPT_EXTENSIONS.has(ext) &&
      !CSS_EXTENSIONS.has(ext) &&
      !SQL_EXTENSIONS.has(ext) &&
      !HTML_EXTENSIONS.has(ext)
    ) {
      continue
    }

    const original = await fs.readFile(file, "utf8")
    const ranges = rangesFor(file, original)
    if (ranges.length === 0) continue

    totalComments += ranges.length
    changedFiles++
    const rel = path.relative(process.cwd(), file)
    console.log(
      `${shouldWrite ? "Cleaned" : "Would clean"} ${ranges.length} comment(s) in ${rel}`
    )

    if (shouldWrite) {
      await fs.writeFile(file, stripRanges(original, ranges), "utf8")
    }
  }

  console.log(
    `\nDone (${shouldWrite ? "write" : "dry-run"}): ${totalComments} comment(s) across ${changedFiles} file(s).`
  )
  if (!shouldWrite && totalComments > 0) {
    console.log("Run with --write to apply changes.")
  }
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
