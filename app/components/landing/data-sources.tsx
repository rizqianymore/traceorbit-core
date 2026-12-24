import { Container, Section } from "~/components/landing/container"
import { useMarqueeVisibility } from "~/components/landing/marquee"
import { Reveal } from "~/components/landing/motion"

const dataStack = [
  { name: "Apache Kafka", logo: "/logos/kafka.svg" },
  { name: "PostgreSQL", logo: "/logos/postgresql.svg" },
  { name: "MongoDB", logo: "/logos/mongodb.svg" },
  { name: "Redis", logo: "/logos/redis.svg" },
  { name: "Supabase", logo: "/logos/supabase.svg" },
  { name: "Python", logo: "/logos/python.svg" },
  { name: "Docker", logo: "/logos/docker.svg" },
  { name: "Kubernetes", logo: "/logos/kubernetes.svg" },
  { name: "Cloudflare", logo: "/logos/cloudflare.svg" },
]

function LogoRow({ items }: { items: typeof dataStack }) {
  return (
    <div className="marquee-track">
      {[0, 1].map((copy) => (
        <div
          key={copy}
          className="marquee-group marquee-group-lg"
          aria-hidden={copy === 1 ? true : undefined}
        >
          {items.map((item) => (
            <div
              key={item.name}
              className="flex shrink-0 items-center gap-3.5 text-muted-foreground sm:gap-4"
            >
              <img
                src={item.logo}
                alt=""
                aria-hidden="true"
                className="size-9 shrink-0 object-contain sm:size-10"
                loading="lazy"
                decoding="async"
                draggable={false}
              />
              <span className="text-lg font-medium whitespace-nowrap sm:text-xl">
                {item.name}
              </span>
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}

export function DataSources() {
  const { ref: marqueeRef, visible: marqueeVisible } = useMarqueeVisibility()

  return (
    <Section size="compact">
      <Container className="max-w-none">
        <Reveal>
          <h2 className="mx-auto max-w-2xl text-center text-3xl font-medium tracking-tight text-balance sm:text-4xl">
            Dibangun di atas Google AI stack.
          </h2>
        </Reveal>
      </Container>

      <Reveal delay={0.06} className="mt-8 sm:mt-10">
        <Container className="max-w-none">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { name: "Gemini", logo: "/logos/gemini.svg" },
              { name: "Vertex AI", logo: "/logos/gemini.svg" },
              { name: "Google ADK", logo: "/logos/python.svg" },
              { name: "BigQuery", logo: "/logos/postgresql.svg" },
            ].map((item) => (
              <div
                key={item.name}
                className="flex items-center gap-3 rounded-sm border border-border/60 px-4 py-3"
              >
                <img
                  src={item.logo}
                  alt=""
                  aria-hidden="true"
                  className="size-6 shrink-0 object-contain sm:size-7"
                  loading="lazy"
                  decoding="async"
                  draggable={false}
                />
                <span className="truncate text-sm font-medium">
                  {item.name}
                </span>
              </div>
            ))}
          </div>
        </Container>
      </Reveal>

      <Reveal delay={0.1} className="mt-6">
        <Container className="max-w-none">
          <p className="mb-4 text-center text-sm text-muted-foreground">
            Terhubung juga dengan alat data dan AI yang sudah Anda pakai.
          </p>
          <div
            ref={marqueeRef}
            className={`marquee marquee-fade${marqueeVisible ? "" : " marquee-paused"}`}
          >
            <LogoRow items={dataStack} />
          </div>
        </Container>
      </Reveal>
    </Section>
  )
}
