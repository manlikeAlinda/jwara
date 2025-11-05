// src/app/shop/[id]/not-found.tsx
import Link from "next/link";

export default function NotFound() {
  return (
    <section className="container-6xl py-16 text-center">
      <h1 className="font-serif text-4xl">Product not found</h1>
      <p className="mt-3 text-muted">The item you’re looking for doesn’t exist or may have moved.</p>
      <div className="mt-6">
        <Link href="/shop" className="btn btn--ghost">Back to Shop</Link>
      </div>
    </section>
  );
}
