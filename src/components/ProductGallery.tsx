// ===== src/components/ProductGallery.tsx =====
"use client";

import Image from "next/image";
import * as React from "react";

type Img = { src: string; alt?: string };

export default function ProductGallery({
  images,
  priority = false,
  objectPosition = "50% 50%",
}: {
  images: Img[];
  priority?: boolean;
  objectPosition?: string;
}) {
  const [active, setActive] = React.useState(0);
  const [zoom, setZoom] = React.useState(false);
  const mainRef = React.useRef<HTMLButtonElement | null>(null);

  const a = images[active];

  React.useEffect(() => {
    if (!zoom) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setZoom(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [zoom]);

  return (
    <>
      {/* Main image */}
      <div className="photo-mat relative overflow-hidden rounded-2xl">
        <button
          type="button"
          ref={mainRef}
          onClick={() => setZoom(true)}
          className="group relative block aspect-[4/5] w-full overflow-hidden rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold-300)]"
          aria-label="Open zoomed image"
        >
          <Image
            key={a.src}
            src={a.src}
            alt={a.alt ?? ""}
            fill
            priority={priority}
            className="object-cover transition-transform duration-[600ms] group-hover:scale-[1.02]"
            style={{ objectPosition }}
            sizes="(min-width:1024px) 58vw, 100vw"
          />
          {/* <span className="absolute bottom-3 right-3 rounded-full border bg-white/90 px-3 py-1 text-xs shadow">
            Zoom
          </span> */}
        </button>
      </div>

      {/* Thumbnails */}
      {images.length > 1 && (
        <ul
          className="mt-2 flex gap-2 overflow-x-auto"
          role="tablist"
          aria-label="More images"
        >
          {images.map((img, i) => (
            <li key={img.src} role="presentation">
              <button
                role="tab"
                aria-selected={i === active}
                onClick={() => setActive(i)}
                className="relative h-20 w-16 overflow-hidden rounded-lg border focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold-300)] data-[active=true]:ring-2 data-[active=true]:ring-[var(--gold-500)]"
                data-active={i === active}
                aria-label={`Show image ${i + 1}`}
              >
                <Image
                  src={img.src}
                  alt=""
                  fill
                  className="object-cover"
                  sizes="80px"
                  loading="lazy"
                />
              </button>
            </li>
          ))}
        </ul>
      )}

      {/* Zoom modal */}
      {zoom && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Zoomed image"
          className="fixed inset-0 z-50 grid place-items-center bg-black/80 p-4"
        >
          <div className="relative w-full max-w-5xl">
            <button
              type="button"
              onClick={() => setZoom(false)}
              className="absolute right-2 top-2 z-10 rounded-full bg-white/90 p-2 shadow focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold-300)]"
              aria-label="Close zoom"
            >
              <svg width="18" height="18" aria-hidden="true" viewBox="0 0 24 24">
                <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" />
              </svg>
            </button>
            <div className="relative aspect-[4/5] overflow-hidden rounded-xl bg-white">
              <Image
                src={a.src}
                alt={a.alt ?? ""}
                fill
                className="object-contain"
                sizes="(min-width:1024px) 70vw, 100vw"
                priority
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
