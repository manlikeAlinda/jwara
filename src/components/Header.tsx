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

/* =============================================================================
   Types & Data
   ========================================================================== */

type LeafItem = { href: string; label: string; prefetch?: boolean };
type ParentItem = { key: string; label: string; children: readonly LeafItem[] };
type NavItem = LeafItem | ParentItem;

function isParent(x: NavItem): x is ParentItem {
  return (x as ParentItem).children !== undefined;
}

/** Single source of truth for primary navigation. */
const NAV: readonly NavItem[] = [
  { href: "/", label: "Home" },
  { href: "/shop", label: "Shop" },
  { href: "/about", label: "About Us" },
  { href: "/admin/dashboard", label: "Dashboard", prefetch: false },

  // Grouped menus (admin areas)
  {
    key: "shop_management",
    label: "Shop Management",
    children: [
      { href: "/admin/orders", label: "Order Management" },
      { href: "/admin/products", label: "Product Management" },
    ] as const,
  },
  {
    key: "financials",
    label: "Financials",
    children: [
      { href: "/admin/expenses", label: "Expenses" },
      { href: "/admin/profit-loss", label: "Profit & Loss Statement" },
    ] as const,
  },
] as const;

/* =============================================================================
   Utilities
   ========================================================================== */

function cx(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(" ");
}

/** Close a popover when clicking outside a given element. */
function useOutsideClick<T extends HTMLElement>(
  ref: React.RefObject<T | null>,
  onOutside: () => void
) {
  useEffect(() => {
    function handle(e: MouseEvent) {
      const el = ref.current;
      if (el && !el.contains(e.target as Node)) onOutside();
    }
    document.addEventListener("mousedown", handle);
    return () => document.removeEventListener("mousedown", handle);
  }, [onOutside, ref]);
}

/* =============================================================================
   Header
   ========================================================================== */

type HeaderProps = { userName?: string | null };

/**
 * Accessible, responsive site header with shared dropdown behavior for
 * Products, Orders, and Financials. Desktop supports hover/focus with delayed
 * close + hover bridge; keyboard (Up/Down/Tab/Esc). Mobile uses per-group accordion.
 *
 * Auth-aware (NextAuth): shows user name when logged in, hides admin menus
 * for non-admins, and swaps account menu items appropriately.
 */
