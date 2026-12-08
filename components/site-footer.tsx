"use client";

import { usePathname } from "next/navigation";
import { nav, site, waBooking } from "@/lib/content";
import { ArrowUpRight } from "./icons";
import { Wordmark } from "./wordmark";

export function SiteFooter() {
  const pathname = usePathname();
  const isHome = ((pathname || "/").replace(/\/+$/, "") || "/") === "/";
  const resolveHref = (href: string) => (href.startsWith("#") && !isHome ? `/${href}` : href);

  return (
    <footer className="border-t border-white/10 bg-base">
      <div className="shell">
        <div className="grid gap-10 py-12 sm:py-14 lg:grid-cols-12 lg:gap-8">
          <div className="lg:col-span-5">
            <Wordmark />
            <p className="mt-5 max-w-[36ch] text-[14px] leading-[1.65] text-ink/55">
              Детейлинг-студия в Грозном: полировка, керамика, оклейка плёнкой и защита
              автомобиля. Собственная школа детейлинга.
            </p>
          </div>

          <div className="lg:col-span-2">
            <div className="text-[12.5px] font-medium text-ink/50">Разделы</div>
            <ul className="mt-4 space-y-2.5">
              {nav.map((item) => (
                <li key={item.href}>
                  <a
                    href={resolveHref(item.href)}
                    className="text-[14px] text-ink/70 transition-colors hover:text-ink"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-3">
            <div className="text-[12.5px] font-medium text-ink/50">Контакты</div>
            <ul className="mt-4 space-y-2.5">
              <li>
                <a
                  href={site.phoneHref}
                  className="text-[14px] text-ink/70 transition-colors hover:text-ink"
                >
                  {site.phone}
                </a>
              </li>
              <li>
                <a
                  href={waBooking}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[14px] text-ink/70 transition-colors hover:text-ink"
                >
                  WhatsApp
                </a>
              </li>
              <li>
                <a
                  href={site.mapUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[14px] text-ink/70 transition-colors hover:text-ink"
                >
                  {site.addressShort}
                </a>
              </li>
              <li className="text-[14px] text-ink/50">{site.hours}</li>
            </ul>
          </div>

          <div className="lg:col-span-2">
            <div className="text-[12.5px] font-medium text-ink/50">Наверх</div>
            <a
              href="#top"
              className="mt-4 inline-flex items-center gap-1.5 text-[14px] text-ink/70 transition-colors hover:text-ink"
            >
              К началу
              <ArrowUpRight className="h-3.5 w-3.5 -rotate-45" />
            </a>
          </div>
        </div>

        <div className="flex flex-col gap-2 border-t border-white/10 pb-24 pt-6 text-[12.5px] text-ink/55 sm:flex-row sm:items-center sm:justify-between lg:pb-6">
          <span>© 2026 Akrapro Detailing · Грозный</span>
          <span>Информация на сайте не является публичной офертой</span>
        </div>
      </div>
    </footer>
  );
}
