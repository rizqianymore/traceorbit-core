/**
 * Deteksi lokasi untuk item berita.
 *
 * Urutan: cocokkan kata kunci di judul/ringkasan → jika tidak ada, pakai lokasi
 * dari kata kunci pencarian → jika masih tidak ada, koordinat null (tidak
 * ditempatkan di peta agar tidak mengarang lokasi).
 */

export type NewsRegion = {
  keywords: string[]
  region: string
  longitude: number
  latitude: number
}

export const NEWS_REGIONS: NewsRegion[] = [
  { keywords: ["jakarta", "jabodetabek", "dki"], region: "Jakarta", longitude: 106.8456, latitude: -6.2088 },
  { keywords: ["bogor"], region: "Bogor", longitude: 106.7972, latitude: -6.5971 },
  { keywords: ["depok"], region: "Depok", longitude: 106.8186, latitude: -6.4025 },
  { keywords: ["tangerang", "tangsel", "tangerang selatan"], region: "Tangerang", longitude: 106.6319, latitude: -6.1781 },
  { keywords: ["banten", "cilegon", "pandeglang", "lebak", "rangkasbitung"], region: "Banten", longitude: 106.1503, latitude: -6.1104 },
  { keywords: ["bekasi"], region: "Bekasi", longitude: 106.9896, latitude: -6.2383 },
  { keywords: ["karawang"], region: "Karawang", longitude: 107.3051, latitude: -6.3227 },
  { keywords: ["sukabumi"], region: "Sukabumi", longitude: 106.9267, latitude: -6.9277 },
  { keywords: ["cianjur"], region: "Cianjur", longitude: 107.1308, latitude: -6.8174 },
  { keywords: ["bandung", "jawa barat", "jabar", "garut", "tasikmalaya", "cirebon", "sumedang", "banjar"], region: "Bandung", longitude: 107.6191, latitude: -6.9175 },
  { keywords: ["semarang", "jawa tengah", "jateng", "kendal", "demak", "kudus", "jepara", "pati", "rembang", "blora", "grobogan", "sragen", "solo", "surakarta", "klaten", "sukoharjo", "karanganyar", "boyolali", "magelang", "salatiga", "pekalongan", "tegal", "brebes", "cilacap", "purwokerto", "banyumas", "purbalingga", "banjarnegara", "wonosobo", "temanggung", "purworejo", "kebumen", "wonogiri", "batang", "pemalang"], region: "Semarang", longitude: 110.4229, latitude: -6.9932 },
  { keywords: ["yogyakarta", "jogja", "jogjakarta", "diy", "sleman", "bantul", "gunungkidul", "kulon progo"], region: "Yogyakarta", longitude: 110.3695, latitude: -7.7956 },
  { keywords: ["surabaya", "jawa timur", "jatim", "malang", "sidoarjo", "gresik", "madiun", "kediri", "jember", "banyuwangi", "probolinggo", "pasuruan", "mojokerto", "blitar", "tulungagung", "lamongan", "tuban", "bojonegoro", "nganjuk", "jombang"], region: "Surabaya", longitude: 112.7521, latitude: -7.2575 },
  { keywords: ["medan", "sumatera utara", "sumut", "deliserdang", "binjai", "pematangsiantar"], region: "Medan", longitude: 98.6722, latitude: 3.5952 },
  { keywords: ["palembang", "sumatera selatan", "sumsel", "lubuklinggau", "prabumulih"], region: "Palembang", longitude: 104.7566, latitude: -2.9761 },
  { keywords: ["padang", "sumatera barat", "sumbar", "bukittinggi", "payakumbuh"], region: "Padang", longitude: 100.3543, latitude: -0.9471 },
  { keywords: ["batam", "kepulauan riau", "kepri", "tanjungpinang"], region: "Batam", longitude: 104.0305, latitude: 1.0456 },
  { keywords: ["pekanbaru", "riau", "dumai"], region: "Pekanbaru", longitude: 101.4478, latitude: 0.5071 },
  { keywords: ["jambi"], region: "Jambi", longitude: 103.6131, latitude: -1.6101 },
  { keywords: ["bengkulu"], region: "Bengkulu", longitude: 102.2655, latitude: -3.8004 },
  { keywords: ["lampung", "bandar lampung", "metro lampung"], region: "Bandar Lampung", longitude: 105.261, latitude: -5.4292 },
  { keywords: ["aceh", "banda aceh", "lhokseumawe", "sabang", "langsa"], region: "Banda Aceh", longitude: 95.3238, latitude: 5.5483 },
  { keywords: ["pangkalpinang", "bangka belitung", "babel"], region: "Pangkalpinang", longitude: 106.1131, latitude: -2.1316 },
  { keywords: ["tanjungpinang"], region: "Tanjungpinang", longitude: 104.4635, latitude: 0.9186 },
  { keywords: ["makassar", "sulawesi selatan", "sulsel", "parepare", "palopo"], region: "Makassar", longitude: 119.4327, latitude: -5.1477 },
  { keywords: ["manado", "sulawesi utara", "sulut", "bitung", "tomohon"], region: "Manado", longitude: 124.8421, latitude: 1.4748 },
  { keywords: ["palu", "sulawesi tengah", "sulteng", "poso", "luwu"], region: "Palu", longitude: 119.8707, latitude: -0.8917 },
  { keywords: ["kendari", "sulawesi tenggara", "sultra", "baubau"], region: "Kendari", longitude: 122.5137, latitude: -3.9985 },
  { keywords: ["gorontalo", "sulawesi barat", "sulbar", "mamuju", "majene"], region: "Gorontalo", longitude: 123.0568, latitude: 0.5435 },
  { keywords: ["balikpapan", "kalimantan timur", "kaltim", "samarinda", "bontang", "ikn"], region: "Balikpapan", longitude: 116.8529, latitude: -1.2379 },
  { keywords: ["banjarmasin", "kalimantan selatan", "kalsel", "banjarbaru", "martapura"], region: "Banjarmasin", longitude: 114.5901, latitude: -3.3186 },
  { keywords: ["pontianak", "kalimantan barat", "kalbar", "singkawang"], region: "Pontianak", longitude: 109.3425, latitude: -0.0263 },
  { keywords: ["palangkaraya", "palangka raya", "kalimantan tengah", "kalteng", "sampit"], region: "Palangka Raya", longitude: 113.9213, latitude: -2.2089 },
  { keywords: ["tarakan", "tanjung selor", "kalimantan utara", "kaltara"], region: "Tarakan", longitude: 117.5915, latitude: 3.3274 },
  { keywords: ["nusantara"], region: "IKN Nusantara", longitude: 116.709, latitude: -0.974 },
  { keywords: ["bali", "denpasar", "badung", "tabanan", "singaraja", "buleleng", "gianyar"], region: "Denpasar", longitude: 115.2126, latitude: -8.6705 },
  { keywords: ["mataram", "lombok", "ntb", "sumbawa", "bima"], region: "Mataram", longitude: 116.1167, latitude: -8.5833 },
  { keywords: ["kupang", "ntt", "flores", "labuan bajo", "sumba", "ende", "maumere"], region: "Kupang", longitude: 123.607, latitude: -10.1772 },
  { keywords: ["jayapura", "papua", "merauke", "wamena", "biak", "nabire", "mimika", "puncak"], region: "Jayapura", longitude: 140.7181, latitude: -2.5337 },
  { keywords: ["timika"], region: "Timika", longitude: 136.887, latitude: -4.5468 },
  { keywords: ["sorong", "papua barat", "manokwari", "raja ampat"], region: "Sorong", longitude: 131.2558, latitude: -0.8762 },
  { keywords: ["ambon", "maluku", "tual"], region: "Ambon", longitude: 128.1814, latitude: -3.6954 },
  { keywords: ["ternate", "maluku utara", "halmahera", "tidore"], region: "Ternate", longitude: 127.3811, latitude: 0.7906 },
  { keywords: ["singapura", "singapore"], region: "Singapura", longitude: 103.8198, latitude: 1.3521 },
  { keywords: ["kuala lumpur", "malaysia", "johor", "penang"], region: "Kuala Lumpur", longitude: 101.6869, latitude: 3.139 },
  { keywords: ["tiongkok", "china", "beijing", "shanghai", "hong kong", "taiwan"], region: "Beijing", longitude: 116.4074, latitude: 39.9042 },
  { keywords: ["amerika", "washington", "trump", "putih", "new york", "wall street"], region: "Washington", longitude: -77.0369, latitude: 38.9072 },
  { keywords: ["eropa", "brussels", "uni eropa", "paris", "prancis", "berlin", "jerman", "frankfurt", "london", "inggris"], region: "Brussels", longitude: 4.3517, latitude: 50.8503 },
  { keywords: ["jepang", "tokyo"], region: "Tokyo", longitude: 139.6917, latitude: 35.6895 },
  { keywords: ["korea selatan", "seoul"], region: "Seoul", longitude: 126.978, latitude: 37.5665 },
  { keywords: ["australia", "sydney", "canberra", "melbourne"], region: "Sydney", longitude: 151.2093, latitude: -33.8688 },
  { keywords: ["india", "new delhi", "mumbai"], region: "New Delhi", longitude: 77.209, latitude: 28.6139 },
  { keywords: ["arab saudi", "riyadh", "timur tengah", "israel", "palestina", "gaza", "iran", "dubai", "uni emirat arab"], region: "Riyadh", longitude: 46.6753, latitude: 24.7136 },
  { keywords: ["rusia", "moskow", "ukraina", "kyiv", "kiev"], region: "Moscow", longitude: 37.6173, latitude: 55.7558 },
  { keywords: ["thailand", "bangkok", "vietnam", "hanoi", "filipina", "manila"], region: "Bangkok", longitude: 100.5018, latitude: 13.7563 },
  { keywords: ["jawa", "jawa timur", "jawa tengah", "jawa barat"], region: "Jawa", longitude: 110.0, latitude: -7.4 },
  { keywords: ["sumatera", "sumatra"], region: "Sumatera", longitude: 101.5, latitude: 0.5 },
  { keywords: ["kalimantan", "borneo"], region: "Kalimantan", longitude: 114.0, latitude: -1.0 },
  { keywords: ["sulawesi", "celebes"], region: "Sulawesi", longitude: 120.5, latitude: -2.0 },
  { keywords: ["papua", "irian"], region: "Papua", longitude: 138.5, latitude: -3.5 },
]

