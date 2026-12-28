import type { Route } from "./+types/home"

import { LandingPage } from "~/components/landing/landing-page"

export const links: Route.LinksFunction = () => [
  {
    rel: "preload",
    as: "image",
    type: "image/webp",
    href: "/hero/jakarta-poster-1024.webp",
    fetchPriority: "high",
    imageSrcSet:
      "/hero/jakarta-poster-640.webp 640w, /hero/jakarta-poster-1024.webp 1024w, /hero/jakarta-poster-1600.webp 1600w, /hero/jakarta-poster.webp 1920w",
    imageSizes: "100vw",
  },
]

export function meta({}: Route.MetaArgs) {
  return [
    {
      title: "TraceOrbit | Phantom-9 untuk Ekonomi Digital",
    },
    {
      name: "description",
      content:
        "TraceOrbit membangun Phantom-9, ruang kerja agentic AI yang membantu tim ekonomi digital mendeteksi dan menyelidiki ancaman transaksi. Agent menyusun hipotesis, manusia memutuskan.",
    },
    {
      property: "og:title",
      content: "TraceOrbit — Phantom-9, Agentic AI untuk Ekonomi Digital",
    },
    {
      property: "og:description",
      content:
        "Agent Phantom-9 menyatukan data, menghubungkan transaksi, dan membantu tim ekonomi digital merespons ancaman lebih cepat dengan keputusan manusia.",
    },
    { property: "og:type", content: "website" },
    { property: "og:url", content: "https://traceorbit-core-production.up.railway.app/" },
    { property: "og:image", content: "https://traceorbit-core-production.up.railway.app/hero/jakarta-poster-1600.webp" },
    { property: "og:locale", content: "id_ID" },
    { property: "og:site_name", content: "TraceOrbit" },
    { tagName: "link", rel: "canonical", href: "https://traceorbit-core-production.up.railway.app/" },
    {
      property: "og:image",
      content: "/hero/jakarta-poster-1024.webp",
    },
    {
      property: "og:image:alt",
      content: "Panorama Jakarta pada malam hari",
    },
    { name: "twitter:card", content: "summary_large_image" },
  ]
}

export default function Home() {
  return <LandingPage />
}
