"use client";

import { AnimatePresence, motion } from "motion/react";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { site } from "@/lib/content";
import { allServiceNames } from "@/lib/service-catalog";
import { readSelection, SELECTION_EVENT } from "@/lib/selection";
import { useCart } from "./cart-provider";
import { Cart, Phone } from "./icons";

export function MobileCta() {
  const [visible, setVisible] = useState(false);
  const [pickedCount, setPickedCount] = useState(0);
  const pathname = usePathname();
  const { count, openCart } = useCart();
  const isShop = (pathname || "").startsWith("/shop");

  useEffect(() => {
    const sync = () => setPickedCount(readSelection().filter((name) => allServiceNames.has(name)).length);
    sync();
    window.addEventListener(SELECTION_EVENT, sync);
    return () => window.removeEventListener(SELECTION_EVENT, sync);
  }, []);

  useEffect(() => {
    const contacts = document.getElementById("contacts");
    let inContacts = false;

    const onScroll = () => setVisible(!inContacts && window.scrollY > 520);

    const observer = contacts
      ? new IntersectionObserver(
          ([entry]) => {
            inContacts = entry.isIntersecting;
            onScroll();
          },
          { rootMargin: "0px 0px -20% 0px" }
        )
      : null;

    if (contacts && observer) observer.observe(contacts);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      window.removeEventListener("scroll", onScroll);
      observer?.disconnect();
    };
  }, []);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          className="fixed inset-x-0 bottom-0 z-[70] border-t border-white/10 bg-base/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden"
          initial={{ y: 80, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 80, opacity: 0 }}
          transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
        >
          <div className="flex items-center gap-2 px-4 py-2.5">
            <a
              href={site.phoneHref}
              className="flex h-11 flex-1 items-center justify-center gap-2 rounded-full border border-white/15 text-[14px] font-medium text-ink/75"
            >
              <Phone className="h-4 w-4" />
              Позвонить
            </a>
            {isShop ? (
              <button
                type="button"
                onClick={openCart}
                className="flex h-11 flex-[1.4] items-center justify-center gap-2 rounded-full bg-accent text-[14px] font-semibold text-[#17130f]"
              >
                <Cart className="h-4 w-4" />
                Корзина
                {count > 0 && (
                  <span className="grid h-5 min-w-5 place-items-center rounded-full bg-[#17130f] px-1.5 text-[11.5px] font-bold text-accent">
                    {count > 99 ? "99+" : count}
                  </span>
                )}
              </button>
            ) : (
              <a
                href="#contacts"
                className="flex h-11 flex-[1.4] items-center justify-center gap-2 rounded-full bg-accent text-[14px] font-semibold text-[#17130f]"
              >
                Записаться
                {pickedCount > 0 && (
                  <span className="grid h-5 min-w-5 place-items-center rounded-full bg-[#17130f] px-1.5 text-[11.5px] font-bold text-accent">
                    {pickedCount}
                  </span>
                )}
              </a>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
