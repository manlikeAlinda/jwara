// src/components/layout/Header.tsx
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";

import { useCart } from "@/components/cart/CartProvider";

/* =============================================================================
   Design Assets (Icons & Patterns)
   ========================================================================== */

const BogolanDivider = ({ className }: { className?: string }) => (
  <svg className={className} width="100%" height="1" aria-hidden="true">
    <line
      x1="0"
      y1="0.5"
      x2="100%"
      y2="0.5"
      stroke="currentColor"
      strokeDasharray="1 4"
      strokeWidth="1"
    />
  </svg>
);

const Icons = {
  Cart: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M8 21C9.10457 21 10 20.1046 10 19C10 17.8954 9.10457 17 8 17C6.89543 17 6 17.8954 6 19C6 20.1046 6.89543 21 8 21Z" />
      <path d="M19 21C20.1046 21 21 20.1046 21 19C21 17.8954 20.1046 17 19 17C17.8954 17 17 17.8954 17 19C17 20.1046 17.8954 21 19 21Z" />
      <path d="M2.05005 2.05005H5.05005L7.16005 12.62C7.23561 13.0003 7.44317 13.3387 7.74914 13.5809C8.05511 13.8231 8.44171 13.9551 8.83005 13.95H19.43C19.8065 13.9546 20.1828 13.8306 20.4868 13.5978C20.7907 13.365 21.0008 13.0396 21.076 12.66L22.05 7.05005H6.05005" />
    </svg>
  ),
  User: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M12 2C7.58172 2 4 5.58172 4 10C4 14.4183 7.58172 18 12 18C16.4183 18 20 14.4183 20 10C20 5.58172 16.4183 2 12 2Z" />
      <path d="M4 22C4 19 7 17 12 17C17 17 20 19 20 22" />
    </svg>
  ),
  Menu: () => (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <line x1="3" y1="6" x2="21" y2="6" />
      <line x1="3" y1="12" x2="15" y2="12" />
      <line x1="3" y1="18" x2="18" y2="18" />
    </svg>
  ),
  Close: () => (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  ),
  Chevron: ({ className }: { className?: string }) => (
    <svg className={className} width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M6 9L12 15L18 9" />
    </svg>
  ),
};

/* =============================================================================
   Types & Navigation Data
   ========================================================================== */

type LeafItem = { href: string; label: string; prefetch?: boolean };
type ParentItem = { key: string; label: string; children: readonly LeafItem[] };
type NavItem = LeafItem | ParentItem;

function isParent(x: NavItem): x is ParentItem {
  return (x as ParentItem).hasOwnProperty("children");
}

type AuthUser = {
  name?: string | null;
  email?: string | null;
  roles?: string[];
};

const NAV: readonly NavItem[] = [
  { href: "/", label: "Home", prefetch: false },
  { href: "/about", label: "Our Heritage", prefetch: false },
  { href: "/shop", label: "Shop", prefetch: true },
  { href: "/admin/dashboard", label: "Dashboard", prefetch: false },
  {
    key: "shop_management",
    label: "Management",
    children: [
      { href: "/admin/orders", label: "Orders", prefetch: false },
      { href: "/admin/products", label: "Catalog", prefetch: false },
    ] as const,
  },
  {
    key: "financials",
    label: "Ledger",
    children: [
      { href: "/admin/expenses", label: "Expenses", prefetch: false },
      { href: "/admin/profit-loss", label: "P&L Statement", prefetch: false },
    ] as const,
  },
] as const;

/* =============================================================================
   Utilities
   ========================================================================== */

function cx(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(" ");
}

function useOutsideClick<T extends HTMLElement>(
  ref: React.RefObject<T | null>,
  onOutside: () => void,
  enabled: boolean
) {
  useEffect(() => {
    if (!enabled) return;
    function handle(e: MouseEvent) {
      const el = ref.current;
      if (el && !el.contains(e.target as Node)) onOutside();
    }
    document.addEventListener("mousedown", handle);
    return () => document.removeEventListener("mousedown", handle);
  }, [enabled, onOutside, ref]);
}

/* =============================================================================
   Cart Button
   ========================================================================== */

