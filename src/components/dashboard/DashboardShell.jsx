"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import Logo from "@/components/Logo";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Overview" },
  { href: "/dashboard/visitors", label: "Visitors" },
  { href: "/dashboard/sites", label: "Sites" },
];

/**
 * Shared dashboard shell with desktop nav, accessible phone menu
 * (closes on Esc, outside tap, or choosing a link), signed-in user email,
 * and server-backed sign out.
 */
export default function DashboardShell({ userEmail = "", children }) {
  const pathname = usePathname();
  const menuId = useId();
  const menuButtonRef = useRef(null);
  const menuRef = useRef(null);
  const [menuOpen, setMenuOpen] = useState(false);

  // Force revalidation if a user presses browser Back from /login into bfcache.
  useEffect(() => {
    function handlePageShow(event) {
      if (event.persisted) {
        window.location.reload();
      }
    }

    window.addEventListener("pageshow", handlePageShow);
    return () => window.removeEventListener("pageshow", handlePageShow);
  }, []);

  useEffect(() => {
    if (!menuOpen) {
      return undefined;
    }

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        event.preventDefault();
        setMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    }

    function handlePointerDown(event) {
      const target = event.target;
      if (
        menuRef.current &&
        !menuRef.current.contains(target) &&
        menuButtonRef.current &&
        !menuButtonRef.current.contains(target)
      ) {
        setMenuOpen(false);
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("pointerdown", handlePointerDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [menuOpen]);

  function isActive(href) {
    if (href === "/dashboard") {
      return pathname === "/dashboard";
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  return (
    <div className="t4l-page-shell mx-auto flex min-h-dvh w-full max-w-[1040px] flex-col gap-[clamp(24px,4vw,32px)]">
      <header className="relative flex items-center justify-between gap-[12px] border-b border-sand pb-[16px]">
        <div className="flex min-w-0 items-center gap-[12px]">
          <Logo href="/" size="md" />
        </div>

        {/* Desktop navigation */}
        <div className="hidden items-center gap-[12px] md:flex">
          <nav
            aria-label="Dashboard navigation"
            className="flex items-center gap-[4px]"
          >
            {NAV_ITEMS.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`t4l-hover-tint inline-flex min-h-[44px] items-center rounded-control px-[12px] text-[14px] no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deep-terracotta ${
                    active
                      ? "bg-paper font-medium text-ink"
                      : "text-stone hover:text-ink"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {userEmail ? (
            <span
              title={userEmail}
              className="max-w-[190px] truncate text-[14px] text-stone"
            >
              {userEmail}
            </span>
          ) : null}

          <form action="/auth/signout" method="post">
            <button
              type="submit"
              className="t4l-btn t4l-btn-secondary inline-flex min-h-[44px] cursor-pointer items-center rounded-control px-[12px] text-[14px] font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deep-terracotta"
            >
              Sign out
            </button>
          </form>
        </div>

        {/* Phone menu trigger */}
        <div className="md:hidden">
          <button
            ref={menuButtonRef}
            type="button"
            aria-expanded={menuOpen}
            aria-controls={menuId}
            aria-label={
              menuOpen ? "Close navigation menu" : "Open navigation menu"
            }
            onClick={() => setMenuOpen((prev) => !prev)}
            className="t4l-hover-tint inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-control border border-stone bg-paper px-[12px] text-[14px] font-medium text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deep-terracotta"
          >
            <span className="inline-flex items-center gap-[8px]">
              <svg
                width="18"
                height="18"
                viewBox="0 0 18 18"
                fill="none"
                aria-hidden="true"
              >
                {menuOpen ? (
                  <path
                    d="M4 4l10 10M14 4L4 14"
                    stroke="currentColor"
                    strokeWidth="1.75"
                    strokeLinecap="round"
                  />
                ) : (
                  <path
                    d="M2.5 4.5h13M2.5 9h13M2.5 13.5h13"
                    stroke="currentColor"
                    strokeWidth="1.75"
                    strokeLinecap="round"
                  />
                )}
              </svg>
              <span>Menu</span>
            </span>
          </button>
        </div>

        {/* Phone dropdown menu */}
        {menuOpen ? (
          <nav
            ref={menuRef}
            id={menuId}
            aria-label="Mobile dashboard navigation"
            className="absolute top-full right-0 z-40 mt-[8px] w-full max-w-[280px] rounded-panel bg-paper p-[8px] shadow-[var(--shadow-floating)] md:hidden"
          >
            <ul className="flex flex-col divide-y divide-sand">
              {NAV_ITEMS.map((item) => {
                const active = isActive(item.href);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      onClick={() => setMenuOpen(false)}
                      className={`t4l-hover-tint flex min-h-[44px] items-center justify-between rounded-control px-[12px] text-[16px] no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deep-terracotta ${
                        active
                          ? "font-medium text-deep-terracotta"
                          : "text-ink"
                      }`}
                    >
                      <span>{item.label}</span>
                      {active ? (
                        <span
                          className="h-[8px] w-[8px] rounded-full bg-terracotta"
                          aria-hidden="true"
                        />
                      ) : null}
                    </Link>
                  </li>
                );
              })}

              <li className="pt-[4px]">
                {userEmail ? (
                  <p className="truncate px-[12px] pt-[8px] text-[14px] text-stone">
                    {userEmail}
                  </p>
                ) : null}
                <form action="/auth/signout" method="post">
                  <button
                    type="submit"
                    onClick={() => setMenuOpen(false)}
                    className="t4l-hover-tint flex min-h-[44px] w-full cursor-pointer items-center rounded-control px-[12px] text-left text-[16px] font-medium text-deep-terracotta focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deep-terracotta"
                  >
                    Sign out
                  </button>
                </form>
              </li>
            </ul>
          </nav>
        ) : null}
      </header>

      <main className="flex flex-1 flex-col gap-[24px]">{children}</main>
    </div>
  );
}
