export type NewsRegion = {
  keywords: string[]
  region: string
  longitude: number
  latitude: number

  kind?: "city" | "area" | "country"
}

export const NEWS_REGIONS: NewsRegion[] = [
  {
    keywords: ["jakarta", "jabodetabek", "dki"],
    region: "Jakarta",
    longitude: 106.8456,
    latitude: -6.2088,
  },
  {
    keywords: ["bogor"],
    region: "Bogor",
    longitude: 106.7972,
    latitude: -6.5971,
  },
  {
    keywords: ["depok"],
    region: "Depok",
    longitude: 106.8186,
    latitude: -6.4025,
  },
  {
    keywords: ["tangerang", "tangsel", "tangerang selatan"],
    region: "Tangerang",
    longitude: 106.6319,
    latitude: -6.1781,
  },
  {
    keywords: ["banten", "cilegon", "pandeglang", "lebak", "rangkasbitung"],
    region: "Banten",
    longitude: 106.1503,
    latitude: -6.1104,
  },
  {
    keywords: ["bekasi"],
    region: "Bekasi",
    longitude: 106.9896,
    latitude: -6.2383,
  },
  {
    keywords: ["karawang"],
    region: "Karawang",
    longitude: 107.3051,
    latitude: -6.3227,
  },
  {
    keywords: ["sukabumi"],
    region: "Sukabumi",
    longitude: 106.9267,
    latitude: -6.9277,
  },
  {
    keywords: ["cianjur"],
    region: "Cianjur",
    longitude: 107.1308,
    latitude: -6.8174,
  },
  {
    keywords: [
      "bandung",
      "jawa barat",
      "jabar",
      "garut",
      "tasikmalaya",
      "cirebon",
      "sumedang",
    ],
    region: "Bandung",
    longitude: 107.6191,
    latitude: -6.9175,
  },
  {
    keywords: [
      "semarang",
      "jawa tengah",
      "jateng",
      "kendal",
      "demak",
      "kudus",
      "jepara",
      "rembang",
      "blora",
      "grobogan",
      "sragen",
      "solo",
      "surakarta",
      "klaten",
      "sukoharjo",
      "karanganyar",
      "boyolali",
      "magelang",
      "salatiga",
      "pekalongan",
      "tegal",
      "brebes",
      "cilacap",
      "purwokerto",
      "banyumas",
      "purbalingga",
      "banjarnegara",
      "wonosobo",
      "temanggung",
      "purworejo",
      "kebumen",
      "wonogiri",
      "pemalang",
    ],
    region: "Semarang",
    longitude: 110.4229,
    latitude: -6.9932,
  },
  {
    keywords: [
      "yogyakarta",
      "jogja",
      "jogjakarta",
      "diy",
      "sleman",
      "bantul",
      "gunungkidul",
      "kulon progo",
    ],
    region: "Yogyakarta",
    longitude: 110.3695,
    latitude: -7.7956,
  },
  {
    keywords: [
      "surabaya",
      "jawa timur",
      "jatim",
      "malang",
      "sidoarjo",
      "gresik",
      "madiun",
      "kediri",
      "jember",
      "banyuwangi",
      "probolinggo",
      "pasuruan",
      "mojokerto",
      "blitar",
      "tulungagung",
      "lamongan",
      "tuban",
      "bojonegoro",
      "nganjuk",
      "jombang",
    ],
    region: "Surabaya",
    longitude: 112.7521,
    latitude: -7.2575,
  },
  {
    keywords: [
      "medan",
      "sumatera utara",
      "sumut",
      "deliserdang",
      "binjai",
      "pematangsiantar",
    ],
    region: "Medan",
    longitude: 98.6722,
    latitude: 3.5952,
  },
  {
    keywords: [
      "palembang",
      "sumatera selatan",
      "sumsel",
      "lubuklinggau",
      "prabumulih",
    ],
    region: "Palembang",
    longitude: 104.7566,
    latitude: -2.9761,
  },
  {
    keywords: [
      "padang",
      "sumatera barat",
      "sumbar",
      "bukittinggi",
      "payakumbuh",
    ],
    region: "Padang",
    longitude: 100.3543,
    latitude: -0.9471,
  },
  {
    keywords: ["batam", "kepulauan riau", "kepri", "tanjungpinang"],
    region: "Batam",
    longitude: 104.0305,
    latitude: 1.0456,
  },
  {
    keywords: ["pekanbaru", "riau", "dumai"],
    region: "Pekanbaru",
    longitude: 101.4478,
    latitude: 0.5071,
  },
  {
    keywords: ["jambi"],
    region: "Jambi",
    longitude: 103.6131,
    latitude: -1.6101,
  },
  {
    keywords: ["bengkulu"],
    region: "Bengkulu",
    longitude: 102.2655,
    latitude: -3.8004,
  },
  {
    keywords: ["lampung", "bandar lampung", "metro lampung"],
    region: "Bandar Lampung",
    longitude: 105.261,
    latitude: -5.4292,
  },
  {
    keywords: ["aceh", "banda aceh", "lhokseumawe", "sabang", "langsa"],
    region: "Banda Aceh",
    longitude: 95.3238,
    latitude: 5.5483,
  },
  {
    keywords: ["pangkalpinang", "bangka belitung", "babel"],
    region: "Pangkalpinang",
    longitude: 106.1131,
    latitude: -2.1316,
  },
  {
    keywords: ["tanjungpinang"],
    region: "Tanjungpinang",
    longitude: 104.4635,
    latitude: 0.9186,
  },
  {
    keywords: ["makassar", "sulawesi selatan", "sulsel", "parepare", "palopo"],
    region: "Makassar",
    longitude: 119.4327,
    latitude: -5.1477,
  },
  {
    keywords: ["manado", "sulawesi utara", "sulut", "bitung", "tomohon"],
    region: "Manado",
    longitude: 124.8421,
    latitude: 1.4748,
  },
  {
    keywords: ["palu", "sulawesi tengah", "sulteng", "poso", "luwu"],
    region: "Palu",
    longitude: 119.8707,
    latitude: -0.8917,
  },
  {
    keywords: ["kendari", "sulawesi tenggara", "sultra", "baubau"],
    region: "Kendari",
    longitude: 122.5137,
    latitude: -3.9985,
  },
  {
    keywords: ["gorontalo", "sulawesi barat", "sulbar", "mamuju", "majene"],
    region: "Gorontalo",
    longitude: 123.0568,
    latitude: 0.5435,
  },
  {
    keywords: [
      "balikpapan",
      "kalimantan timur",
      "kaltim",
      "samarinda",
      "bontang",
      "ikn",
    ],
    region: "Balikpapan",
    longitude: 116.8529,
    latitude: -1.2379,
  },
  {
    keywords: [
      "banjarmasin",
      "kalimantan selatan",
      "kalsel",
      "banjarbaru",
      "martapura",
    ],
    region: "Banjarmasin",
    longitude: 114.5901,
    latitude: -3.3186,
  },
  {
    keywords: ["pontianak", "kalimantan barat", "kalbar", "singkawang"],
    region: "Pontianak",
    longitude: 109.3425,
    latitude: -0.0263,
  },
  {
    keywords: [
      "palangkaraya",
      "palangka raya",
      "kalimantan tengah",
      "kalteng",
      "sampit",
    ],
    region: "Palangka Raya",
    longitude: 113.9213,
    latitude: -2.2089,
  },
  {
    keywords: ["tarakan", "tanjung selor", "kalimantan utara", "kaltara"],
    region: "Tarakan",
    longitude: 117.5915,
    latitude: 3.3274,
  },
  {
    keywords: ["nusantara"],
    region: "IKN Nusantara",
    longitude: 116.709,
    latitude: -0.974,
  },
  {
    keywords: [
      "bali",
      "denpasar",
      "badung",
      "tabanan",
      "singaraja",
      "buleleng",
      "gianyar",
    ],
    region: "Denpasar",
    longitude: 115.2126,
    latitude: -8.6705,
  },
  {
    keywords: ["mataram", "lombok", "ntb", "sumbawa", "bima"],
    region: "Mataram",
    longitude: 116.1167,
    latitude: -8.5833,
  },
  {
    keywords: [
      "kupang",
      "ntt",
      "flores",
      "labuan bajo",
      "sumba",
      "ende",
      "maumere",
    ],
    region: "Kupang",
    longitude: 123.607,
    latitude: -10.1772,
  },
  {
    keywords: ["jayapura", "merauke", "wamena", "biak", "nabire", "mimika"],
    region: "Jayapura",
    longitude: 140.7181,
    latitude: -2.5337,
  },
  {
    keywords: ["timika"],
    region: "Timika",
    longitude: 136.887,
    latitude: -4.5468,
  },
  {
    keywords: ["sorong", "papua barat", "manokwari", "raja ampat"],
    region: "Sorong",
    longitude: 131.2558,
    latitude: -0.8762,
  },
  {
    keywords: ["ambon", "maluku", "tual"],
    region: "Ambon",
    longitude: 128.1814,
    latitude: -3.6954,
  },
  {
    keywords: ["ternate", "maluku utara", "halmahera", "tidore"],
    region: "Ternate",
    longitude: 127.3811,
    latitude: 0.7906,
  },
  {
    keywords: ["singapura", "singapore"],
    region: "Singapura",
    longitude: 103.8198,
    latitude: 1.3521,
    kind: "country",
  },
  {
    keywords: ["kuala lumpur", "malaysia", "johor", "penang"],
    region: "Kuala Lumpur",
    longitude: 101.6869,
    latitude: 3.139,
    kind: "country",
  },
  {
    keywords: [
      "tiongkok",
      "china",
      "beijing",
      "shanghai",
      "hong kong",
      "taiwan",
    ],
    region: "Beijing",
    longitude: 116.4074,
    latitude: 39.9042,
    kind: "country",
  },
  {
    keywords: ["amerika", "washington", "trump", "new york", "wall street"],
    region: "Washington",
    longitude: -77.0369,
    latitude: 38.9072,
    kind: "country",
  },
  {
    keywords: ["prancis", "paris", "lyon", "marseille"],
    region: "Paris",
    longitude: 2.3522,
    latitude: 48.8566,
    kind: "country",
  },
  {
    keywords: ["jerman", "berlin", "munich", "frankfurt", "hamburg"],
    region: "Berlin",
    longitude: 13.405,
    latitude: 52.52,
    kind: "country",
  },
  {
    keywords: ["inggris", "london", "manchester", "liverpool"],
    region: "London",
    longitude: -0.1276,
    latitude: 51.5072,
    kind: "country",
  },
  {
    keywords: ["belanda", "amsterdam", "rotterdam"],
    region: "Amsterdam",
    longitude: 4.9041,
    latitude: 52.3676,
    kind: "country",
  },
  {
    keywords: ["italia", "roma", "milan"],
    region: "Roma",
    longitude: 12.4964,
    latitude: 41.9028,
    kind: "country",
  },
  {
    keywords: ["spanyol", "madrid", "barcelona"],
    region: "Madrid",
    longitude: -3.7038,
    latitude: 40.4168,
    kind: "country",
  },
  {
    keywords: ["belgia", "brussels"],
    region: "Brussels",
    longitude: 4.3517,
    latitude: 50.8503,
    kind: "country",
  },
  {
    keywords: ["jepang", "tokyo"],
    region: "Tokyo",
    longitude: 139.6917,
    latitude: 35.6895,
    kind: "country",
  },
  {
    keywords: ["korea selatan", "seoul"],
    region: "Seoul",
    longitude: 126.978,
    latitude: 37.5665,
    kind: "country",
  },
  {
    keywords: ["australia", "sydney", "canberra", "melbourne"],
    region: "Sydney",
    longitude: 151.2093,
    latitude: -33.8688,
    kind: "country",
  },
  {
    keywords: ["india", "new delhi", "mumbai"],
    region: "New Delhi",
    longitude: 77.209,
    latitude: 28.6139,
    kind: "country",
  },
  {
    keywords: ["arab saudi", "riyadh", "jeddah", "mekah", "makkah"],
    region: "Riyadh",
    longitude: 46.6753,
    latitude: 24.7136,
    kind: "country",
  },
  {
    keywords: ["iran", "teheran", "tehran"],
    region: "Teheran",
    longitude: 51.389,
    latitude: 35.6892,
    kind: "country",
  },
  {
    keywords: ["israel", "palestina", "gaza", "yerusalem", "jerusalem"],
    region: "Yerusalem",
    longitude: 35.2137,
    latitude: 31.7683,
    kind: "country",
  },
  {
    keywords: ["uni emirat arab", "dubai", "abu dhabi"],
    region: "Dubai",
    longitude: 55.2708,
    latitude: 25.2048,
    kind: "country",
  },
  {
    keywords: ["turki", "ankara", "istanbul"],
    region: "Ankara",
    longitude: 32.8541,
    latitude: 39.9208,
    kind: "country",
  },
  {
    keywords: ["kuwait"],
    region: "Kuwait City",
    longitude: 47.9774,
    latitude: 29.3759,
    kind: "country",
  },
  {
    keywords: ["irak", "baghdad"],
    region: "Baghdad",
    longitude: 44.3661,
    latitude: 33.3152,
    kind: "country",
  },
  {
    keywords: ["suriah", "damaskus"],
    region: "Damaskus",
    longitude: 36.2765,
    latitude: 33.5138,
    kind: "country",
  },
  {
    keywords: ["lebanon", "beirut"],
    region: "Beirut",
    longitude: 35.5018,
    latitude: 33.8938,
    kind: "country",
  },
  {
    keywords: ["qatar", "doha"],
    region: "Doha",
    longitude: 51.531,
    latitude: 25.2854,
    kind: "country",
  },
  {
    keywords: ["yaman", "sanaa"],
    region: "Sanaa",
    longitude: 44.191,
    latitude: 15.3694,
    kind: "country",
  },
  {
    keywords: ["yordania", "amman"],
    region: "Amman",
    longitude: 35.9106,
    latitude: 31.9539,
    kind: "country",
  },
  {
    keywords: ["selat hormuz", "hormuz", "strait of hormuz"],
    region: "Selat Hormuz",
    longitude: 56.25,
    latitude: 26.56,
    kind: "area",
  },
  {
    keywords: ["bandar abbas"],
    region: "Bandar Abbas",
    longitude: 56.2778,
    latitude: 27.1832,
  },
  {
    keywords: ["isfahan"],
    region: "Isfahan",
    longitude: 51.666,
    latitude: 32.6539,
  },
  {
    keywords: ["kyiv", "kiev"],
    region: "Kyiv",
    longitude: 30.5234,
    latitude: 50.4501,
  },
  {
    keywords: ["kharkiv"],
    region: "Kharkiv",
    longitude: 36.2304,
    latitude: 49.9935,
  },
  {
    keywords: ["odesa", "odessa"],
    region: "Odesa",
    longitude: 30.7233,
    latitude: 46.4825,
  },
  {
    keywords: ["donbas", "donetsk", "luhansk", "bakhmut", "avdiivka"],
    region: "Donbas",
    longitude: 37.8029,
    latitude: 48.0159,
    kind: "area",
  },
  {
    keywords: ["zaporizhzhia", "zaporizhia"],
    region: "Zaporizhzhia",
    longitude: 35.1396,
    latitude: 47.8388,
  },
  {
    keywords: ["kherson"],
    region: "Kherson",
    longitude: 32.6169,
    latitude: 46.6354,
  },
  {
    keywords: ["krimea", "crimea", "sevastopol", "laut hitam", "black sea"],
    region: "Krimea",
    longitude: 33.5254,
    latitude: 44.6166,
    kind: "area",
  },
  {
    keywords: ["kursk"],
    region: "Kursk",
    longitude: 36.1874,
    latitude: 51.7373,
  },
  {
    keywords: ["belgorod"],
    region: "Belgorod",
    longitude: 36.5872,
    latitude: 50.5997,
  },
  {
    keywords: ["ukraina", "ukraine"],
    region: "Kyiv",
    longitude: 30.5234,
    latitude: 50.4501,
    kind: "country",
  },
  {
    keywords: ["rusia", "russia", "moskow", "moscow", "kremlin"],
    region: "Moscow",
    longitude: 37.6173,
    latitude: 55.7558,
    kind: "country",
  },
  {
    keywords: ["thailand", "bangkok", "vietnam", "hanoi", "filipina", "manila"],
    region: "Bangkok",
    longitude: 100.5018,
    latitude: 13.7563,
    kind: "country",
  },
  {
    keywords: ["jawa", "jawa timur", "jawa tengah", "jawa barat"],
    region: "Jawa",
    longitude: 110.0,
    latitude: -7.4,
    kind: "area",
  },
  {
    keywords: ["sumatera", "sumatra"],
    region: "Sumatera",
    longitude: 101.5,
    latitude: 0.5,
    kind: "area",
  },
  {
    keywords: ["kalimantan", "borneo"],
    region: "Kalimantan",
    longitude: 114.0,
    latitude: -1.0,
    kind: "area",
  },
  {
    keywords: ["sulawesi", "celebes"],
    region: "Sulawesi",
    longitude: 120.5,
    latitude: -2.0,
    kind: "area",
  },
  {
    keywords: ["papua", "irian"],
    region: "Papua",
    longitude: 138.5,
    latitude: -3.5,
    kind: "area",
  },
]

