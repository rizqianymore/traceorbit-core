const FALLBACK_REPLY =
  "Maaf, jawaban AI tidak dapat diproses karena format respons terpotong. Coba ulangi pertanyaan atau persingkat permintaan."

function decodeJsonStringFragment(fragment: string) {
  let recovered = ""
  let index = 0
  while (index < fragment.length) {
    const ch = fragment[index]
    if (ch === '"') break
    if (ch === "\\" && index + 1 < fragment.length) {
      const next = fragment[index + 1]
      const simple: Record<string, string> = {
        n: "\n",
        r: "\r",
        t: "\t",
        b: "\b",
        f: "\f",
        '"': '"',
        "\\": "\\",
        "/": "/",
      }
      if (next === "u" && index + 6 <= fragment.length) {
        const hex = fragment.slice(index + 2, index + 6)
        if (/^[0-9a-fA-F]{4}$/.test(hex)) {
          recovered += String.fromCharCode(Number.parseInt(hex, 16))
          index += 6
          continue
        }
      }
      recovered += simple[next] ?? next
      index += 2
      continue
    }
    recovered += ch
    index += 1
  }
  return recovered
}

function extractReplyFromJson(raw: string) {
  try {
    const parsed = JSON.parse(raw) as { reply?: unknown }
    if (typeof parsed.reply === "string") return parsed.reply
  } catch {}

  const closed = raw.match(/"reply"\s*:\s*"((?:\\.|[^"\\])*)"/)
  if (closed) return decodeJsonStringFragment(`${closed[1]}"`)

  const open = raw.match(/"reply"\s*:\s*"/)
  if (open && open.index !== undefined) {
    const fragment = raw.slice(open.index + open[0].length)
    const recovered = decodeJsonStringFragment(fragment)
    if (recovered.trim()) return `${recovered.trimEnd()}…`
  }

  return ""
}

export function formatAgentReply(value: string) {
  const raw = value.trim()
  if (!raw) return FALLBACK_REPLY

  let text = raw
  if (raw.startsWith("{") && /"reply"\s*:/.test(raw)) {
    text = extractReplyFromJson(raw).trim()
  }
  if (!text) return FALLBACK_REPLY

  text = text.replace(/\r\n?/g, "\n")

  text = text.replace(/([^\n])\s+(?=\d\)\s)/g, "$1\n\n")
  text = text.replace(/\n(?=\d\)\s)/g, "\n\n")
  text = text.replace(/\n{3,}/g, "\n\n")
  text = text.replace(/^(\d)\)\s*([^:\n]{2,100}):/gm, "**$1) $2:**")
  text = text.replace(
    /^(\d)\)\s+(?=\S)/gm,
    (_match, number: string) => `**${number})** `
  )

  return text.trim()
}
