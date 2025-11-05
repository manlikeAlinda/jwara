"use client";

import Image from "next/image";
import Link from "next/link";

export default function AboutPage() {

  function Signature({
    name,
    title,
    className = "",
  }: {
    name: string;
    title: string;
    className?: string;
  }) {
    return (
      <div className={["flex items-center gap-3", className].join(" ")}>
        <span className="inline-grid place-items-center h-10 w-10 rounded-full border border-[var(--border)] bg-white text-[var(--brand-primary)] font-serif font-bold">
          NJ
        </span>
        <div>
          <div className="font-semibold">{name}</div>
          <div className="text-sm text-muted">{title}</div>
        </div>
      </div>
    );
  }

  function ValueCard({
    icon,
    title,
    copy,
    badge,
  }: {
    icon:
      | "craft"
      | "materials"
      | "longevity"
      | "trace"
      | "logistics"
      | "community";
    title: string;
    copy: string;
    badge?: string;
  }) {
    return (
      <li
        className="
        rounded-xl-soft border border-[var(--border)] bg-white/75 shadow-soft
        p-5 md:p-6 relative fade-up-in
      "
      >
        {/* conic “foil” whisper around the edge */}
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 rounded-[inherit]"
          style={{
            padding: 1,
            background:
              "conic-gradient(from 140deg, var(--brand-highlight), transparent 28%, transparent 72%, var(--brand-secondary))",
            WebkitMask:
              "linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)",
            WebkitMaskComposite: "xor",
            maskComposite: "exclude",
          }}
        />

        <div className="flex items-start gap-3">
          <IconMedallion name={icon} />
          <div className="min-w-0">
            <div className="inline-flex items-center gap-2">
              <h3 className="font-serif text-[clamp(1.05rem,1rem+0.3vw,1.25rem)] font-semibold leading-tight">
                {title}
              </h3>
              {badge && (
                <span className="chip text-[11px] py-1 px-2 bg-white/90">
                  {badge}
                </span>
              )}
            </div>
            <p className="mt-2 text-[var(--text)]/80 text-[0.95rem] leading-relaxed">
              {copy}
            </p>
          </div>
        </div>
      </li>
    );
  }

  function IconMedallion({ name }: { name: string }) {
    return (
      <span
        className="grid place-items-center shrink-0 h-10 w-10 rounded-full"
        style={{
          background:
            "linear-gradient(120deg, var(--brand-highlight), color-mix(in srgb, var(--brand-primary) 18%, white))",
          boxShadow:
            "0 6px 18px rgba(16,24,40,.10), inset 0 1px 0 rgba(255,255,255,.65)",
        }}
        aria-hidden
      >
        <Icon name={name} />
      </span>
    );
  }

  function Icon({ name }: { name: string }) {
    const common = {
      width: 18,
      height: 18,
      stroke: "#fff",
      strokeWidth: 1.8,
      fill: "none",
    } as const;

    switch (name) {
      case "craft":
        return (
          <svg {...common} viewBox="0 0 24 24">
            <path d="M5 15l7-7 2 2-7 7H5v-2z" />
            <path d="M12 8l4-4 4 4-4 4" />
          </svg>
        );
      case "materials":
        return (
          <svg {...common} viewBox="0 0 24 24">
            <path d="M12 3l7 4v10l-7 4-7-4V7z" />
            <path d="M12 7v10" />
          </svg>
        );
      case "longevity":
        return (
          <svg {...common} viewBox="0 0 24 24">
            <circle cx="12" cy="12" r="8" />
            <path d="M12 6v6l4 2" />
          </svg>
        );
      case "trace":
        return (
          <svg {...common} viewBox="0 0 24 24">
            <path d="M4 7h16" />
            <path d="M6 11h12" />
            <path d="M8 15h8" />
            <rect x="3" y="5" width="18" height="14" rx="3" />
          </svg>
        );
      case "logistics":
        return (
          <svg {...common} viewBox="0 0 24 24">
            <path d="M3 7h11v10H3z" />
            <path d="M14 10h5l2 3v4h-7" />
            <circle cx="7.5" cy="17" r="1.5" fill="#fff" />
            <circle cx="17.5" cy="17" r="1.5" fill="#fff" />
          </svg>
        );
      case "community":
        return (
          <svg {...common} viewBox="0 0 24 24">
            <path d="M8 11a4 4 0 118 0" />
            <path d="M4 20a8 8 0 0116 0" />
          </svg>
        );
      default:
        return null;
    }
  }

  return (
    <main id="content" className="bg-[var(--brand-bg)] text-[var(--text)]">
      {/* ===== Team / founder ===== */}
      {/* ===== Founder ===== */}
      <section className="container-6xl py-12 md:py-16">
        <div className="grid md:grid-cols-[1fr_1.25fr] gap-10 lg:gap-12 items-center">
          {/* Image */}
          <figure className="relative rounded-xl overflow-hidden border border-[var(--border)] bg-white shadow-soft">
            <Image
              src="/seven.jpg"
              alt="N. Jwara wearing a handwoven indigo-and-gold wrapper in our Kampala studio"
              width={1200}
              height={900}
              sizes="(max-width:768px) 92vw, 48vw"
              className="object-cover w-full aspect-[4/5]"
              priority
            />
            <figcaption className="absolute left-3 bottom-3 chip">
              Our Founder
            </figcaption>
          </figure>

          {/* Copy */}
          <div className="relative">
            <span className="hero-eyebrow">Our House</span>
            <h2 className="mt-2 font-serif font-extrabold tracking-tight leading-tight text-[clamp(28px,4.4vw,48px)]">
              Foreword
            </h2>

            <p className="mt-3 text-[var(--text)]/80 max-w-[62ch]">
              Raised between Kampala and Cape Town, Jwara learned
              pattern-cutting in family shops and cut her teeth in luxury
              retail. <strong>Jwara</strong> is her answer to quiet
              luxury—rooted in African craft, engineered for modern life.
            </p>

            <p className="mt-4 text-[var(--text)]/80 max-w-[62ch]">
              We work in small runs with artisan partners across East Africa,
              prioritising natural fibres, honest construction and repair over
              replacement. Each piece is stamped with a batch card—date,
              workshop and hands.
            </p>
            <Signature
              name="N. Jwara"
              title="Founder & Creative Director"
              className="mt-6"
            />

            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/shop" className="btn btn--gold">
                Shop the collection
              </Link>
              <Link href="/contact" className="btn">
                Press & partnerships
              </Link>
            </div>

            {/* soft watermark for depth on lg+ */}
            <div className="wm wm--xl wm--br wm--fade hidden lg:block">
              Jwara
            </div>
          </div>
        </div>
      </section>

      {/* ===== Values / House Codes ===== */}
      <section
        id="values"
        aria-labelledby="values-title"
        className="container-6xl py-12 md:py-16"
      >
        <header className="mb-7 md:mb-8">
          <p className="hero-eyebrow">House Codes</p>
          <h2
            id="values-title"
            className="font-serif font-extrabold tracking-tight leading-tight text-[clamp(26px,3.8vw,42px)]"
          >
            What we stand for
          </h2>
          <p className="mt-2 max-w-[68ch] text-[var(--text)]/80">
            Discipline over trend. Materials with memory. Partnerships built on
            respect. These six principles guide every sketch, stitch and
            shipment that leaves our studio.
          </p>
        </header>

        <ul role="list" className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <ValueCard
            icon="craft"
            title="Craft & Respect"
            copy="We work with specialist tailors and weavers across East Africa; pricing is set with our partners, not against them."
          />
          <ValueCard
            icon="materials"
            title="Materials that Matter"
            copy="Natural fibres first. We up-cycle off-cuts into trims and protective bags so nothing useful goes to waste."

          />
          <ValueCard
            icon="longevity"
            title="Design with Longevity"
            copy="Seasonless silhouettes, reinforced stress points, spare buttons and repair support so pieces live a long, useful life."

          />
          <ValueCard
            icon="trace"
            title="Traceable Production"
            copy="Small batches only. Each garment ships with a batch card—workshop, artisans and date—so provenance is never a mystery."

          />
          <ValueCard
            icon="logistics"
            title="Responsible Logistics"
            copy="Right-sized boxes, paper tapes, plastic-free cushioning and consolidated routes reduce footprint without theatrics."

          />
          <ValueCard
            icon="community"
            title="Community"
            copy="A portion of sales funds apprenticeships for young tailors and weavers in Kampala and beyond."

          />
        </ul>
      </section>

      {/* ===== CTA ===== */}
      <section className="container-6xl py-12 md:py-16">
        <div className="rounded-xl-soft border border-[var(--border)] bg-white/70 shadow-soft px-6 py-7 md:px-8 md:py-9 grid md:grid-cols-[1fr_auto] gap-5 items-center">
          <div>
            <h2 className="font-serif text-[clamp(20px,2.6vw,28px)] font-bold">
              Join the list for early access drops
            </h2>
            <p className="text-[var(--text)]/80">
              Members hear first and shop limited runs.
            </p>
          </div>
          <form
            className="grid grid-cols-[1fr_auto] gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              alert("Subscribed (demo)");
            }}
          >
            <label htmlFor="newsletter" className="sr-only">
              Email address
            </label>
            <input
              id="newsletter"
              type="email"
              required
              placeholder="you@example.com"
              className="form-input"
            />
            <button className="btn btn--gold">Subscribe</button>
          </form>
        </div>
      </section>
    </main>
  );
}