function matchesKeyword(text: string, keyword: string) {
  const lower = text.toLowerCase()
  if (keyword.endsWith(" ")) return lower.includes(keyword)

  const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
  return new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, "i").test(lower)
}

function keywordIndex(text: string, keyword: string): number {
  const lower = text.toLowerCase()
  if (keyword.endsWith(" ")) {
    const index = lower.indexOf(keyword)
    return index
  }
  const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
  const match = new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, "i").exec(
    lower
  )
  if (!match) return -1
  return match.index + match[1].length
}

const KIND_SPECIFICITY: Record<string, number> = {
  city: 0,
  area: 1,
  country: 2,
}

/**
 * Deteksi wilayah paling relevan: utamakan kota spesifik, lalu wilayah,
 * lalu negara; bila tingkatnya sama pilih yang muncul paling awal di teks.
 * Mengembalikan undefined bila tidak yakin agar berita tidak dipin ke lokasi
 * yang salah.
 */
export function detectNewsRegion(text: string): NewsRegion | undefined {
  if (!text) return undefined
  let best:
    { region: NewsRegion; index: number; specificity: number } | undefined
  for (const region of NEWS_REGIONS) {
    for (const keyword of region.keywords) {
      const index = keywordIndex(text, keyword)
      if (index < 0) continue
      const specificity = KIND_SPECIFICITY[region.kind ?? "city"] ?? 0
      if (
        !best ||
        specificity < best.specificity ||
        (specificity === best.specificity && index < best.index)
      ) {
        best = { region, index, specificity }
      }
    }
  }
  return best?.region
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
    "Sekolah",
    "Kampus",
    "Universitas",
    "Kantor",
    "Pasar",
    "Rumah",
    "Jalan",
    "Pusat",
    "Daerah",
    "Nasional",
    "Internasional",
    "Pemerintah",
    "Pemkab",
    "Pemkot",
    "Perusahaan",
    "Menteri",
    "Presiden",
    "Gubernur",
    "Direktur",
    "Ketua",
    "Warga",
    "Polisi",
    "Video",
    "Foto",
    "Teknologi",
    "Ekonomi",
    "Bisnis",
    "Olahraga",
    "Politik",
    "Hukum",
    "Kesehatan",
    "Pendidikan",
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
