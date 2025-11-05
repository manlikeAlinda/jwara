import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { use } from "react";
import ProductGallery from "@/components/ProductGallery";
import VariantGroup from "@/components/VariantGroup";
import QuantityStepper from "@/components/QuantityStepper";
import StickyATCBar from "@/components/StickyATCBar";
import { PRODUCTS, type Product } from "@/lib/products";
import PurchaseForm from "@/components/PurchaseForm";
import SizeChartButton from "@/components/SizeChartButton"; // client component

type ExtendedProduct = Product & {
  imgs?: string[];
  colors?: string[];
  sizes?: string[];
  createdAt?: string;
  byline?: string;
};

function findProduct(id: string): ExtendedProduct | undefined {
  const p = PRODUCTS.find((x: Product) => String(x.id) === id);
  return p ? (p as ExtendedProduct) : undefined;
}

function formatPrice(price: Product["price"]): string {
  if (typeof price === "number") return `USH ${(price as number).toLocaleString()}`;
  if (typeof price === "string") return price;
  return "USH 0";
}
function parsePrice(price: Product["price"]): number {
  if (typeof price === "number") return price;
  if (typeof price === "string") {
    const n = Number(price.replace(/[^\d.]/g, ""));
    return Number.isFinite(n) ? n : 0;
  }
  return 0;
}

function getRelatedProducts(current: ExtendedProduct): ExtendedProduct[] {
  return PRODUCTS
    .filter((other: Product) => {
      if (other.id === current.id) return false;
      const common = (other.cats ?? []).filter((c) => current.cats?.includes(c));
      return common.length > 0;
    })
    .map((p: Product) => ({
      p: p as ExtendedProduct,
      overlap: (p.cats ?? []).filter((c) => current.cats?.includes(c)).length,
    }))
    .sort((a, b) => b.overlap - a.overlap)
    .slice(0, 6)
    .map(({ p }) => p);
}