function matchesKeyword(text: string, keyword: string) {
  const lower = text.toLowerCase()
  if (keyword.endsWith(" ")) return lower.includes(keyword)
  // Cocokkan kata utuh agar "as" tidak cocok dengan "mas".
  const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
  return new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, "i").test(lower)
}

export function detectNewsRegion(text: string): NewsRegion | undefined {
  if (!text) return undefined
  return NEWS_REGIONS.find((region) =>
    region.keywords.some((keyword) => matchesKeyword(text, keyword))
  )
}

/** Ekstrak kandidat nama tempat dari teks ("di Banjarmasin", "kota Malang"). */
export function extractPlaceCandidates(text: string): string[] {
  const stopWords = new Set([
    "Indonesia",
    "Jakarta",
    "Senin",
    "Selasa",
    "Rabu",
    "Kamis",
    "Jumat",
    "Sabtu",
    "Minggu",
    "Januari",
    "Februari",
    "Maret",
    "April",
    "Mei",
    "Juni",
    "Juli",
    "Agustus",
    "September",
    "Oktober",
    "November",
    "Desember",
    "Pemerintah",
    "Presiden",
    "Menteri",
    "Polisi",
    "Warga",
    "Kota",
    "Kabupaten",
    "Provinsi",
  ])
  const found = new Set<string>()
  const regex =
    /\b(?:di|dari|ke|wilayah|kota|kabupaten|kecamatan|desa|kelurahan)\s+([A-Z][a-zA-Z]{2,}(?:\s+[A-Z][a-zA-Z]{2,}){0,2})/g
  let match: RegExpExecArray | null
  while ((match = regex.exec(text)) !== null) {
    const candidate = match[1].trim()
    const first = candidate.split(/\s+/)[0]
    if (stopWords.has(first)) continue
    if (candidate.length < 4 || candidate.length > 40) continue
    found.add(candidate)
    if (found.size >= 4) break
  }
  return [...found]
}

export function buildCirclePolygon(
  longitude: number,
  latitude: number,
  radiusKm: number,
  steps = 48
): GeoJSON.Polygon {
  const earthRadiusKm = 6371
  const latRad = (latitude * Math.PI) / 180
  const lonRad = (longitude * Math.PI) / 180
  const angular = radiusKm / earthRadiusKm
  const ring: [number, number][] = []

  for (let i = 0; i <= steps; i += 1) {
    const bearing = (i / steps) * 2 * Math.PI
    const lat = Math.asin(
      Math.sin(latRad) * Math.cos(angular) +
        Math.cos(latRad) * Math.sin(angular) * Math.cos(bearing)
    )
    const lon =
      lonRad +
      Math.atan2(
        Math.sin(bearing) * Math.sin(angular) * Math.cos(latRad),
        Math.cos(angular) - Math.sin(latRad) * Math.sin(lat)
      )
    ring.push([(lon * 180) / Math.PI, (lat * 180) / Math.PI])
  }

  return { type: "Polygon", coordinates: [ring] }
}
