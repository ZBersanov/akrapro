"use client";

import clsx from "clsx";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { works, type Work } from "@/lib/content";
import { pluralRu } from "@/lib/plural";
import { ArrowRight, ArrowUpRight, Grid } from "./icons";
import { MediaImage } from "./media-image";
import { Reveal } from "./reveal";
import { SectionHeading } from "./section-heading";

const EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

const filters = ["Все", "Полировка", "Керамика", "Оклейка", "Детейлинг", "Салон"] as const;

const ratios = [
  "aspect-[4/5]",
  "aspect-[4/3]",
  "aspect-[3/4]",
  "aspect-[16/11]",
  "aspect-[4/5]",
  "aspect-[16/10]",
  "aspect-[3/4]",
  "aspect-[4/3]",
];

function WorkCard({
  work,
  onOpen,
  className,
  sizes,
}: {
  work: Work;
  onOpen: () => void;
  className: string;
  sizes: string;
}) {
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`${work.title} — ${work.tag}. Открыть проект`}
      className={clsx(
        "group relative block w-full overflow-hidden rounded-[24px] text-left",
        className
      )}
    >
      <MediaImage
        image={{
          src: work.src,
          srcSet: work.srcSet,
          webpSrcSet: work.webpSrcSet,
          width: work.width,
          height: work.height,
          alt: work.alt,
        }}
        sizes={sizes}
        className="img-cover absolute inset-0"
      />
      <span
        className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-black/10"
        aria-hidden
      />
      <span className="absolute inset-x-0 bottom-0 block p-4 sm:p-5">
        <span className="block font-display text-[21px] font-medium leading-none tracking-[-0.03em] text-white sm:text-[24px]">
          {work.title}
        </span>
        <span className="mt-2 flex items-center justify-between gap-3">
          <span className="text-[13px] text-white/65">{work.meta}</span>
          <span className="grid h-8 w-8 place-items-center rounded-full border border-white/20 bg-black/25 text-white/80 backdrop-blur-sm transition-all duration-300 group-hover:border-white/40 group-hover:bg-white group-hover:text-ink-dark">
            <ArrowUpRight className="h-3.5 w-3.5" />
          </span>
        </span>
      </span>
    </button>
  );
}

