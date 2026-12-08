"use client";

import clsx from "clsx";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { shop, wa } from "@/lib/content";
import { pluralRu } from "@/lib/plural";
import { buildOrderMessage, formatPrice, type DeliveryMethod } from "@/lib/shop";
import { useCart } from "./cart-provider";
import {
  ArrowRight,
  Cart,
  Check,
  Close,
  MapPin,
  Minus,
  Plus,
  Trash,
  Truck,
  WhatsApp,
} from "./icons";
import { MediaImage } from "./media-image";

const EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

const fieldClass =
  "h-11 w-full rounded-[12px] border border-white/10 bg-white/[0.04] px-3.5 text-[15px] text-ink outline-none transition-colors placeholder:text-ink/45 focus:border-white/25";

export function CartDrawer() {
  const {
    lines,
    count,
    subtotal,
    isOpen,
    closeCart,
    setQty,
    remove,
    clear,
  } = useCart();

  const [mounted, setMounted] = useState(false);
  const [sent, setSent] = useState(false);
  const [waHref, setWaHref] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [delivery, setDelivery] = useState<DeliveryMethod>("pickup");

  const panelRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const restoreRef = useRef<HTMLElement | null>(null);
  const wasOpen = useRef(false);
  const titleId = useId();
  const reduce = useReducedMotion();

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (isOpen && !wasOpen.current) {
      restoreRef.current = document.activeElement as HTMLElement | null;
      setSent(false);
      setWaHref(null);
      setNotice("");
      setError("");
      setDelivery("pickup");
    }
    wasOpen.current = isOpen;
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const focusTimer = window.setTimeout(() => closeRef.current?.focus(), 60);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeCart();
        return;
      }

      if (event.key !== "Tab" || !panelRef.current) return;

      const focusable = Array.from(
        panelRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])'
        )
      ).filter((node) => node.offsetParent !== null);

      if (!focusable.length) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);

    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
      window.setTimeout(() => restoreRef.current?.focus?.(), 30);
    };
  }, [isOpen, closeCart]);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");

    const data = new FormData(event.currentTarget);
    const name = String(data.get("name") ?? "")
      .replace(/\s+/g, " ")
      .trim();
    const phone = String(data.get("phone") ?? "")
      .replace(/[\r\n]+/g, " ")
      .trim();
    const address =
      delivery === "delivery"
        ? String(data.get("address") ?? "")
            .replace(/\s+/g, " ")
            .trim()
        : "";
    const comment = String(data.get("comment") ?? "").trim();

    if (name.length < 2) {
      setError("Укажите имя — как к вам обращаться.");
      return;
    }
    if (phone.replace(/\D/g, "").length < 10) {
      setError("Укажите телефон в формате +7 (___) ___-__-__.");
      return;
    }
    if (delivery === "delivery" && address.length < 5) {
      setError("Укажите адрес доставки: улица, дом, квартира.");
      return;
    }
    if (!lines.length) {
      setError("Корзина пуста.");
      return;
    }

    const message = buildOrderMessage({
      name,
      phone,
      delivery,
      address,
      comment,
      total: subtotal,
      lines: lines.map((line) => ({
        title: line.product.title,
        qty: line.qty,
        price: line.product.price,
      })),
    });

    const href = wa(message);
    setWaHref(href);

    const popup = window.open(href, "_blank");
    if (popup) {
      try {
        popup.opener = null;
      } catch {
        // Some browsers already isolate the new tab.
      }
      setNotice("WhatsApp открыт в новой вкладке с готовым заказом.");
      clear();
    } else {
      setNotice("Браузер заблокировал новую вкладку — откройте WhatsApp кнопкой ниже.");
    }

    setSent(true);
  }

  const empty = lines.length === 0;

  return (
    <>
      {mounted &&
        createPortal(
          <AnimatePresence>
            {isOpen && (
              <motion.div
                className="fixed inset-0 z-[140] flex justify-end"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
              >
                <motion.div
                  className="absolute inset-0 bg-black/70 backdrop-blur-sm"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={closeCart}
                  aria-hidden
                />

                <motion.div
                  ref={panelRef}
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby={titleId}
                  className="relative flex h-[100dvh] w-full flex-col border-l border-white/10 bg-[#111113] shadow-[0_40px_120px_rgba(0,0,0,0.65)] sm:max-w-[480px]"
                  initial={reduce ? false : { x: "100%" }}
                  animate={{ x: 0 }}
                  exit={reduce ? undefined : { x: "100%" }}
                  transition={{ duration: 0.45, ease: EASE }}
                >
                  <div className="flex shrink-0 items-center justify-between gap-4 border-b border-white/10 px-5 pb-4 pt-5 sm:px-6">
                    <div className="min-w-0">
                      <h2
                        id={titleId}
                        className="font-display text-[22px] font-medium leading-none tracking-[-0.03em] text-ink"
                      >
                        Корзина
                      </h2>
                      <p className="mt-1.5 text-[12.5px] text-ink/45">
                        {empty
                          ? "Пока пусто"
                          : `${count} ${pluralRu(count, "товар", "товара", "товаров")} · ${formatPrice(subtotal)}`}
                      </p>
                    </div>
                    <button
                      ref={closeRef}
                      type="button"
                      onClick={closeCart}
                      aria-label="Закрыть корзину"
                      className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-white/15 text-ink transition-colors hover:border-white/35 hover:bg-white/5"
                    >
                      <Close className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5 sm:px-6">
                    {sent && waHref && (
                      <div
                        role="status"
                        className="mb-5 rounded-[16px] border border-emerald-400/20 bg-emerald-500/[0.08] p-4"
                      >
                        <div className="flex items-center gap-2 text-[13.5px] font-semibold text-emerald-200">
                          <Check className="h-4 w-4" />
                          Заказ сформирован
                        </div>
                        <p className="mt-1.5 text-[12.5px] leading-[1.55] text-ink/60">{notice}</p>
                        <a
                          href={waHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn btn-primary btn-sm mt-3 w-full"
                          onClick={() => {
                            clear();
                          }}
                        >
                          <WhatsApp className="h-4 w-4" />
                          Открыть WhatsApp
                        </a>
                      </div>
                    )}

                    {empty ? (
                      <div className="flex min-h-[42vh] flex-col items-center justify-center text-center">
                        <span className="grid h-16 w-16 place-items-center rounded-full border border-white/10 bg-white/[0.04] text-ink/45">
                          <Cart className="h-7 w-7" />
                        </span>
                        <p className="mt-4 text-[15px] font-medium text-ink/80">Корзина пуста</p>
                        <p className="mt-1.5 max-w-[28ch] text-[13px] leading-[1.55] text-ink/45">
                          Добавьте товары из магазина — и оформим заказ в WhatsApp.
                        </p>
                        <a
                          href="/shop/"
                          onClick={closeCart}
                          className="btn btn-outline btn-sm mt-5"
                        >
                          Перейти в магазин
                          <ArrowRight className="h-4 w-4" />
                        </a>
                      </div>
                    ) : (
                      <>
                        <ul className="space-y-3">
                          {lines.map((line) => (
                            <li
                              key={line.product.id}
                              className="flex gap-3 rounded-[18px] border border-white/10 bg-white/[0.03] p-3"
                            >
                              <a
                                href={`/shop/?product=${encodeURIComponent(line.product.id)}`}
                                onClick={closeCart}
                                className="relative h-[74px] w-[74px] shrink-0 overflow-hidden rounded-[12px] bg-white/[0.04]"
                                aria-label={`Открыть ${line.product.title}`}
                              >
                                <MediaImage
                                  image={{
                                    src: line.product.image,
                                    srcSet: line.product.imageSrcSet,
                                    webpSrcSet: line.product.imageWebpSrcSet,
                                    width: line.product.imageWidth,
                                    height: line.product.imageHeight,
                                    alt: line.product.imageAlt,
                                  }}
                                  sizes="74px"
                                  className="h-full w-full object-cover"
                                />
                              </a>

                              <div className="min-w-0 flex-1">
                                <div className="flex items-start justify-between gap-2">
                                  <div className="min-w-0">
                                    <p className="line-clamp-2 text-[13.5px] font-medium leading-[1.35] text-ink/90">
                                      {line.product.title}
                                    </p>
                                    <p className="mt-0.5 text-[11.5px] text-ink/40">
                                      {line.product.category}
                                    </p>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => remove(line.product.id)}
                                    aria-label={`Убрать ${line.product.title}`}
                                    className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-ink/35 transition-colors hover:bg-white/10 hover:text-ink"
                                  >
                                    <Trash className="h-3.5 w-3.5" />
                                  </button>
                                </div>

                                <div className="mt-2 flex items-center justify-between gap-2">
                                  <div className="flex items-center rounded-full border border-white/10 bg-white/[0.03]">
                                    <button
                                      type="button"
                                      onClick={() => setQty(line.product.id, line.qty - 1)}
                                      aria-label="Уменьшить количество"
                                      className="grid h-8 w-8 place-items-center rounded-full text-ink/60 transition-colors hover:text-ink"
                                    >
                                      <Minus className="h-3.5 w-3.5" />
                                    </button>
                                    <span className="min-w-[28px] text-center text-[13px] font-semibold tabular-nums text-ink">
                                      {line.qty}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => setQty(line.product.id, line.qty + 1)}
                                      aria-label="Увеличить количество"
                                      className="grid h-8 w-8 place-items-center rounded-full text-ink/60 transition-colors hover:text-ink"
                                    >
                                      <Plus className="h-3.5 w-3.5" />
                                    </button>
                                  </div>

                                  <span className="text-[13.5px] font-semibold text-ink">
                                    {formatPrice(line.total)}
                                  </span>
                                </div>
                              </div>
                            </li>
                          ))}
                        </ul>

                        <button
                          type="button"
                          onClick={clear}
                          className="mt-3 text-[12.5px] text-ink/40 transition-colors hover:text-ink"
                        >
                          Очистить корзину
                        </button>

                        <form ref={formRef} onSubmit={onSubmit} className="mt-6" noValidate>
                          <h3 className="text-[16px] font-semibold text-ink">Оформление заказа</h3>
                          <p className="mt-1 text-[12.5px] leading-[1.5] text-ink/45">
                            Откроем WhatsApp с готовым списком товаров и суммой.
                          </p>

                          <div className="mt-4 grid gap-3 sm:grid-cols-2">
                            <label className="block">
                              <span className="mb-1.5 block text-[12px] font-medium text-ink/55">
                                Имя
                              </span>
                              <input
                                name="name"
                                required
                                minLength={2}
                                maxLength={80}
                                autoComplete="name"
                                placeholder="Как к вам обращаться"
                                aria-invalid={error.includes("имя") || undefined}
                                className={fieldClass}
                              />
                            </label>

                            <label className="block">
                              <span className="mb-1.5 block text-[12px] font-medium text-ink/55">
                                Телефон
                              </span>
                              <input
                                name="phone"
                                required
                                type="tel"
                                inputMode="tel"
                                autoComplete="tel"
                                maxLength={20}
                                pattern="[+0-9()\-\s]{7,20}"
                                title="Телефон в формате +7 (___) ___-__-__"
                                placeholder="+7 (___) ___-__-__"
                                aria-invalid={error.includes("телефон") || undefined}
                                className={fieldClass}
                              />
                            </label>
                          </div>

                          <div className="mt-4">
                            <span className="mb-1.5 block text-[12px] font-medium text-ink/55">
                              Получение
                            </span>
                            <div className="grid grid-cols-2 gap-2">
                              <button
                                type="button"
                                onClick={() => setDelivery("pickup")}
                                aria-pressed={delivery === "pickup"}
                                className={clsx(
                                  "flex h-11 items-center justify-center gap-2 rounded-[12px] border text-[13px] font-medium transition-colors",
                                  delivery === "pickup"
                                    ? "border-accent/60 bg-accent/[0.12] text-ink"
                                    : "border-white/10 bg-white/[0.03] text-ink/55 hover:border-white/25 hover:text-ink"
                                )}
                              >
                                <MapPin className="h-4 w-4" />
                                Самовывоз
                              </button>
                              <button
                                type="button"
                                onClick={() => setDelivery("delivery")}
                                aria-pressed={delivery === "delivery"}
                                className={clsx(
                                  "flex h-11 items-center justify-center gap-2 rounded-[12px] border text-[13px] font-medium transition-colors",
                                  delivery === "delivery"
                                    ? "border-accent/60 bg-accent/[0.12] text-ink"
                                    : "border-white/10 bg-white/[0.03] text-ink/55 hover:border-white/25 hover:text-ink"
                                )}
                              >
                                <Truck className="h-4 w-4" />
                                Доставка
                              </button>
                            </div>
                            <p className="mt-2 text-[12px] leading-[1.5] text-ink/40">
                              {delivery === "pickup" ? shop.pickupNote : shop.deliveryNote}
                            </p>
                          </div>

                          {delivery === "delivery" && (
                            <label className="mt-3 block">
                              <span className="mb-1.5 block text-[12px] font-medium text-ink/55">
                                Адрес доставки
                              </span>
                              <input
                                name="address"
                                required
                                minLength={5}
                                maxLength={200}
                                autoComplete="street-address"
                                placeholder="Улица, дом, квартира"
                                aria-invalid={error.includes("адрес") || undefined}
                                className={fieldClass}
                              />
                            </label>
                          )}

                          <label className="mt-3 block">
                            <span className="mb-1.5 block text-[12px] font-medium text-ink/55">
                              Комментарий
                            </span>
                            <textarea
                              name="comment"
                              rows={2}
                              maxLength={400}
                              placeholder="Удобное время, пожелания"
                              className="block w-full resize-none rounded-[12px] border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-[15px] text-ink outline-none transition-colors placeholder:text-ink/45 focus:border-white/25"
                            />
                          </label>

                          {error && (
                            <p
                              role="alert"
                              className="mt-3 rounded-[12px] border border-red-400/25 bg-red-500/10 px-3.5 py-2.5 text-[12.5px] leading-[1.5] text-red-200"
                            >
                              {error}
                            </p>
                          )}

                          <button type="submit" className="sr-only">
                            Оформить заказ
                          </button>
                        </form>
                      </>
                    )}
                  </div>

                  <div className="shrink-0 border-t border-white/10 bg-[#111113] px-5 pb-[calc(16px+env(safe-area-inset-bottom))] pt-4 sm:px-6">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <div className="text-[11.5px] text-ink/40">Итого</div>
                        <div className="text-[18px] font-semibold text-ink">
                          {formatPrice(subtotal)}
                        </div>
                      </div>
                      {empty ? (
                        <button
                          type="button"
                          onClick={closeCart}
                          className="btn btn-outline btn-sm"
                        >
                          Закрыть
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => formRef.current?.requestSubmit()}
                          className="btn btn-primary btn-sm"
                        >
                          <WhatsApp className="h-4 w-4" />
                          Оформить заказ
                        </button>
                      )}
                    </div>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </>
  );
}
