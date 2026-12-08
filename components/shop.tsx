"use client";

import clsx from "clsx";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { shop, type ShopProduct } from "@/lib/content";
import { pluralRu } from "@/lib/plural";
import { formatPrice } from "@/lib/shop";
import { useCart } from "./cart-provider";
import { ArrowLeft, Cart, Check, Close, Minus, Plus, Search } from "./icons";
import { MediaImage } from "./media-image";
import { SectionHeading } from "./section-heading";

const EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

function ProductCard({
  product,
  inCart,
  onOpen,
  onAdd,
  onRemove,
}: {
  product: ShopProduct;
  inCart: boolean;
  onOpen: () => void;
  onAdd: () => void;
  onRemove: () => void;
}) {
  return (
    <article className="group flex flex-col overflow-hidden rounded-[22px] border border-white/10 bg-[#141416] transition-colors duration-300 hover:border-white/25">
      <button
        type="button"
        onClick={onOpen}
        aria-label={`${product.title} — подробнее`}
        className="relative block aspect-square w-full overflow-hidden bg-white/[0.03] text-left"
      >
        <MediaImage
          image={{
            src: product.image,
            srcSet: product.imageSrcSet,
            webpSrcSet: product.imageWebpSrcSet,
            width: product.imageWidth,
            height: product.imageHeight,
            alt: product.imageAlt,
          }}
          sizes="(min-width: 1280px) 300px, (min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
          className="h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.04]"
        />

        {product.badge && (
          <span className="absolute left-3 top-3 rounded-full bg-accent px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-[0.06em] text-[#17130f]">
            {product.badge}
          </span>
        )}

        <span
          className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          aria-hidden
        />
      </button>

      <div className="flex flex-1 flex-col p-4">
        <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink/40">
          {product.category}
        </span>

        <button
          type="button"
          onClick={onOpen}
          className="mt-1.5 text-left font-display text-[16.5px] font-medium leading-[1.25] tracking-[-0.02em] text-ink transition-colors duration-300 hover:text-accent"
        >
          {product.title}
        </button>

        <div className="mt-auto flex items-end justify-between gap-3 pt-4">
          <div className="min-w-0">
            <div className="text-[16px] font-semibold text-ink">{formatPrice(product.price)}</div>
            {product.oldPrice > product.price && (
              <div className="text-[12px] text-ink/35 line-through">
                {formatPrice(product.oldPrice)}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={inCart ? onRemove : onAdd}
            aria-label={
              inCart
                ? `Убрать ${product.title} из корзины`
                : `Добавить ${product.title} в корзину`
            }
            className={clsx(
              "inline-flex h-9 min-w-[112px] shrink-0 items-center justify-center gap-1.5 rounded-full border px-3.5 text-[12px] font-semibold transition-colors duration-300",
              inCart
                ? "border-accent bg-accent text-[#17130f] hover:border-[#ff8140] hover:bg-[#ff8140]"
                : "border-white/15 text-ink/75 hover:border-accent hover:bg-accent hover:text-[#17130f]"
            )}
          >
            {inCart ? <Check className="h-3.5 w-3.5" /> : <Cart className="h-3.5 w-3.5" />}
            {inCart ? "Убрать" : "В корзину"}
          </button>
        </div>
      </div>
    </article>
  );
}

function ProductDialog({
  product,
  inCart,
  onClose,
  onAdd,
  onBuy,
  onRemove,
}: {
  product: ShopProduct;
  inCart: boolean;
  onClose: () => void;
  onAdd: (qty: number) => void;
  onBuy: (qty: number) => void;
  onRemove: () => void;
}) {
  const [qty, setQty] = useState(1);
  const [activeImage, setActiveImage] = useState(0);
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const restoreRef = useRef<HTMLElement | null>(null);
  const titleId = useId();
  const reduce = useReducedMotion();

  const images = useMemo(() => {
    if (product.gallery.length) return product.gallery;
    return [
      {
        src: product.image,
        srcSet: product.imageSrcSet,
        webpSrcSet: product.imageWebpSrcSet,
        width: product.imageWidth,
        height: product.imageHeight,
        alt: product.imageAlt,
      },
    ];
  }, [product]);

  const image = images[Math.min(activeImage, images.length - 1)];

  useEffect(() => {
    setQty(1);
    setActiveImage(0);
  }, [product.id]);

  useEffect(() => {
    restoreRef.current = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const focusTimer = window.setTimeout(() => closeRef.current?.focus(), 60);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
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
  }, [onClose]);

  return (
    <motion.div
      className="fixed inset-0 z-[130] flex items-stretch justify-center sm:items-center sm:p-6"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
    >
      <motion.div
        className="absolute inset-0 bg-black/75 backdrop-blur-sm"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        aria-hidden
      />

      <motion.div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative flex h-[100dvh] w-full flex-col overflow-hidden border border-white/10 bg-[#111113] shadow-[0_40px_120px_rgba(0,0,0,0.7)] sm:h-auto sm:max-h-[min(880px,calc(100dvh-48px))] sm:max-w-[1000px] sm:flex-row sm:rounded-[28px]"
        initial={reduce ? false : { y: 24, opacity: 0, scale: 0.99 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        exit={reduce ? undefined : { y: 18, opacity: 0, scale: 0.995 }}
        transition={{ duration: 0.4, ease: EASE }}
      >
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Закрыть товар"
          className="absolute right-4 top-4 z-20 grid h-10 w-10 place-items-center rounded-full border border-white/20 bg-black/45 text-ink backdrop-blur-md transition-colors hover:border-white/45 hover:bg-black/60"
        >
          <Close className="h-4 w-4" />
        </button>

        <div className="relative h-[38dvh] shrink-0 overflow-hidden bg-[#0d0d0f] sm:h-auto sm:w-[48%]">
          <MediaImage
            image={{
              src: image.src,
              srcSet: image.srcSet,
              webpSrcSet: image.webpSrcSet,
              width: image.width,
              height: image.height,
              alt: image.alt ?? product.imageAlt,
            }}
            sizes="(min-width: 640px) 48vw, 100vw"
            priority
            className="h-full w-full object-cover"
          />

          {images.length > 1 && (
            <div className="absolute inset-x-3 bottom-3 flex gap-2 overflow-x-auto pb-1">
              {images.map((item, index) => (
                <button
                  key={`${item.src}-${index}`}
                  type="button"
                  onClick={() => setActiveImage(index)}
                  aria-label={`Фото ${index + 1}`}
                  aria-pressed={index === activeImage}
                  className={clsx(
                    "relative h-14 w-14 shrink-0 overflow-hidden rounded-[10px] border-2 bg-black/40 transition-colors",
                    index === activeImage ? "border-accent" : "border-white/20 hover:border-white/40"
                  )}
                >
                  <MediaImage
                    image={{ src: item.src, srcSet: item.srcSet, webpSrcSet: item.webpSrcSet, alt: "" }}
                    sizes="56px"
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-5 pb-4 sm:p-7">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink/40">
                {product.category}
              </span>
              {product.badge && (
                <span className="rounded-full bg-accent/[0.15] px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-[0.06em] text-accent">
                  {product.badge}
                </span>
              )}
            </div>

            <h2
              id={titleId}
              className="mt-3 font-display text-[24px] font-medium leading-[1.1] tracking-[-0.03em] text-ink sm:text-[30px]"
            >
              {product.title}
            </h2>

            <div className="mt-4 flex items-baseline gap-3">
              <span className="text-[24px] font-semibold text-ink">{formatPrice(product.price)}</span>
              {product.oldPrice > product.price && (
                <span className="text-[15px] text-ink/35 line-through">
                  {formatPrice(product.oldPrice)}
                </span>
              )}
            </div>

            {product.description && (
              <p className="mt-5 text-[14.5px] leading-[1.65] text-ink/65">{product.description}</p>
            )}

            {product.specs.length > 0 && (
              <ul className="mt-5 space-y-2.5 border-t border-white/10 pt-5">
                {product.specs.map((spec) => (
                  <li key={spec} className="flex items-start gap-2.5 text-[13.5px] text-ink/70">
                    <span className="mt-0.5 grid h-[18px] w-[18px] shrink-0 place-items-center rounded-full bg-accent/[0.15] text-accent">
                      <Check className="h-3 w-3" />
                    </span>
                    {spec}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="shrink-0 border-t border-white/10 bg-[#111113] p-4 pb-[calc(16px+env(safe-area-inset-bottom))] sm:p-6">
            <div className="flex items-center gap-3">
              <div className="flex h-11 shrink-0 items-center rounded-full border border-white/10 bg-white/[0.03]">
                <button
                  type="button"
                  onClick={() => setQty((value) => Math.max(1, value - 1))}
                  aria-label="Уменьшить количество"
                  className="grid h-11 w-10 place-items-center rounded-full text-ink/60 transition-colors hover:text-ink"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="min-w-[32px] text-center text-[14px] font-semibold tabular-nums text-ink">
                  {qty}
                </span>
                <button
                  type="button"
                  onClick={() => setQty((value) => Math.min(99, value + 1))}
                  aria-label="Увеличить количество"
                  className="grid h-11 w-10 place-items-center rounded-full text-ink/60 transition-colors hover:text-ink"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => onAdd(qty)}
                className="btn btn-primary h-11 flex-1 px-4 text-[13px]"
              >
                <Cart className="h-4 w-4" />
                В корзину
              </button>
            </div>

            <button
              type="button"
              onClick={() => onBuy(qty)}
              className="mt-2.5 w-full text-center text-[12.5px] text-ink/50 transition-colors hover:text-ink"
            >
              Купить сразу — открыть корзину
            </button>

            {inCart && (
              <button
                type="button"
                onClick={onRemove}
                className="mt-2 w-full text-center text-[12.5px] font-medium text-accent/85 transition-colors hover:text-accent"
              >
                Уже в корзине — убрать
              </button>
            )}
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

export function Shop({ children }: { children?: ReactNode }) {
  const { add, openCart, items, remove } = useCart();
  const [category, setCategory] = useState("Все");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("product");
    if (id && shop.products.some((product) => product.id === id)) {
      setSelectedId(id);
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;

    const url = new URL(window.location.href);
    if (selectedId) url.searchParams.set("product", selectedId);
    else url.searchParams.delete("product");

    window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
  }, [selectedId, ready]);

  const categories = useMemo(
    () => ["Все", ...Array.from(new Set(shop.products.map((product) => product.category).filter(Boolean)))],
    []
  );

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();

    return shop.products.filter((product) => {
      if (category !== "Все" && product.category !== category) return false;
      if (!needle) return true;

      return [product.title, product.category, product.description, ...product.specs]
        .join(" ")
        .toLowerCase()
        .includes(needle);
    });
  }, [category, query]);

  const selected = selectedId
    ? shop.products.find((product) => product.id === selectedId) ?? null
    : null;

  const inCartIds = useMemo(() => new Set(items.map((item) => item.id)), [items]);

  const closeProduct = useCallback(() => setSelectedId(null), []);

  const addToCart = (product: ShopProduct, qty: number) => {
    add(product.id, qty);
  };

  const buyNow = (product: ShopProduct, qty: number) => {
    add(product.id, qty);
    setSelectedId(null);
    openCart();
  };

  return (
    <section id="shop" className="section bg-base pt-7 sm:pt-9 lg:pt-12">
      <div className="shell">
        <div className="mb-7 flex flex-wrap items-center justify-between gap-3">
          <nav aria-label="Хлебные крошки" className="flex items-center gap-2 text-[12.5px]">
            <a href="/" className="text-ink/45 transition-colors hover:text-ink">
              Главная
            </a>
            <span className="text-ink/25" aria-hidden>
              /
            </span>
            <span className="text-ink/80" aria-current="page">
              Магазин
            </span>
          </nav>

          <a
            href="/"
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/15 px-3.5 text-[12.5px] font-medium text-ink/70 transition-colors hover:border-white/35 hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            На главную
          </a>
        </div>

        <SectionHeading
          eyebrow={shop.eyebrow}
          lines={shop.title}
          lead={shop.lead}
          titleAs="h1"
          action={
            <div className="rounded-[18px] border border-white/10 bg-white/[0.03] p-4 text-[12.5px] leading-[1.6] text-ink/55">
              <p>{shop.pickupNote}</p>
              <p className="mt-1">{shop.deliveryNote}</p>
            </div>
          }
        />

        <div className="sticky top-[72px] z-30 -mx-5 mt-9 border-b border-white/[0.07] bg-base/90 backdrop-blur-xl sm:-mx-8 lg:top-[80px] lg:-mx-12">
          <div className="px-5 pb-3 pt-3 sm:px-8 lg:px-12">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
                {categories.map((item) => {
                  const isActive = category === item;
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setCategory(item)}
                      aria-pressed={isActive}
                      className={clsx(
                        "shrink-0 whitespace-nowrap rounded-full px-4 py-2.5 text-[13px] font-medium transition-colors duration-300",
                        isActive
                          ? "bg-ink text-ink-dark"
                          : "border border-white/15 text-ink/55 hover:border-white/30 hover:text-ink"
                      )}
                    >
                      {item}
                    </button>
                  );
                })}
              </div>

              <label className="relative block w-full lg:max-w-[300px]">
                <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/40" />
                <input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Найти товар"
                  autoComplete="off"
                  className="h-11 w-full rounded-full border border-white/10 bg-white/[0.04] pl-11 pr-4 text-[15px] text-ink outline-none transition-colors placeholder:text-ink/45 focus:border-white/25"
                />
              </label>
            </div>

            <p className="mt-2 text-[12px] text-ink/40" aria-live="polite">
              {filtered.length
                ? `${filtered.length} ${pluralRu(filtered.length, "товар", "товара", "товаров")}`
                : "Ничего не нашлось"}
            </p>
          </div>
        </div>

        {children}

        {filtered.length === 0 ? (
          <div className="mt-6 rounded-[24px] border border-white/10 bg-white/[0.02] px-6 py-16 text-center">
            <p className="text-[16px] font-medium text-ink/80">Товаров не найдено</p>
            <p className="mt-2 text-[13.5px] text-ink/45">
              Попробуйте другой запрос или сбросьте фильтр категории.
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setCategory("Все");
              }}
              className="btn btn-outline btn-sm mt-5"
            >
              Сбросить фильтры
            </button>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filtered.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                inCart={inCartIds.has(product.id)}
                onOpen={() => setSelectedId(product.id)}
                onAdd={() => addToCart(product, 1)}
                onRemove={() => remove(product.id)}
              />
            ))}
          </div>
        )}
      </div>

      {mounted &&
        createPortal(
          <AnimatePresence>
            {selected && (
              <ProductDialog
                key={selected.id}
                product={selected}
                inCart={inCartIds.has(selected.id)}
                onClose={closeProduct}
                onAdd={(qty) => addToCart(selected, qty)}
                onBuy={(qty) => buyNow(selected, qty)}
                onRemove={() => remove(selected.id)}
              />
            )}
          </AnimatePresence>,
          document.body
        )}
    </section>
  );
}