function CartButton() {
  const { items } = useCart();
  const itemCount = useMemo(
    () => items.reduce((sum: number, item: { quantity?: number }) => sum + (item.quantity ?? 0), 0),
    [items]
  );

  return (
    <Link
      href="/cart"
      className="group relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-stone-200 bg-stone-50 text-stone-600 transition-all hover:border-amber-700/50 hover:text-amber-800"
      aria-label={itemCount > 0 ? `Cart with ${itemCount} items` : "Cart"}
      prefetch={false}
    >
      <Icons.Cart />
      {itemCount > 0 && (
        <span className="absolute -right-0.5 -top-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-700 px-1 text-[9px] font-bold text-white shadow-sm">
          {itemCount}
        </span>
      )}
    </Link>
  );
}

/* =============================================================================
   Header Component
   ========================================================================== */

type HeaderProps = { userName?: string | null };

function HeaderImpl({ userName }: HeaderProps) {
  const pathname = usePathname();
  const { data: session } = useSession();
  const authUser = (session?.user ?? null) as AuthUser | null;

  const isAdmin = Array.isArray(authUser?.roles) && authUser.roles.includes("Administrator");
  const displayName = (authUser?.name || authUser?.email || userName || "Guest").trim();

  /* Role-aware navigation */
  const filteredNAV = useMemo(() => {
    const PUBLIC_HIDE_IF_ADMIN = new Set(["/", "/shop", "/about"]);
    return NAV.filter((item) => {
      const isAdminSection =
        (!isParent(item) && item.href.startsWith("/admin")) ||
        (isParent(item) && ["shop_management", "financials"].includes(item.key));
      if (isAdmin) {
        if (!isParent(item) && PUBLIC_HIDE_IF_ADMIN.has(item.href)) return false;
        return true;
      }
      if (isAdminSection) return false;
      return true;
    });
  }, [isAdmin]);

  /* State */
  const [openMobile, setOpenMobile] = useState(false);
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [openAccordions, setOpenAccordions] = useState<Set<string>>(() => new Set());
  const [openAccount, setOpenAccount] = useState(false);

  const isExactActive = useCallback((href: string) => pathname === href, [pathname]);
  const isAdminActive = useMemo(() => pathname === "/admin" || pathname.startsWith("/admin/"), [pathname]);
  const groupIsActive = useCallback((children: readonly LeafItem[]) => children.some((c) => pathname.startsWith(c.href)), [pathname]);

  /* Refs */
  const itemRefs = useRef<Record<string, { li: HTMLLIElement | null; btn: HTMLButtonElement | null; menu: HTMLUListElement | null; anchors: Array<HTMLAnchorElement | null> }>>({});
  const ensureParentRef = useCallback((key: string) => {
    if (!itemRefs.current[key]) itemRefs.current[key] = { li: null, btn: null, menu: null, anchors: [] };
  }, []);

  const setLiRef = useCallback((key: string) => (el: HTMLLIElement | null): void => { ensureParentRef(key); itemRefs.current[key].li = el; }, [ensureParentRef]);
  const setBtnRef = useCallback((key: string) => (el: HTMLButtonElement | null): void => { ensureParentRef(key); itemRefs.current[key].btn = el; }, [ensureParentRef]);
  const setMenuRef = useCallback((key: string) => (el: HTMLUListElement | null): void => { ensureParentRef(key); itemRefs.current[key].menu = el; }, [ensureParentRef]);
  const setAnchorRef = useCallback((key: string, index: number) => (el: HTMLAnchorElement | null): void => { ensureParentRef(key); itemRefs.current[key].anchors[index] = el; }, [ensureParentRef]);

  /* Hover Controls */
  const HOVER_CLOSE_DELAY = 250;
  const hoverTimeoutRef = useRef<number | null>(null);
  const clearHoverTimeout = useCallback(() => {
    if (hoverTimeoutRef.current !== null) {
      window.clearTimeout(hoverTimeoutRef.current);
      hoverTimeoutRef.current = null;
    }
  }, []);
  const scheduleClose = useCallback((): void => {
    clearHoverTimeout();
    hoverTimeoutRef.current = window.setTimeout(() => {
      setOpenMenu(null);
      hoverTimeoutRef.current = null;
    }, HOVER_CLOSE_DELAY) as unknown as number;
  }, [clearHoverTimeout]);
  const openNow = useCallback((key: string): void => {
    clearHoverTimeout();
    setOpenMenu(key);
  }, [clearHoverTimeout]);

  /* Keyboard Nav */
  const onMenuKeyDown = useCallback((key: string) => (e: KeyboardEvent<HTMLButtonElement | HTMLUListElement>) => {
      const refs = itemRefs.current[key];
      if (!refs) return;
      const items = (refs.anchors ?? []).filter(Boolean) as HTMLAnchorElement[];
      if (e.key === "Escape") { e.preventDefault(); setOpenMenu(null); refs.btn?.focus(); return; }
      if (e.key === "ArrowDown") {
        e.preventDefault();
        if (openMenu !== key) { openNow(key); requestAnimationFrame(() => items[0]?.focus()); } 
        else { const i = items.findIndex((el) => el === document.activeElement); const next = items[(i + 1 + items.length) % items.length]; next?.focus(); }
        return;
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        if (openMenu !== key) { openNow(key); requestAnimationFrame(() => items[items.length - 1]?.focus()); } 
        else { const i = items.findIndex((el) => el === document.activeElement); const prev = items[(i - 1 + items.length) % items.length]; prev?.focus(); }
        return;
      }
      if (e.key === "Tab" && openMenu === key) { setOpenMenu(null); }
    }, [openMenu, openNow]);

  /* Mobile helpers */
  const toggleAccordion = useCallback((key: string) => {
    setOpenAccordions((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key); else next.add(key);
      return next;
    });
  }, []);

  /* Account dropdown */
  const accountRef = useRef<HTMLDivElement | null>(null);
  const onAccountKeyDown = useCallback((e: KeyboardEvent<HTMLButtonElement | HTMLUListElement>) => {
    if (e.key === "Escape") { e.preventDefault(); setOpenAccount(false); return; }
    if (e.currentTarget instanceof HTMLButtonElement && e.key === "ArrowDown") {
      e.preventDefault();
      const first = accountRef.current?.querySelector<HTMLAnchorElement>('a[role="menuitem"]');
      first?.focus();
    }
  }, []);

  /* Outside Click */
  const openLiRef = useRef<HTMLLIElement | null>(null);
  useEffect(() => { openLiRef.current = openMenu ? itemRefs.current[openMenu]?.li ?? null : null; }, [openMenu]);
  useOutsideClick(openLiRef, () => setOpenMenu(null), !!openMenu);
  useOutsideClick(accountRef, () => setOpenAccount(false), openAccount);

  return (
    // FIXED: Added z-50 to the header container so it sits above page content
    <header className="relative z-50 w-full bg-stone-50 text-stone-900 shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
      <div className="absolute top-0 left-0 w-full h-0.5 bg-gradient-to-r from-stone-50 via-amber-700 to-stone-50 opacity-60" />

      <div className="container-6xl relative flex items-center justify-between py-5 lg:py-6 px-4 lg:px-0">
        <Link href="/" className="group flex items-center gap-2" prefetch={false}>
           <div className="h-8 w-8 bg-stone-900 text-stone-50 flex items-center justify-center rounded-sm transition-transform group-hover:rotate-45">
              <span className="font-serif text-xl font-bold italic">J</span>
           </div>
          <span className="font-serif text-2xl lg:text-3xl font-bold tracking-tight text-stone-900">
            Jwara
          </span>
        </Link>

        {/* Desktop nav */}
        <nav aria-label="Primary" className="hidden md:block">
          <ul className="flex items-center gap-8 lg:gap-10">
            {filteredNAV.map((item) =>
              isParent(item) ? (
                <li
                  key={item.key}
                  ref={setLiRef(item.key)}
                  className="relative h-full py-2"
                  onMouseEnter={() => openNow(item.key)}
                  onMouseLeave={scheduleClose}
                  onFocus={() => openNow(item.key)}
                  onBlur={(e) => {
                    const li = itemRefs.current[item.key]?.li;
                    if (li && !li.contains(e.relatedTarget as Node)) scheduleClose();
                  }}
                >
                  <button
                    ref={setBtnRef(item.key)}
                    type="button"
                    className={cx(
                      "nav-link inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.15em] transition-all",
                      groupIsActive(item.children) ? "text-amber-700" : "text-stone-500 hover:text-stone-900"
                    )}
                    aria-haspopup="menu"
                    aria-expanded={openMenu === item.key}
                    aria-controls={`${item.key}-menu`}
                    onClick={() => {
                      if (openMenu === item.key) scheduleClose();
                      else openNow(item.key);
                    }}
                    onKeyDown={onMenuKeyDown(item.key)}
                  >
                    {item.label}
                    <Icons.Chevron className={cx("transition-transform duration-300", openMenu === item.key ? "rotate-180 text-amber-700" : "rotate-0 text-stone-400")} />
                  </button>

                  <div aria-hidden="true" className={cx("absolute left-0 right-0 top-full h-4", openMenu === item.key ? "block" : "hidden")} onMouseEnter={clearHoverTimeout} />

                  <ul
                    id={`${item.key}-menu`}
                    ref={setMenuRef(item.key)}
                    role="menu"
                    aria-label={`${item.label} submenu`}
                    tabIndex={-1}
                    // FIXED: Added z-50 to the dropdown menu
                    className={cx(
                      "absolute left-1/2 -translate-x-1/2 mt-2 min-w-[220px] rounded-sm border border-stone-200 bg-stone-50/95 p-2 shadow-xl backdrop-blur-md transition-all duration-300 origin-top z-50",
                      openMenu === item.key
                        ? "pointer-events-auto scale-100 opacity-100"
                        : "pointer-events-none scale-95 opacity-0"
                    )}
                    onKeyDown={onMenuKeyDown(item.key)}
                    onMouseEnter={clearHoverTimeout}
                    onMouseLeave={scheduleClose}
                  >
                    <div className="absolute inset-0 -z-10 bg-[url('/noise.png')] opacity-10" />
                    
                    {item.children.map((child, i) => (
                      <li key={child.href} role="none">
                        <Link
                          ref={setAnchorRef(item.key, i)}
                          role="menuitem"
                          href={child.href}
                          className={cx(
                            "group flex items-center justify-between rounded-sm px-4 py-3 text-xs uppercase tracking-widest transition-colors",
                            isExactActive(child.href) ? "bg-stone-100 text-amber-700 font-bold" : "text-stone-600 hover:bg-stone-100 hover:text-stone-900"
                          )}
                          aria-current={isExactActive(child.href) ? "page" : undefined}
                          prefetch={child.prefetch ?? false}
                          onClick={() => setOpenMenu(null)}
                          onFocus={clearHoverTimeout}
                          onBlur={(e) => {
                            const li = itemRefs.current[item.key]?.li;
                            if (li && !li.contains(e.relatedTarget as Node)) scheduleClose();
                          }}
                        >
                          {child.label}
                          <span className={cx("h-1 w-1 rounded-full bg-amber-700 transition-opacity", isExactActive(child.href) ? "opacity-100" : "opacity-0 group-hover:opacity-50")} />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </li>
              ) : (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={cx(
                      "nav-link relative text-xs font-medium uppercase tracking-[0.15em] transition-colors",
                      (item.href.startsWith("/admin") ? isAdminActive : isExactActive(item.href))
                        ? "text-stone-900 after:absolute after:-bottom-2 after:left-0 after:h-px after:w-full after:bg-amber-700"
                        : "text-stone-500 hover:text-stone-900 after:absolute after:-bottom-2 after:left-0 after:h-px after:w-0 after:bg-stone-300 after:transition-all hover:after:w-full"
                    )}
                    aria-current={(item.href.startsWith("/admin") ? isAdminActive : isExactActive(item.href)) ? "page" : undefined}
                    prefetch={item.prefetch ?? false}
                  >
                    {item.label}
                  </Link>
                </li>
              )
            )}
          </ul>
        </nav>

        {/* Right tools */}
        <div className="flex items-center gap-4 lg:gap-6" aria-label="User">
          <div ref={accountRef} className="relative flex items-center">
            <button
              type="button"
              className="group inline-flex items-center gap-2 rounded-full p-1 text-stone-600 transition-colors hover:text-stone-900"
              aria-label={displayName === "Guest" ? "Account (Guest)" : `Account: ${displayName}`}
              aria-haspopup="menu"
              aria-expanded={openAccount}
              aria-controls="account-menu"
              title="Account"
              onClick={() => setOpenAccount((v) => !v)}
              onKeyDown={onAccountKeyDown}
            >
              <div className="h-9 w-9 flex items-center justify-center rounded-full border border-stone-200 bg-stone-50 group-hover:border-amber-700/30">
                 <Icons.User />
              </div>
              <span className="hidden sm:block max-w-[12ch] truncate text-xs uppercase tracking-wider font-medium">
                 {displayName.split(' ')[0]}
              </span>
            </button>

            <ul
              id="account-menu"
              role="menu"
              aria-label="Account menu"
              tabIndex={-1}
              // FIXED: Added z-50 to account dropdown
              className={cx(
                "absolute right-0 top-full mt-4 w-56 rounded-sm border border-stone-200 bg-stone-50/95 p-2 shadow-xl backdrop-blur-md transition-all duration-200 origin-top-right z-50",
                openAccount
                  ? "pointer-events-auto scale-100 opacity-100"
                  : "pointer-events-none scale-95 opacity-0"
              )}
              onKeyDown={(e) => {
                if (e.key === "Escape") { e.preventDefault(); setOpenAccount(false); }
              }}
            >
              <li className="px-4 py-2 text-[10px] uppercase tracking-widest text-stone-400 border-b border-stone-100 mb-1">
                 My Jwara
              </li>
              {session ? (
                <>
                  <li role="none">
                    <Link role="menuitem" href="/account" className="block rounded-sm px-4 py-2 text-sm text-stone-600 hover:bg-stone-100 hover:text-stone-900" onClick={() => setOpenAccount(false)} prefetch={true}>
                      Profile
                    </Link>
                  </li>
                  {isAdmin && (
                    <li role="none">
                      <Link role="menuitem" href="/admin/dashboard" className="block rounded-sm px-4 py-2 text-sm text-stone-600 hover:bg-stone-100 hover:text-stone-900" onClick={() => setOpenAccount(false)} prefetch={false}>
                        Admin Console
                      </Link>
                    </li>
                  )}
                  <li role="none">
                    <button type="button" role="menuitem" className="w-full text-left rounded-sm px-4 py-2 text-sm text-red-800/80 hover:bg-stone-100" onClick={() => { setOpenAccount(false); signOut({ callbackUrl: "/" }); }}>
                      Sign out
                    </button>
                  </li>
                </>
              ) : (
                <>
                  <li role="none">
                    <Link role="menuitem" href="/login" className="block rounded-sm px-4 py-2 text-sm text-stone-600 hover:bg-stone-100" onClick={() => setOpenAccount(false)} prefetch={true}>
                      Sign in
                    </Link>
                  </li>
                  <li role="none">
                    <Link role="menuitem" href="/register" className="block rounded-sm px-4 py-2 text-sm text-stone-600 hover:bg-stone-100" onClick={() => setOpenAccount(false)} prefetch={true}>
                      Sign up
                    </Link>
                  </li>
                </>
              )}
            </ul>
          </div>

          <CartButton />

          <button
            type="button"
            className="inline-flex h-10 w-10 items-center justify-center md:hidden text-stone-900"
            aria-label="Toggle menu"
            aria-controls="primary-mobile"
            aria-expanded={openMobile}
            onClick={() => setOpenMobile((v) => !v)}
          >
            {openMobile ? <Icons.Close /> : <Icons.Menu />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      <div
        id="primary-mobile"
        // FIXED: Ensured z-40 or higher for mobile overlay
        className={cx(
            "md:hidden fixed inset-0 z-40 bg-stone-900/20 backdrop-blur-sm transition-opacity duration-300",
            openMobile ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        )}
        onClick={(e) => {
            if(e.target === e.currentTarget) setOpenMobile(false);
        }}
      >
        <div className={cx(
            "absolute right-0 top-0 h-full w-[300px] bg-stone-50 shadow-2xl transition-transform duration-300 ease-out border-l border-stone-200",
            openMobile ? "translate-x-0" : "translate-x-full"
        )}>
            <div className="flex items-center justify-between px-6 py-6 border-b border-stone-200">
                <span className="font-serif text-2xl font-bold">Jwara</span>
                <button onClick={() => setOpenMobile(false)} className="p-2 text-stone-500 hover:text-stone-900">
                    <Icons.Close />
                </button>
            </div>

          <nav aria-label="Primary mobile" className="px-2 py-4 h-[calc(100%-80px)] overflow-y-auto">
            <ul className="space-y-1">
              {filteredNAV.map((item) =>
                isParent(item) ? (
                  <li key={`m-${item.key}`} className="border-b border-stone-100">
                    <button
                      type="button"
                      className={cx(
                        "flex w-full items-center justify-between px-6 py-4 text-sm uppercase tracking-widest transition-colors",
                        groupIsActive(item.children) ? "text-amber-700 font-bold" : "text-stone-600"
                      )}
                      aria-haspopup="true"
                      aria-expanded={openAccordions.has(item.key)}
                      aria-controls={`mobile-${item.key}`}
                      onClick={() => toggleAccordion(item.key)}
                    >
                      {item.label}
                      <Icons.Chevron className={cx("transition-transform duration-200", openAccordions.has(item.key) ? "rotate-180" : "rotate-0")} />
                    </button>
                    <ul
                      id={`mobile-${item.key}`}
                      className={cx(
                        "overflow-hidden bg-stone-100/50 transition-[max-height,opacity] duration-300 ease-in-out",
                        openAccordions.has(item.key) ? "max-h-96 opacity-100" : "max-h-0 opacity-0"
                      )}
                    >
                      {item.children.map((child) => (
                        <li key={child.href}>
                          <Link
                            href={child.href}
                            className={cx(
                              "block px-8 py-3 text-xs uppercase tracking-wider border-l-2",
                              isExactActive(child.href) ? "border-amber-700 text-stone-900 font-bold" : "border-transparent text-stone-500 hover:text-stone-900"
                            )}
                            aria-current={isExactActive(child.href) ? "page" : undefined}
                            onClick={() => { setOpenMobile(false); setOpenAccordions(new Set()); }}
                            prefetch={child.prefetch ?? false}
                          >
                            {child.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </li>
                ) : (
                  <li key={`m-${item.href}`} className="border-b border-stone-100">
                    <Link
                      href={item.href}
                      className={cx(
                        "block px-6 py-4 text-sm uppercase tracking-widest",
                        (item.href.startsWith("/admin") ? isAdminActive : isExactActive(item.href)) ? "text-amber-700 font-bold" : "text-stone-600 hover:text-stone-900"
                      )}
                      aria-current={(item.href.startsWith("/admin") ? isAdminActive : isExactActive(item.href)) ? "page" : undefined}
                      onClick={() => setOpenMobile(false)}
                      prefetch={item.prefetch ?? false}
                    >
                      {item.label}
                    </Link>
                  </li>
                )
              )}
              <li className="pt-8 px-6">
                 <BogolanDivider className="text-stone-300 mb-6" />
                 {session ? (
                    <div className="space-y-4">
                        <p className="text-xs uppercase tracking-widest text-stone-400">Signed in as</p>
                        <p className="font-serif text-lg text-stone-900">{displayName}</p>
                        <Link href="/account" className="block w-full rounded-sm bg-stone-200 py-3 text-center text-xs font-bold uppercase tracking-widest text-stone-700" onClick={() => setOpenMobile(false)}>
                            Manage Account
                        </Link>
                         <button type="button" className="block w-full rounded-sm border border-stone-300 py-3 text-center text-xs font-bold uppercase tracking-widest text-stone-500" onClick={() => { setOpenMobile(false); signOut({ callbackUrl: "/" }); }}>
                          Sign out
                        </button>
                    </div>
                 ) : (
                    <div className="grid grid-cols-2 gap-4">
                         <Link href="/login" className="flex items-center justify-center rounded-sm border border-stone-300 py-3 text-xs font-bold uppercase tracking-widest text-stone-700" onClick={() => setOpenMobile(false)}>
                            Sign In
                        </Link>
                        <Link href="/register" className="flex items-center justify-center rounded-sm bg-stone-900 py-3 text-xs font-bold uppercase tracking-widest text-white" onClick={() => setOpenMobile(false)}>
                            Register
                        </Link>
                    </div>
                 )}
              </li>
            </ul>
          </nav>
        </div>
      </div>
    </header>
  );
}

const Header = memo(HeaderImpl);
export default Header;