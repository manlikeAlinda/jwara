// ===== src/components/ProductGallery.tsx =====
"use client";

import Image from "next/image";
import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";

/* -------------------------------------------------------------------------- */
/* TOKENS & ASSETS                                                            */
/* -------------------------------------------------------------------------- */

type Img = { src: string; alt?: string };

const TEXT_PRIMARY = "text-[#2D2A26]";
const TEXT_ACCENT = "text-[#C05621]";
const BG_PLACEHOLDER = "bg-[#EAE5D8]";
const BORDER_STRUCTURAL = "border-[#2D2A26]/10";

/* -------------------------------------------------------------------------- */
/* ICONS                                                                      */
/* -------------------------------------------------------------------------- */

const ZoomIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
    <path d="M21 21L15 15M17 10C17 13.866 13.866 17 10 17C6.13401 17 3 13.866 3 10C3 6.13401 6.13401 3 10 3C13.866 3 17 6.13401 17 10Z" strokeLinecap="square" />
  </svg>
);

const CloseIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
    <path d="M18 6L6 18M6 6L18 18" strokeLinecap="square" />
  </svg>
);

/* -------------------------------------------------------------------------- */
/* MAIN COMPONENT                                                             */
/* -------------------------------------------------------------------------- */

export default function ProductGallery({
  images,
  priority = false,
  objectPosition = "50% 50%",
  className,
}: {
  images: Img[];
  priority?: boolean;
  objectPosition?: string;
  className?: string;
}) {
  const [active, setActive] = React.useState(0);
  const [zoom, setZoom] = React.useState(false);
  
  // Guard against empty image arrays
  const activeImage = images[active] || { src: "", alt: "" };

  React.useEffect(() => {
    if (!zoom) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setZoom(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [zoom]);

  return (
    <div className={`flex flex-col gap-6 ${className || ""}`}>
      
      {/* MAIN STAGE: Full Bleed, Sharp Edges */}
      <div className="group relative w-full">
        <button
          type="button"
          onClick={() => setZoom(true)}
          className={`relative block aspect-[4/5] w-full overflow-hidden bg-[#EAE5D8] focus:outline-none ring-offset-2 focus-visible:ring-1 focus-visible:ring-[#C05621] cursor-zoom-in`}
          aria-label="View detailed zoom"
        >
          <Image
            key={activeImage.src}
            src={activeImage.src}
            alt={activeImage.alt ?? "Product image"}
            fill
            priority={priority}
            className="object-cover transition-transform duration-1000 ease-out will-change-transform group-hover:scale-105"
            style={{ objectPosition }}
            sizes="(min-width:1024px) 50vw, 100vw"
          />
          
          {/* Overlay Gradient (Subtle depth) */}
          <div className="absolute inset-0 bg-gradient-to-b from-black/0 via-transparent to-black/5 pointer-events-none" />

          {/* Zoom Indicator (Appears on Hover) */}
          <div className="absolute bottom-4 right-4 flex h-10 w-10 items-center justify-center bg-white text-[#2D2A26] opacity-0 transition-all duration-300 group-hover:opacity-100 shadow-lg">
             <ZoomIcon />
          </div>
        </button>
      </div>

      {/* CONTROLS: The "Swatch Rail" */}
      {images.length > 1 && (
        <div className="flex items-start justify-between gap-4">
          
          {/* Thumbnails */}
          <ul
            className="flex flex-wrap gap-3"
            role="tablist"
            aria-label="Product angles"
          >
            {images.map((img, i) => {
              const isActive = i === active;
              return (
                <li key={`${img.src}-${i}`} role="presentation">
                  <button
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActive(i)}
                    className={`relative h-16 w-12 overflow-hidden transition-all duration-300 ease-out 
                      ${isActive ? "opacity-100 ring-1 ring-[#2D2A26] ring-offset-2" : "opacity-60 hover:opacity-100"}
                      bg-[#EAE5D8]
                    `}
                    aria-label={`Switch to image ${i + 1}`}
                  >
                    <Image
                      src={img.src}
                      alt=""
                      fill
                      className="object-cover"
                      sizes="48px"
                      loading="lazy"
                    />
                    {/* Active indicator line (The "Stitch") */}
                    {isActive && (
                      <div className="absolute bottom-0 left-0 h-[2px] w-full bg-[#C05621]" />
                    )}
                  </button>
                </li>
              );
            })}
          </ul>

          {/* Archival Counter: "01 / 04" */}
          <div className="hidden font-mono text-xs tracking-widest text-[#2D2A26]/60 sm:block">
            <span className="text-[#2D2A26]">
              {(active + 1).toString().padStart(2, "0")}
            </span>{" "}
            / {images.length.toString().padStart(2, "0")}
          </div>
        </div>
      )}

      {/* ZOOM MODAL: Immersive, Darkened Dossier Mode */}
      <AnimatePresence>
        {zoom && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-[999] grid place-items-center bg-[#2D2A26]/95 backdrop-blur-sm p-4 sm:p-8"
          >
            {/* Close Button */}
            <button
              type="button"
              onClick={() => setZoom(false)}
              className="absolute right-4 top-4 z-50 flex h-12 w-12 items-center justify-center text-white transition-transform hover:rotate-90 hover:text-[#C05621] focus:outline-none"
              aria-label="Close zoom view"
            >
              <CloseIcon />
            </button>

            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={{ duration: 0.3, ease: "easeOut" }}
              className="relative h-full w-full max-w-6xl overflow-hidden"
            >
              <Image
                src={activeImage.src}
                alt={activeImage.alt ?? ""}
                fill
                className="object-contain"
                sizes="100vw"
                priority
              />
            </motion.div>
            
            {/* Caption in Modal */}
            <div className="absolute bottom-8 left-0 w-full text-center text-white/60 font-sans text-xs uppercase tracking-[0.2em]">
              {activeImage.alt || "Detail View"}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}