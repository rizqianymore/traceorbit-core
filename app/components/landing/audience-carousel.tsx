import type { LucideIcon } from "lucide-react"

export type AudienceItem = {
  title: string
  description: string
  icon: LucideIcon
  image: string
  imageAlt: string
  imagePosition?: string
}

export function AudienceCarousel({ items }: { items: AudienceItem[] }) {
  const track = [...items, ...items]

  return (
    <div className="tr-aud-marquee w-full overflow-hidden">
      <style>{`
        @keyframes tr-aud-scroll {
          from { transform: translateX(0); }
          to { transform: translateX(-50%); }
        }
        .tr-aud-track {
          display: flex;
          width: max-content;
          gap: 1.25rem;
          animation: tr-aud-scroll 48s linear infinite;
        }
        .tr-aud-marquee:hover .tr-aud-track,
        .tr-aud-marquee:active .tr-aud-track {
          animation-play-state: paused;
        }
        @media (prefers-reduced-motion: reduce) {
          .tr-aud-track {
            animation: none;
          }
        }
      `}</style>

      <div className="tr-aud-track">
        {track.map((item, idx) => (
          <figure
            key={`${item.title}-${idx}`}
            className="group relative flex min-h-[17rem] w-[16rem] shrink-0 flex-col justify-between overflow-hidden bg-card p-5 sm:min-h-[21rem] sm:w-[20rem] sm:p-7"
            style={{
              clipPath: "polygon(0 0, 86% 0, 100% 14%, 100% 100%, 0 100%)",
            }}
          >
            <img
              src={item.image}
              alt={item.imageAlt}
              className="pointer-events-none absolute inset-0 h-full w-full object-cover"
              style={{ objectPosition: item.imagePosition ?? "50% 50%" }}
              loading="lazy"
              decoding="async"
              draggable={false}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-black/55 opacity-100 transition-opacity duration-200 sm:opacity-0 sm:group-hover:opacity-100"
            />
            <p className="relative z-10 text-sm font-medium tracking-wide text-white">
              {item.title}
            </p>
            <p className="relative z-10 text-sm leading-relaxed text-white opacity-100 transition-opacity duration-200 sm:text-[15px] sm:opacity-0 sm:group-hover:opacity-100">
              {item.description}
            </p>
          </figure>
        ))}
      </div>
    </div>
  )
}