export function Portfolio() {
  const [filter, setFilter] = useState<(typeof filters)[number]>("Все");
  const [selected, setSelected] = useState<number | null>(null);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const galleryCloseRef = useRef<HTMLButtonElement>(null);
  const selectedRef = useRef<number | null>(null);

  const filtered = filter === "Все" ? works : works.filter((w) => w.tag === filter);
  const current = selected !== null ? filtered[selected] : null;

  useEffect(() => {
    selectedRef.current = selected;
  }, [selected]);

  useEffect(() => setMounted(true), []);

  // Lightbox lock
  useEffect(() => {
    if (selected === null) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const focusTimer = window.setTimeout(() => closeRef.current?.focus(), 50);

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSelected(null);
      if (event.key === "ArrowRight")
        setSelected((prev) => (prev === null ? prev : (prev + 1) % filtered.length));
      if (event.key === "ArrowLeft")
        setSelected((prev) =>
          prev === null ? prev : (prev - 1 + filtered.length) % filtered.length
        );
    };

    window.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [selected, filtered.length]);

  // Full-screen gallery lock
  useEffect(() => {
    if (!galleryOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const focusTimer = window.setTimeout(() => galleryCloseRef.current?.focus(), 50);

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && selectedRef.current === null) setGalleryOpen(false);
    };

    window.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [galleryOpen]);

  return (
    <section id="portfolio" className="section bg-base">
      <div className="shell">
        <SectionHeading
          eyebrow="Работы"
          lines={["Машины, которым", "вернули характер"]}
          lead="Реальные автомобили, которые прошли через студию. Полировка, керамика, оклейка и подготовка к выдаче — без ретуши и фильтров."
        />

        <Reveal className="mt-10 sm:mt-12">
          <div className="flex flex-wrap items-center gap-2">
            {filters.map((tag) => {
              const isActive = filter === tag;
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => {
                    setFilter(tag);
                    setSelected(null);
                  }}
                  aria-pressed={isActive}
                  className={clsx(
                    "shrink-0 rounded-full px-4 py-2.5 text-[13px] font-medium transition-colors duration-300",
                    isActive
                      ? "bg-ink text-ink-dark"
                      : "border border-white/15 text-ink/55 hover:border-white/30 hover:text-ink"
                  )}
                >
                  {tag}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setGalleryOpen(true)}
              className="mt-1 inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-full border border-white/15 px-4 py-2.5 text-[13px] font-medium text-ink/70 transition-colors hover:border-white/30 hover:text-ink sm:hidden"
            >
              <Grid className="h-4 w-4" />
              Галерея работ
            </button>
          </div>
        </Reveal>

        {filtered.length === 0 ? (
          <p className="py-20 text-center text-muted">В этой категории пока нет проектов.</p>
        ) : (
          <>
            {/* Mobile swipe carousel */}
            <div className="mt-5 sm:hidden">
              <div className="no-scrollbar -mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-2">
                {filtered.map((work, i) => (
                  <WorkCard
                    key={`${work.index}-${work.title}`}
                    work={work}
                    onOpen={() => setSelected(i)}
                    className="aspect-[4/5] w-[82vw] max-w-[330px] shrink-0 snap-start"
                    sizes="82vw"
                  />
                ))}
              </div>
              <p className="mt-3 text-[12.5px] text-ink/40">
                Свайпните в сторону или откройте всю галерею.
              </p>
            </div>

            {/* Desktop masonry */}
            <motion.div
              key={`desktop-${filter}`}
              initial={false}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: EASE }}
              className="mt-5 hidden columns-2 gap-5 sm:block"
            >
              {filtered.map((work, i) => (
                <Reveal
                  key={`desktop-${work.index}-${work.title}`}
                  delay={Math.min(i * 0.03, 0.12)}
                  className="mb-5 break-inside-avoid"
                >
                  <WorkCard
                    work={work}
                    onOpen={() => setSelected(i)}
                    className={ratios[i % ratios.length]}
                    sizes="(min-width: 1024px) 48vw, 50vw"
                  />
                </Reveal>
              ))}
            </motion.div>
          </>
        )}
      </div>

      {/* Full-screen mobile gallery */}
      {mounted &&
        createPortal(
          <AnimatePresence>
            {galleryOpen && (
              <motion.div
                className="fixed inset-0 z-[110] flex flex-col bg-base"
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 16 }}
                transition={{ duration: 0.35, ease: EASE }}
                role="dialog"
                aria-modal="true"
                aria-label="Галерея работ"
              >
                <div className="flex h-[68px] shrink-0 items-center justify-between border-b border-white/10 px-5 sm:px-8">
                  <div>
                    <div className="font-display text-[19px] font-medium tracking-[-0.03em] text-ink">
                      Галерея работ
                    </div>
                    <div className="mt-0.5 text-[12.5px] text-ink/45">
                      {filtered.length} {pluralRu(filtered.length, "проект", "проекта", "проектов")}{" "}
                      · {filter}
                    </div>
                  </div>
                  <button
                    ref={galleryCloseRef}
                    type="button"
                    onClick={() => setGalleryOpen(false)}
                    aria-label="Закрыть галерею"
                    className="grid h-10 w-10 place-items-center rounded-full border border-white/15 text-ink transition-colors hover:border-white/35"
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

                <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                    {filtered.map((work, i) => (
                      <button
                        key={`gallery-${work.index}-${work.title}`}
                        type="button"
                        onClick={() => setSelected(i)}
                        aria-label={`${work.title} — открыть`}
                        className="group relative block aspect-[4/5] overflow-hidden rounded-[16px] text-left"
                      >
                        <MediaImage
                          image={{
                            src: work.src,
                            srcSet: work.srcSet,
                            webpSrcSet: work.webpSrcSet,
                            width: work.width,
                            height: work.height,
                            alt: work.alt,
                          }}
                          sizes="(min-width: 768px) 25vw, 50vw"
                          className="img-cover absolute inset-0"
                        />
                        <span
                          className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/5 to-transparent"
                          aria-hidden
                        />
                        <span className="absolute inset-x-0 bottom-0 p-3">
                          <span className="block font-display text-[14px] font-medium leading-tight tracking-[-0.02em] text-white">
                            {work.title}
                          </span>
                          <span className="mt-1 block text-[12.5px] text-white/60">
                            {work.meta}
                          </span>
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}

      {/* Lightbox */}
      {mounted &&
        createPortal(
          <AnimatePresence>
            {current && (
              <motion.div
                className="fixed inset-0 z-[120] flex flex-col bg-[#080809]/95"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.3 }}
                role="dialog"
                aria-modal="true"
                aria-label={`${current.title} — ${current.tag}`}
              >
                <div className="flex items-center justify-between gap-4 px-5 py-4 sm:px-8">
                  <div>
                    <div className="font-display text-[20px] font-medium leading-none tracking-[-0.03em] text-ink sm:text-[24px]">
                      {current.title}
                    </div>
                    <div className="mt-1.5 text-[12.5px] text-ink/45">
                      {current.tag} · {current.meta}
                    </div>
                  </div>
                  <button
                    ref={closeRef}
                    type="button"
                    onClick={() => setSelected(null)}
                    aria-label="Закрыть просмотр"
                    className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-white/15 text-ink transition-colors hover:border-white/35"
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

                <div className="relative flex min-h-0 flex-1 items-center justify-center px-4 pb-4 sm:px-8">
                  <motion.div
                    key={current.index}
                    initial={{ opacity: 0, scale: 0.99 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.45, ease: EASE }}
                    className="flex min-h-0 max-h-full max-w-full items-center justify-center"
                  >
                    <MediaImage
                      image={{
                        src: current.src,
                        srcSet: current.srcSet,
                        webpSrcSet: current.webpSrcSet,
                        width: current.width,
                        height: current.height,
                        alt: current.alt,
                      }}
                      sizes="100vw"
                      priority
                      className="max-h-full max-w-full rounded-[16px] object-contain"
                    />
                  </motion.div>

                  <button
                    type="button"
                    onClick={() =>
                      setSelected((prev) =>
                        prev === null ? prev : (prev - 1 + filtered.length) % filtered.length
                      )
                    }
                    aria-label="Предыдущий проект"
                    className="absolute left-3 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full border border-white/15 bg-black/40 text-ink backdrop-blur-md transition-colors hover:border-white/35 sm:left-5"
                  >
                    <ArrowRight className="h-4 w-4 rotate-180" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setSelected((prev) => (prev === null ? prev : (prev + 1) % filtered.length))
                    }
                    aria-label="Следующий проект"
                    className="absolute right-3 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full border border-white/15 bg-black/40 text-ink backdrop-blur-md transition-colors hover:border-white/35 sm:right-5"
                  >
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>

                <div className="flex items-center justify-between border-t border-white/10 px-5 py-4 sm:px-8">
                  <span className="text-[12.5px] text-ink/40">
                    {filter} · {filtered.length}{" "}
                    {pluralRu(filtered.length, "проект", "проекта", "проектов")}
                  </span>
                  <span className="text-[12.5px] text-ink/40">
                    {(selected ?? 0) + 1} / {filtered.length}
                  </span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </section>
  );
}