function HeaderImpl({ userName }: HeaderProps) {
  const pathname = usePathname();

  // ===== Auth/session wiring =====
// in Header.tsx
const { data: session } = useSession();
const authUser = session?.user; // typed AppUser | undefined
const isAdmin = Array.isArray(authUser?.roles) && authUser.roles.includes("Administrator");
const displayName = (authUser?.name || authUser?.email || userName || "Guest").trim();



  // Filter NAV for visibility (hide admin paths if not admin)
// Hide/show items based on role
const filteredNAV = useMemo(() => {
  const PUBLIC_HIDE_IF_ADMIN = new Set(["/", "/shop", "/about"]);

  return NAV.filter((item) => {
    const isAdminSection =
      (!isParent(item) && item.href.startsWith("/admin")) ||
      (isParent(item) && ["shop_management", "financials"].includes(item.key));

    // Admins: hide public top-level links (Home, Shop, About Us)
    if (isAdmin) {
      if (!isParent(item) && PUBLIC_HIDE_IF_ADMIN.has(item.href)) return false;
      return true;
    }

    // Non-admins: hide all admin sections
    if (isAdminSection) return false;
    return true;
  });
}, [isAdmin]);


  /* ------------------------------ State ------------------------------ */
  const [openMobile, setOpenMobile] = useState(false);
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [openAccordions, setOpenAccordions] = useState<Set<string>>(
    () => new Set()
  );
  const [openAccount, setOpenAccount] = useState(false);

  /* ----------------------------- Active state ------------------------ */
  const isExactActive = useCallback(
    (href: string) => pathname === href,
    [pathname]
  );
  const isAdminActive = useMemo(
    () => pathname === "/admin" || pathname.startsWith("/admin/"),
    [pathname]
  );
  const groupIsActive = useCallback(
    (children: readonly LeafItem[]) =>
      children.some((c) => pathname.startsWith(c.href)),
    [pathname]
  );

  /* ----------------------------- Refs map ---------------------------- */
  const itemRefs = useRef<
    Record<
      string,
      {
        li: HTMLLIElement | null;
        btn: HTMLButtonElement | null;
        menu: HTMLUListElement | null;
        anchors: Array<HTMLAnchorElement | null>;
      }
    >
  >({});

  for (const it of filteredNAV) {
    if (isParent(it)) {
      if (!itemRefs.current[it.key]) {
        itemRefs.current[it.key] = {
          li: null,
          btn: null,
          menu: null,
          anchors: [],
        };
      }
      itemRefs.current[it.key].anchors.length = it.children.length;
    }
  }

  const setLiRef = useCallback(
    (key: string) =>
      (el: HTMLLIElement | null): void => {
        if (!itemRefs.current[key]) return;
        itemRefs.current[key].li = el;
      },
    []
  );
  const setBtnRef = useCallback(
    (key: string) =>
      (el: HTMLButtonElement | null): void => {
        if (!itemRefs.current[key]) return;
        itemRefs.current[key].btn = el;
      },
    []
  );
  const setMenuRef = useCallback(
    (key: string) =>
      (el: HTMLUListElement | null): void => {
        if (!itemRefs.current[key]) return;
        itemRefs.current[key].menu = el;
      },
    []
  );
  const setAnchorRef = useCallback(
    (key: string, index: number) =>
      (el: HTMLAnchorElement | null): void => {
        if (!itemRefs.current[key]) return;
        itemRefs.current[key].anchors[index] = el;
      },
    []
  );

  // Outside click for current open desktop menu
  const openLiRef = useRef<HTMLLIElement | null>(null);
  useEffect(() => {
    openLiRef.current = openMenu
      ? itemRefs.current[openMenu]?.li ?? null
      : null;
  }, [openMenu]);
  useOutsideClick(openLiRef, () => setOpenMenu(null));

  /* ----------------------- Hover Delay Controls ---------------------- */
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

  const openNow = useCallback(
    (key: string): void => {
      clearHoverTimeout();
      setOpenMenu(key);
    },
    [clearHoverTimeout]
  );

  /* ----------------------- Desktop: Keyboard Nav --------------------- */
  const onMenuKeyDown = useCallback(
    (key: string) =>
      (e: KeyboardEvent<HTMLButtonElement | HTMLUListElement>) => {
        const refs = itemRefs.current[key];
        const items = (refs?.anchors ?? []).filter(
          Boolean
        ) as HTMLAnchorElement[];
        if (!refs) return;

        if (e.key === "Escape") {
          e.preventDefault();
          setOpenMenu(null);
          refs.btn?.focus();
          return;
        }
        if (e.key === "ArrowDown") {
          e.preventDefault();
          if (openMenu !== key) {
            openNow(key);
            requestAnimationFrame(() => items[0]?.focus());
          } else {
            const i = items.findIndex((el) => el === document.activeElement);
            const next = items[(i + 1 + items.length) % items.length];
            next?.focus();
          }
          return;
        }
        if (e.key === "ArrowUp") {
          e.preventDefault();
          if (openMenu !== key) {
            openNow(key);
            requestAnimationFrame(() => items[items.length - 1]?.focus());
          } else {
            const i = items.findIndex((el) => el === document.activeElement);
            const prev = items[(i - 1 + items.length) % items.length];
            prev?.focus();
          }
          return;
        }
        if (e.key === "Tab" && openMenu === key) {
          setOpenMenu(null);
        }
      },
    [openMenu, openNow]
  );

  /* --------------------------- Mobile helpers ------------------------ */
  const toggleAccordion = useCallback((key: string) => {
    setOpenAccordions((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }, []);

  /* --------------------- Account dropdown helpers -------------------- */
  const accountRef = useRef<HTMLDivElement | null>(null);
  useOutsideClick(accountRef, () => setOpenAccount(false));

  const onAccountKeyDown = useCallback(
    (e: KeyboardEvent<HTMLButtonElement | HTMLUListElement>) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setOpenAccount(false);
        return;
      }
      if (
        e.currentTarget instanceof HTMLButtonElement &&
        e.key === "ArrowDown"
      ) {
        e.preventDefault();
        const first = accountRef.current?.querySelector<HTMLAnchorElement>(
          'a[role="menuitem"]'
        );
        first?.focus();
      }
    },
    []
  );

  /* ------------------------------ Render ----------------------------- */
  return (
    <header className="site-header">
      <div className="container-6xl relative flex items-center justify-between py-3">
        {/* Brand */}
        <Link href="/" className="brand text-lg font-bold tracking-tight">
          Jwara.com
        </Link>

        {/* Desktop nav */}
        <nav aria-label="Primary" className="hidden md:block">
          <ul className="flex items-center gap-6">
            {filteredNAV.map((item) =>
              isParent(item) ? (
                <li
                  key={item.key}
                  ref={setLiRef(item.key)}
                  className="relative"
                  onMouseEnter={() => openNow(item.key)}
                  onMouseLeave={scheduleClose}
                  onFocus={() => openNow(item.key)}
                  onBlur={(e) => {
                    const li = itemRefs.current[item.key].li;
                    if (li && !li.contains(e.relatedTarget as Node))
                      scheduleClose();
                  }}
                >
                  {/* Trigger */}
                  <button
                    ref={setBtnRef(item.key)}
                    type="button"
                    className={cx(
                      "nav-link inline-flex items-center gap-1 text-sm transition-colors",
                      groupIsActive(item.children)
                        ? "text-black font-semibold"
                        : "text-gray-800 hover:text-black"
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
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                      className={cx(
                        "transition-transform duration-200",
                        openMenu === item.key ? "rotate-180" : "rotate-0"
                      )}
                    >
                      <path
                        d="M7 10l5 5 5-5"
                        stroke="currentColor"
                        strokeWidth="2"
                        fill="none"
                        strokeLinecap="round"
                      />
                    </svg>
                  </button>

                  {/* Hover bridge */}
                  <div
                    aria-hidden="true"
                    className={cx(
                      "absolute left-0 right-0 top-full h-2",
                      openMenu === item.key ? "block" : "hidden"
                    )}
                    onMouseEnter={clearHoverTimeout}
                  />

                  {/* Submenu */}
                  <ul
                    id={`${item.key}-menu`}
                    ref={setMenuRef(item.key)}
                    role="menu"
                    aria-label={`${item.label} submenu`}
                    tabIndex={-1}
                    className={cx(
                      "absolute left-0 mt-5 w-56 rounded-xl border border-[var(--border)] bg-white/95 p-1 shadow-lg backdrop-blur transition-all duration-200 will-change-transform will-change-opacity",
                      openMenu === item.key
                        ? "pointer-events-auto translate-y-0 opacity-100"
                        : "pointer-events-none -translate-y-1 opacity-0"
                    )}
                    onKeyDown={onMenuKeyDown(item.key)}
                    onMouseEnter={clearHoverTimeout}
                    onMouseLeave={scheduleClose}
                  >
                    {item.children.map((child, i) => (
                      <li key={child.href} role="none">
                        <Link
                          ref={setAnchorRef(item.key, i)}
                          role="menuitem"
                          href={child.href}
                          className={cx(
                            "block rounded-md px-3 py-2 text-sm transition-colors",
                            isExactActive(child.href)
                              ? "bg-black text-white"
                              : "text-gray-800 hover:bg-gray-100"
                          )}
                          aria-current={
                            isExactActive(child.href) ? "page" : undefined
                          }
                          prefetch={child.prefetch ?? true}
                          onClick={() => setOpenMenu(null)}
                          onFocus={clearHoverTimeout}
                          onBlur={(e) => {
                            const li = itemRefs.current[item.key].li;
                            if (li && !li.contains(e.relatedTarget as Node))
                              scheduleClose();
                          }}
                        >
                          {child.label}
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
                      "nav-link text-sm transition-colors",
                      (
                        item.href.startsWith("/admin")
                          ? isAdminActive
                          : isExactActive(item.href)
                      )
                        ? "text-black font-semibold"
                        : "text-gray-800 hover:text-black"
                    )}
                    aria-current={
                      (
                        item.href.startsWith("/admin")
                          ? isAdminActive
                          : isExactActive(item.href)
                      )
                        ? "page"
                        : undefined
                    }
                    prefetch={item.prefetch ?? true}
                  >
                    {item.label}
                  </Link>
                </li>
              )
            )}
          </ul>
        </nav>

        {/* Right tools + hamburger */}
        <div className="flex items-center gap-3" aria-label="User">
          {/* Mobile menu toggle */}
          <button
            type="button"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border md:hidden"
            aria-label="Toggle menu"
            aria-controls="primary-mobile"
            aria-expanded={openMobile}
            onClick={() => setOpenMobile((v) => !v)}
          >
            {openMobile ? (
              <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  d="M6 6l12 12M18 6L6 18"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            ) : (
              <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  d="M4 7h16M4 12h16M4 17h16"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            )}
          </button>

          {/* Account → icon + username + dropdown */}
          <div ref={accountRef} className="relative flex items-center gap-2">
            <button
              type="button"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border"
              aria-label={displayName === "Guest" ? "Account (Guest)" : `Account: ${displayName}`}
              aria-haspopup="menu"
              aria-expanded={openAccount}
              aria-controls="account-menu"
              title="Account"
              onClick={() => setOpenAccount((v) => !v)}
              onKeyDown={onAccountKeyDown}
            >
              <svg width="16" height="16" aria-hidden="true">
                <use href="#icon-user" />
              </svg>
            </button>

            {/* Username label (truncate to avoid layout shift) */}
            <span
              className="hidden sm:inline max-w-[14ch] truncate text-sm text-gray-800"
              title={displayName}
              aria-live="polite"
            >
              {displayName}
            </span>

            {/* Dropdown */}
            <ul
              id="account-menu"
              role="menu"
              aria-label="Account menu"
              tabIndex={-1}
              className={cx(
                "absolute right-0 top-full mt-4 w-44 rounded-xl border border-[var(--border)] bg-white/95 p-1 shadow-lg backdrop-blur transition-all duration-200",
                openAccount
                  ? "pointer-events-auto translate-y-0 opacity-100"
                  : "pointer-events-none -translate-y-1 opacity-0"
              )}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  e.preventDefault();
                  setOpenAccount(false);
                }
              }}
            >
              {session ? (
                <>
                  <li role="none">
                    <Link
                      role="menuitem"
                      href="/account"
                      className="block rounded-md px-3 py-2 text-sm text-gray-800 hover:bg-gray-100"
                      onClick={() => setOpenAccount(false)}
                      prefetch
                    >
                      Account
                    </Link>
                  </li>
                  {isAdmin && (
                    <li role="none">
                      <Link
                        role="menuitem"
                        href="/admin/dashboard"
                        className="block rounded-md px-3 py-2 text-sm text-gray-800 hover:bg-gray-100"
                        onClick={() => setOpenAccount(false)}
                        prefetch={false}
                      >
                        Admin
                      </Link>
                    </li>
                  )}
                  <li role="none">
                    <button
                      type="button"
                      role="menuitem"
                      className="w-full text-left rounded-md px-3 py-2 text-sm text-gray-800 hover:bg-gray-100"
                      onClick={() => {
                        setOpenAccount(false);
                        signOut({ callbackUrl: "/" });
                      }}
                    >
                      Sign out
                    </button>
                  </li>
                </>
              ) : (
                <>
                  <li role="none">
                    <Link
                      role="menuitem"
                      href="/login"
                      className="block rounded-md px-3 py-2 text-sm text-gray-800 hover:bg-gray-100"
                      onClick={() => setOpenAccount(false)}
                      prefetch
                    >
                      Sign in
                    </Link>
                  </li>
                  <li role="none">
                    <Link
                      role="menuitem"
                      href="/register"
                      className="block rounded-md px-3 py-2 text-sm text-gray-800 hover:bg-gray-100"
                      onClick={() => setOpenAccount(false)}
                      prefetch
                    >
                      Sign up
                    </Link>
                  </li>
                </>
              )}
            </ul>
          </div>

          {/* Cart */}
          <Link
            href="/cart"
            className="relative inline-flex h-9 w-9 items-center justify-center rounded-full border"
            aria-label="Cart"
            title="Cart"
          >
            <svg width="16" height="16" aria-hidden="true">
              <use href="#icon-cart" />
            </svg>
            <span className="absolute -right-1 -top-1 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-black px-1 text-[10px] font-semibold text-white">
              2
            </span>
          </Link>
        </div>
      </div>

      {/* Mobile menu IN FLOW (pushes content down) */}
      <div
        id="primary-mobile"
        className="md:hidden mobile-menu"
        data-open={openMobile}
      >
        <div className="mobile-menu__panel">
          <nav aria-label="Primary mobile">
            <ul>
              {filteredNAV.map((item) =>
                isParent(item) ? (
                  <li
                    key={`m-${item.key}`}
                    className="border-t border-[var(--border)]"
                  >
                    <button
                      type="button"
                      className={cx(
                        "flex w-full items-center justify-between px-4 py-3 text-base transition-colors",
                        groupIsActive(item.children)
                          ? "text-black font-semibold"
                          : "text-gray-800 hover:text-black"
                      )}
                      aria-haspopup="true"
                      aria-expanded={openAccordions.has(item.key)}
                      aria-controls={`mobile-${item.key}`}
                      onClick={() => toggleAccordion(item.key)}
                    >
                      {item.label}
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                        className={cx(
                          "transition-transform duration-200",
                          openAccordions.has(item.key)
                            ? "rotate-180"
                            : "rotate-0"
                        )}
                      >
                        <path
                          d="M7 10l5 5 5-5"
                          stroke="currentColor"
                          strokeWidth="2"
                          fill="none"
                          strokeLinecap="round"
                        />
                      </svg>
                    </button>

                    <ul
                      id={`mobile-${item.key}`}
                      className={cx(
                        "overflow-hidden transition-[max-height,opacity] duration-200",
                        openAccordions.has(item.key)
                          ? "max-h-96 opacity-100"
                          : "max-h-0 opacity-0"
                      )}
                    >
                      {item.children.map((child) => (
                        <li key={child.href}>
                          <Link
                            href={child.href}
                            className={cx(
                              "block px-6 py-2 text-sm",
                              isExactActive(child.href)
                                ? "font-semibold text-black"
                                : "text-gray-800 hover:text-black"
                            )}
                            aria-current={
                              isExactActive(child.href) ? "page" : undefined
                            }
                            onClick={() => {
                              setOpenMobile(false);
                              setOpenAccordions(new Set());
                            }}
                            prefetch={child.prefetch ?? true}
                          >
                            {child.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </li>
                ) : (
                  <li
                    key={`m-${item.href}`}
                    className="border-t border-[var(--border)]"
                  >
                    <Link
                      href={item.href}
                      className={cx(
                        "block px-4 py-3 text-base",
                        (
                          item.href.startsWith("/admin")
                            ? isAdminActive
                            : isExactActive(item.href)
                        )
                          ? "font-semibold text-black"
                          : "text-gray-800 hover:text-black"
                      )}
                      aria-current={
                        (
                          item.href.startsWith("/admin")
                            ? isAdminActive
                            : isExactActive(item.href)
                        )
                          ? "page"
                          : undefined
                      }
                      onClick={() => setOpenMobile(false)}
                      prefetch={item.prefetch ?? true}
                    >
                      {item.label}
                    </Link>
                  </li>
                )
              )}

              {/* Optional: account links in mobile */}
              {session && (
                <li className="border-t border-[var(--border)] px-4 py-2 text-sm text-gray-600">
                  Signed in as <span className="font-medium">{displayName}</span>
                </li>
              )}
              {!session ? (
                <>
                  <li className="border-t border-[var(--border)]">
                    <Link
                      href="/signin"
                      className="block px-4 py-3 text-base text-gray-800 hover:text-black"
                      onClick={() => setOpenMobile(false)}
                      prefetch
                    >
                      Sign in
                    </Link>
                  </li>
                  <li className="border-b border-[var(--border)]">
                    <Link
                      href="/signup"
                      className="block px-4 py-3 text-base text-gray-800 hover:text-black"
                      onClick={() => setOpenMobile(false)}
                      prefetch
                    >
                      Sign up
                    </Link>
                  </li>
                </>
              ) : (
                <>
                  <li className="border-t border-[var(--border)]">
                    <Link
                      href="/account"
                      className="block px-4 py-3 text-base text-gray-800 hover:text-black"
                      onClick={() => setOpenMobile(false)}
                      prefetch
                    >
                      Account
                    </Link>
                  </li>
                  {isAdmin && (
                    <li className="border-t border-[var(--border)]">
                      <Link
                        href="/admin/dashboard"
                        className="block px-4 py-3 text-base text-gray-800 hover:text-black"
                        onClick={() => setOpenMobile(false)}
                        prefetch={false}
                      >
                        Admin
                      </Link>
                    </li>
                  )}
                  <li className="border-b border-[var(--border)]">
                    <button
                      type="button"
                      className="block w-full px-4 py-3 text-left text-base text-gray-800 hover:text-black"
                      onClick={() => {
                        setOpenMobile(false);
                        signOut({ callbackUrl: "/" });
                      }}
                    >
                      Sign out
                    </button>
                  </li>
                </>
              )}
            </ul>
          </nav>
        </div>
      </div>
    </header>
  );
}

const Header = memo(HeaderImpl);
export default Header;
