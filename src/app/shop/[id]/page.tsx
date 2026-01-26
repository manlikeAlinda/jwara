// src/app/shop/[id]/page.tsx
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import ProductGallery from "@/components/ProductGallery"; // Use the new one above
import StickyATCBar from "@/components/StickyATCBar";
import { ProductPurchasePanel } from "@/components/ProductPurchasePanel";
import {
  getStorefrontProductById,
  type StorefrontProductDetail,
} from "@/modules/catalog/storefrontProductService";

/* -------------------------------------------------------------------------- */
/* DESIGN TOKENS                                                              */
/* -------------------------------------------------------------------------- */

const BG_MAIN = "bg-[#F9F7F2]"; // Raw Silk
const TEXT_PRIMARY = "text-[#2D2A26]"; // Deep Loam
const TEXT_SECONDARY = "text-[#5C5A55]"; // Weathered Stone
const TEXT_ACCENT = "text-[#C05621]"; // Burnished Terracotta
const BORDER_STRUCTURAL = "border-[#2D2A26]/10";

const FALLBACK_IMAGE = "/placeholder-product.jpg";

/* -------------------------------------------------------------------------- */
/* UTILITIES                                                                  */
/* -------------------------------------------------------------------------- */

type PageProduct = StorefrontProductDetail & { sku?: string | null };
type Img = { src: string; alt?: string };

function formatPriceUgx(amount: number): string {
  return new Intl.NumberFormat("en-UG", {
    style: "currency",
    currency: "UGX",
    maximumFractionDigits: 0,
  }).format(amount);
}

/* -------------------------------------------------------------------------- */
/* PAGE COMPONENT                                                             */
/* -------------------------------------------------------------------------- */

