"use client";

import clsx from "clsx";
import { AnimatePresence, motion } from "motion/react";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { nav, site, waBooking } from "@/lib/content";
import { useCart } from "./cart-provider";
import { ArrowLeft, ArrowUpRight, Cart, MapPin, Phone, WhatsApp } from "./icons";
import { Wordmark } from "./wordmark";

const EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

export function SiteHeader() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState("");
  const pathname = usePathname();
  const router = useRouter();
  const { count, openCart } = useCart();

  const normalizedPath = (pathname || "/").replace(/\/+$/, "") || "/";
  const isHome = normalizedPath === "/";
  const homeHref = isHome ? "#top" : "/";

  const resolveHref = (href: string) => (href.startsWith("#") && !isHome ? `/${href}` : href);

  const goBack = useCallback(() => {
    if (typeof window === "undefined") {
      router.push("/");
      return;
    }

    // Return to the previous page only when it belongs to this site,
    // otherwise a visitor who landed on a subpage directly goes home.
    let sameOrigin = false;
    try {
      sameOrigin = document.referrer
        ? new URL(document.referrer).origin === window.location.origin
        : false;
    } catch {
      sameOrigin = false;
    }

    if (sameOrigin && window.history.length > 1) router.back();
    else router.push("/");
  }, [router]);

  useEffect(() => {
    if (!isHome) {
      const current = nav.find((item) => {
        if (!item.href.startsWith("/")) return false;
        return normalizedPath.startsWith(item.href.replace(/\/+$/, ""));
      });
      setActive(current ? current.href : "");
      return;
    }

    const onScroll = () => {
      const marker = window.scrollY + window.innerHeight * 0.35;
      let current = "";

      for (const item of nav) {
        if (!item.href.startsWith("#")) continue;
        const el = document.getElementById(item.href.slice(1));
        if (!el) continue;
        if (marker >= el.offsetTop && marker < el.offsetTop + el.offsetHeight) {
          current = item.href;
        }
      }

      setActive(current);
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [isHome, normalizedPath]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-[80]">
        <div
          className={clsx(
            "transition-all duration-500",
            scrolled || !isHome
              ? "border-b border-white/[0.07] bg-base/90 backdrop-blur-xl"
              : "border-b border-transparent bg-gradient-to-b from-base/70 to-transparent"
          )}
        >
          <div className="shell flex h-[72px] items-center justify-between gap-6 lg:h-[80px]">
            <div className="flex min-w-0 items-center gap-1 sm:gap-2.5">
              {!isHome && (
                <button
                  type="button"
                  onClick={goBack}
                  aria-label="Назад"
                  className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-white/15 text-ink transition-colors hover:border-white/35 sm:h-10 sm:w-10 lg:hidden"
                >
                  <ArrowLeft className="h-[18px] w-[18px]" />
                </button>
              )}
              <a href={homeHref} aria-label="Akrapro Detailing — на главную" className="shrink-0">
                <Wordmark />
              </a>
            </div>

            <nav aria-label="Основная навигация" className="hidden items-center gap-1 lg:flex">
              {nav.map((item) => (
                <a
                  key={item.href}
                  href={resolveHref(item.href)}
                  className={clsx(
                    "relative rounded-full px-4 py-2.5 text-[13.5px] font-medium transition-colors duration-300",
                    active === item.href ? "text-ink" : "text-ink/60 hover:text-ink"
                  )}
                >
                  {item.label}
                  <span
                    className={clsx(
                      "absolute bottom-0 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-accent transition-opacity duration-300",
                      active === item.href ? "opacity-100" : "opacity-0"
                    )}
                    aria-hidden
                  />
                </a>
              ))}
            </nav>

            <div className="flex items-center gap-2.5">
              <a
                href={site.phoneHref}
                className="hidden text-[13.5px] font-medium text-ink/60 transition-colors hover:text-ink xl:block"
              >
                {site.phone}
              </a>
              <a
                href={resolveHref("#contacts")}
                className="btn btn-primary btn-sm hidden sm:inline-flex"
              >
                Записаться
              </a>

              <button
                type="button"
                onClick={openCart}
                aria-label={`Открыть корзину${count > 0 ? `, товаров: ${count}` : ""}`}
                className="relative flex h-11 w-11 items-center justify-center rounded-full border border-white/15 text-ink transition-colors hover:border-white/35"
              >
                <Cart className="h-[18px] w-[18px]" />
                {count > 0 && (
                  <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-accent px-1 text-[10.5px] font-bold text-[#17130f]">
                    {count > 99 ? "99+" : count}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setOpen(true)}
                aria-label="Открыть меню"
                aria-expanded={open}
                aria-controls="mobile-menu"
                className="flex h-11 w-11 items-center justify-center rounded-full border border-white/20 text-ink transition-colors hover:border-white/40 lg:hidden"
              >
                <span className="relative block h-3 w-[18px]">
                  <span className="absolute inset-x-0 top-0 h-[1.5px] rounded-full bg-current" />
                  <span className="absolute inset-x-0 bottom-0 h-[1.5px] rounded-full bg-current" />
                </span>
              </button>
            </div>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {open && (
          <motion.div
            id="mobile-menu"
            className="fixed inset-0 z-[95] flex flex-col overflow-y-auto bg-base lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
          >
            <div className="flex h-[72px] shrink-0 items-center justify-between px-5 sm:px-8">
              <a href={homeHref} onClick={() => setOpen(false)} aria-label="Akrapro Detailing — на главную">
                <Wordmark />
              </a>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Закрыть меню"
                className="grid h-11 w-11 place-items-center rounded-full border border-white/20 text-ink transition-colors hover:border-white/40"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="h-4 w-4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                >
                  <path d="m5 5 14 14M19 5 5 19" />
                </svg>
              </button>
            </div>

            <div className="flex flex-1 flex-col justify-between px-5 py-6 sm:px-8">
              <nav aria-label="Мобильная навигация" className="mt-4">
                <ul>
                  {!isHome && (
                    <motion.li
                      initial={{ opacity: 0, y: 14 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.05, duration: 0.45, ease: EASE }}
                    >
                      <a
                        href="/"
                        onClick={() => setOpen(false)}
                        className="group flex items-center justify-between border-b border-white/[0.08] py-4"
                      >
                        <span className="font-display text-[26px] font-medium tracking-[-0.03em] text-ink transition-colors group-hover:text-accent">
                          Главная
                        </span>
                        <ArrowUpRight className="h-4 w-4 text-ink/30 transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-accent" />
                      </a>
                    </motion.li>
                  )}
                  {nav.map((item, i) => (
                    <motion.li
                      key={item.href}
                      initial={{ opacity: 0, y: 14 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.05 + i * 0.04, duration: 0.45, ease: EASE }}
                    >
                      <a
                        href={resolveHref(item.href)}
                        onClick={() => setOpen(false)}
                        className="group flex items-center justify-between border-b border-white/[0.08] py-4"
                      >
                        <span
                          className={clsx(
                            "font-display text-[26px] font-medium tracking-[-0.03em] transition-colors group-hover:text-accent",
                            active === item.href ? "text-accent" : "text-ink"
                          )}
                        >
                          {item.label}
                        </span>
                        <ArrowUpRight
                          className={clsx(
                            "h-4 w-4 transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-accent",
                            active === item.href ? "text-accent" : "text-ink/30"
                          )}
                        />
                      </a>
                    </motion.li>
                  ))}
                  <motion.li
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      delay: 0.05 + nav.length * 0.04,
                      duration: 0.45,
                      ease: EASE,
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setOpen(false);
                        openCart();
                      }}
                      className="group flex w-full items-center justify-between border-b border-white/[0.08] py-4 text-left"
                    >
                      <span className="font-display text-[26px] font-medium tracking-[-0.03em] text-ink transition-colors group-hover:text-accent">
                        Корзина
                      </span>
                      <span className="flex items-center gap-2">
                        {count > 0 && (
                          <span className="grid h-7 min-w-[28px] place-items-center rounded-full bg-accent px-2 text-[12px] font-bold text-[#17130f]">
                            {count > 99 ? "99+" : count}
                          </span>
                        )}
                        <ArrowUpRight className="h-4 w-4 text-ink/30 transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-accent" />
                      </span>
                    </button>
                  </motion.li>
                </ul>
              </nav>

              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.3, duration: 0.4 }}
                className="mt-10 space-y-5"
              >
                <div className="space-y-3">
                  <a href={site.phoneHref} className="flex items-center gap-3 text-[16px] text-ink">
                    <Phone className="h-4 w-4 text-accent" />
                    {site.phone}
                  </a>
                  <a
                    href={site.mapUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 text-[15px] text-ink/60"
                  >
                    <MapPin className="h-4 w-4 text-accent" />
                    {site.address}
                  </a>
                </div>
                <a
                  href={resolveHref("#contacts")}
                  onClick={() => setOpen(false)}
                  className="btn btn-primary w-full"
                >
                  Записаться
                </a>
                <a
                  href={waBooking}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 text-[14px] text-ink/55"
                >
                  <WhatsApp className="h-4 w-4" />
                  Написать в WhatsApp
                </a>
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