export default function ProductPage({
  params,
}: {
  params: Promise<{ id: string }>; // Next 15: params is a Promise
}) {
  const { id } = use(params);                  // ✅ unwrap the whole params object
  const product = findProduct(id);
  if (!product) return notFound();

  const images =
    product.imgs?.map((src) => ({ src, alt: product.title })) ??
    [{ src: product.img, alt: product.title }];

  const colors = product.colors ?? ["Gold", "Indigo", "Emerald"];
  const sizes  = product.sizes  ?? ["XS", "S", "M", "L", "XL"];

  const priceText   = formatPrice(product.price);
  const priceNumber = parsePrice(product.price);
  const createdAt   = product.createdAt ?? new Date().toISOString();
  const byline      = product.byline ?? "Designed in Uganda. Crafted for everyday confidence.";

  const jsonLd = {
    "@context": "https://schema.org/",
    "@type": "Product",
    name: product.title,
    image: images.map((i) => i.src),
    description: byline,
    sku: product.id,
    brand: { "@type": "Brand", name: "Jwara Fashions Uganda" },
    offers: {
      "@type": "Offer",
      availability: "https://schema.org/InStock",
      priceCurrency: "UGX",
      price: priceNumber,
      url: `https://example.com/shop/${product.id}`,
      priceValidUntil: new Date(Date.now() + 1000 * 60 * 60 * 24 * 60).toISOString(),
    },
  };

  const related = getRelatedProducts(product);

  return (
    <main className="container-6xl py-8" itemScope itemType="https://schema.org/Product">
      {/* Breadcrumbs */}
      <nav aria-label="Breadcrumb" className="mb-5 text-sm text-muted">
        <ol className="flex items-center gap-1">
          <li><Link className="underline hover:no-underline" href="/shop">Shop</Link></li>
          <li aria-hidden>›</li>
          <li aria-current="page" className="text-gray-900">{product.title}</li>
        </ol>
      </nav>

      {/* Grid */}
      <section className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_min(540px,38vw)]">
        <article className="space-y-3" aria-label="Product media">
          <ProductGallery images={images} priority objectPosition="50% 18%" />
        </article>

        {/* Purchase column */}
        <aside className="md:sticky md:top-24 h-fit">
          <h1 itemProp="name" className="font-serif text-[clamp(28px,3.5vw,44px)] leading-tight">
            {product.title}
          </h1>

          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-muted">
            <p className="text-2xl font-serif font-bold text-gray-900" itemProp="offers" itemScope itemType="https://schema.org/Offer">
              <span itemProp="priceCurrency" content="UGX" className="sr-only">UGX</span>
              <data itemProp="price" value={priceNumber}>{priceText}</data>
            </p>

            {product.prime && (
              <span className="chip chip--prime">
                <svg width="12" height="12" aria-hidden="true"><use href="#icon-star" /></svg>
                Prime Pick
              </span>
            )}
            <span aria-hidden className="text-gray-300">•</span><span>Free returns</span>
            <span aria-hidden className="text-gray-300">•</span><span>Ships in 2–5 days</span>
          </div>

          <div className="mt-5 rounded-2xl border border-[var(--border)] bg-white/80 p-5 shadow-soft backdrop-blur">
            {/* Size */}
            <div className="mb-2 flex items-center justify-between">
              <span className="font-medium">Size</span>
              <div className="flex items-center gap-2">
                <a className="text-sm text-gray-600 underline-offset-2 hover:underline" href="/size-guide">Size guide</a>
                <SizeChartButton /> {/* client modal button */}
              </div>
            </div>
            <VariantGroup id="size" label="" options={sizes} required className="mb-4" />

            {/* Color */}
            <VariantGroup id="color" label="Color" options={colors} required variant="swatch" className="mb-5" />

            {/* Stock */}
            <p className="mb-4 text-sm text-muted">In stock — delivery in 2–5 days</p>

            {/* Qty + CTA */}
            <PurchaseForm className="flex items-stretch gap-3">
              <QuantityStepper id="qty" min={1} max={10} defaultValue={1} />
              <button
                type="submit"
                className="btn btn--gold h-11 flex-1 text-base focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[var(--gold-300)]"
                aria-label={`Add ${product.title} to cart`}
              >
                Add to Cart
              </button>
            </PurchaseForm>

            <p id="variant-error" className="sr-only" aria-live="polite" />
          </div>

          {/* Details */}
          <div className="mt-6 divide-y overflow-hidden rounded-2xl border border-[var(--border)] bg-white/70 backdrop-blur">
            <Accordion title="Product Details">{byline}</Accordion>
            <Accordion title="Care & Materials">Gentle wash, hang dry. Iron low. Made with love.</Accordion>
            <Accordion title="Shipping & Returns">Free 14-day returns. Typical delivery 2–5 business days.</Accordion>
          </div>
        </aside>
      </section>

      {/* Mobile sticky ATC */}
      <StickyATCBar title={product.title} priceText={priceText} />

      {/* SEO */}
      <script type="application/ld+json" itemProp="description"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <meta itemProp="sku" content={String(product.id)} />
      <meta itemProp="releaseDate" content={new Date(createdAt).toISOString()} />

      {/* Related */}
      <section className="mt-14" aria-labelledby="related-title">
        <header className="section-head mb-6">
          <h2 id="related-title" className="font-serif">You might like these</h2>
          <p className="sub">More from similar categories</p>
        </header>

        <ul className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3" aria-label="Related products">
          {related.map((p, i) => (
            <li key={p.id}>
              <article className="product-card card-overlay relative">
                <div className="media">
                  <Image
                    src={p.img}
                    alt={p.title}
                    fill
                    priority={i === 0}
                    className="product-img object-cover"
                    sizes="(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw"
                  />
                </div>

                <div className="badges">
                  <button className="icon-btn" aria-label="Add to wishlist" aria-pressed={false}>
                    <svg width="18" height="18" aria-hidden="true"><use href="#icon-heart" /></svg>
                  </button>
                </div>

                <div className="overlay-panel">
                  <div className="overlay-price">
                    <data value={String(parsePrice(p.price))}>{formatPrice(p.price)}</data>
                  </div>
                  <p className="overlay-title">{p.title}</p>
                  {"byline" in p && (p as ExtendedProduct).byline && (
                    <p className="overlay-byline">{(p as ExtendedProduct).byline}</p>
                  )}
                </div>

                <Link
                  href={`/shop/${p.id}`}
                  className="stretched-link focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold-300)]"
                  aria-label={`${p.title} — view product`}
                />
              </article>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}

function Accordion({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <details>
      <summary className="flex cursor-pointer items-center justify-between p-4 text-[15px] font-semibold">
        {title}
        <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden>
          <path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" />
        </svg>
      </summary>
      <div className="px-4 pb-4 text-[15px] leading-relaxed text-gray-700">{children}</div>
    </details>
  );
}