export default async function ProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const detail = await getStorefrontProductById(id);

  if (!detail) return notFound();

  const product: PageProduct = { ...detail, sku: detail.id };
  const priceText = formatPriceUgx(product.priceUgx);

  const rawImages = [
    product.heroImage,
    ...(product.galleryImages ?? []),
  ].filter((url): url is string => !!url);

  // Deduplicate images (in case hero image is also in gallery list)
  const gallerySources = Array.from(new Set(rawImages));

  if (gallerySources.length === 0) {
    gallerySources.push(FALLBACK_IMAGE);
  }



  const images: Img[] = gallerySources.map((src) => ({
    src,
    alt: product.title,
  }));

  const sizes = ["XS", "S", "M", "L", "XL"];
  const createdAt = product.createdAt ?? new Date().toISOString();
  const byline = product.byline ?? "Designed in Uganda. Crafted for everyday confidence.";

  // SEO JSON-LD (omitted for brevity, keep your existing code)

  const related: PageProduct[] = []; // Placeholder

  return (
    <main className={`min-h-screen ${BG_MAIN} pb-20 pt-8 md:pb-32 md:pt-12`}>
      <div className="mx-auto max-w-screen-xl px-6 md:px-12">

        {/* BREADCRUMBS: Minimalist & Structural */}
        <nav className={`mb-10 flex items-center gap-3 text-[10px] uppercase tracking-[0.2em] ${TEXT_SECONDARY}`}>
          <Link href="/" className={`hover:${TEXT_ACCENT} transition-colors`}>Home</Link>
          <span className="text-[#C05621] opacity-50">/</span>
          <Link href="/shop" className={`hover:${TEXT_ACCENT} transition-colors`}>Archive</Link>
          <span className="text-[#C05621] opacity-50">/</span>
          <span className={`${TEXT_PRIMARY} font-medium`}>{product.title}</span>
        </nav>

        {/* MAIN LAYOUT: No Padding on Left Column */}
        <section className="grid gap-12 lg:grid-cols-[1.2fr_1fr] lg:gap-24">

          {/* LEFT: The Gallery (Full Bleed) */}
          {/* We removed the 'p-3 bg-white' wrapper. The gallery now owns its space. */}
          <div className="w-full">
            <ProductGallery
              images={images}
              priority={true}
              objectPosition="50% 50%"
            />
          </div>

          {/* RIGHT: The Dossier */}
          <article className="flex flex-col pt-2">
            <header className={`mb-8 border-b ${BORDER_STRUCTURAL} pb-6`}>
              <span className={`mb-4 inline-block text-[10px] font-bold uppercase tracking-[0.25em] ${TEXT_ACCENT}`}>
                Studio Collection
              </span>

              {/* High-Contrast Editorial Serif */}
              <h1 className={`font-serif text-4xl md:text-5xl lg:text-6xl leading-[0.95] tracking-tight ${TEXT_PRIMARY}`}>
                {product.title}
              </h1>

              <div className="mt-6 flex items-baseline justify-between">
                <p className={`text-2xl font-medium ${TEXT_PRIMARY}`}>{priceText}</p>
                <span className="flex items-center gap-2 text-[10px] uppercase tracking-widest text-[#C05621]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#C05621]" />
                  In Stock
                </span>
              </div>
            </header>

            <section className="mb-10 space-y-4">
              <p className={`text-base leading-relaxed font-light ${TEXT_PRIMARY} md:text-lg opacity-90`}>
                {byline}
              </p>
              <p className={`text-[10px] uppercase tracking-widest ${TEXT_SECONDARY} opacity-60`}>
                Entered Archive: <time dateTime={createdAt}>{new Date(createdAt).toLocaleDateString("en-GB")}</time>
              </p>
            </section>

            {/* Purchase Panel */}
            <div className="mb-10">
              <ProductPurchasePanel
                productId={product.id}
                title={product.title}
                priceUgx={product.priceUgx}
                heroImage={product.heroImage}
                sku={product.sku}
                sizes={sizes}
              />
            </div>

            {/* The Ledger (Accordions) */}
            <div className={`border-t ${BORDER_STRUCTURAL}`}>
              {product.careMaterials && (
                <Accordion title="Materials & Craftsmanship">
                  <div className={`prose prose-stone prose-sm max-w-none ${TEXT_SECONDARY}`} dangerouslySetInnerHTML={{ __html: product.careMaterials }} />
                </Accordion>
              )}
              {product.shippingInformation && (
                <Accordion title="Acquisition & Dispatch">
                  <div className={`prose prose-stone prose-sm max-w-none ${TEXT_SECONDARY}`} dangerouslySetInnerHTML={{ __html: product.shippingInformation }} />
                </Accordion>
              )}
            </div>
          </article>
        </section>

        {/* RELATED ITEMS (Simplified for brevity) */}
        {related.length > 0 && (
          // ... related items code (keep as is, ensuring images are also full bleed/sharp)
          <></>
        )}
      </div>

      <StickyATCBar title={product.title} priceText={priceText} />
    </main>
  );
}

// Helper for Accordion (Keep consistent with Sharp styling)
function Accordion({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <details className={`group border-b ${BORDER_STRUCTURAL}`}>
      <summary className="flex cursor-pointer items-center justify-between py-5 outline-none transition-colors hover:text-[#C05621]">
        <span className={`text-xs font-bold uppercase tracking-[0.15em] ${TEXT_PRIMARY} group-hover:text-[#C05621]`}>
          {title}
        </span>
        {/* Plus/Minus Icon */}
        <div className={`relative flex h-3 w-3 items-center justify-center ${TEXT_PRIMARY} group-hover:text-[#C05621]`}>
          <span className="absolute h-[1px] w-full bg-current" />
          <span className="absolute h-full w-[1px] bg-current transition-transform duration-300 group-open:rotate-90 group-open:opacity-0" />
        </div>
      </summary>
      <div className="pb-6 pt-2 animate-in slide-in-from-top-2 fade-in duration-300">
        {children}
      </div>
    </details>
  );
}