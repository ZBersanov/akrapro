"use client";

import { useEffect, useState } from "react";
import clsx from "clsx";
import { AnimatePresence, motion } from "motion/react";
import { services } from "@/lib/content";
import { ArrowUpRight, Check, Close, Plus } from "./icons";
import { MediaImage } from "./media-image";
import { readSelection, writeSelection, SELECTION_EVENT } from "@/lib/selection";
import { allServiceNames, serviceEntries } from "@/lib/service-catalog";
import { pluralRu } from "@/lib/plural";
import { SectionHeading } from "./section-heading";

const EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

type SelectedService = { name: string; price: string };

function ProgramSummary({
  selected,
  onRemove,
  onClear,
  className,
}: {
  selected: SelectedService[];
  onRemove: (name: string) => void;
  onClear: () => void;
  className?: string;
}) {
  return (
    <div
      className={clsx(
        "rounded-[24px] border border-white/10 bg-[#141416] p-5 sm:p-6",
        className
      )}
    >
      <div className="flex items-baseline justify-between gap-4">
        <span className="text-[15px] font-semibold text-ink">Ваша программа</span>
        <span
          className={clsx(
            "text-[13px] font-semibold",
            selected.length ? "text-accent" : "text-ink/40"
          )}
        >
          {selected.length
            ? `${selected.length} ${pluralRu(selected.length, "услуга", "услуги", "услуг")}`
            : "не выбрано"}
        </span>
      </div>

      {selected.length ? (
        <>
          <ul className="no-scrollbar mt-4 max-h-[240px] space-y-3 overflow-y-auto pr-1">
            {selected.map((item) => (
              <li key={item.name} className="flex items-start justify-between gap-3">
                <span className="min-w-0 text-[14.5px] leading-snug text-ink/85">
                  {item.name}
                  <span className="mt-0.5 block text-[13px] font-medium text-ink/50">
                    {item.price}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => onRemove(item.name)}
                  aria-label={`Убрать ${item.name}`}
                  className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-ink/45 transition-colors hover:bg-white/10 hover:text-ink"
                >
                  <Close className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-[13.5px] leading-[1.55] text-ink/55">
            Точную стоимость назовём после осмотра.
          </p>
          <a href="#contacts" className="btn btn-primary mt-4 w-full">
            Записаться
            <ArrowUpRight className="h-4 w-4" />
          </a>
          <button
            type="button"
            onClick={onClear}
            className="mt-3 w-full py-1 text-[13px] text-ink/45 transition-colors hover:text-ink"
          >
            Очистить
          </button>
        </>
      ) : (
        <p className="mt-3 text-[14.5px] leading-[1.55] text-ink/60">
          Отметьте нужное — можно несколько услуг.
        </p>
      )}
    </div>
  );
}

export function Services() {
  const [active, setActive] = useState(0);
  const [selected, setSelected] = useState<string[]>([]);

  const current = services[active];

  useEffect(() => {
    const sync = () => setSelected(readSelection().filter((name) => allServiceNames.has(name)));
    sync();
    window.addEventListener(SELECTION_EVENT, sync);
    return () => window.removeEventListener(SELECTION_EVENT, sync);
  }, []);

  const selectedDetails: SelectedService[] = selected
    .map((name) => {
      const item = serviceEntries.find((entry) => entry.name === name);
      return item ? { name: item.name, price: item.price } : null;
    })
    .filter((item): item is SelectedService => item !== null);

  const toggle = (name: string) => {
    const next = selected.includes(name)
      ? selected.filter((item) => item !== name)
      : [...selected, name];
    setSelected(next);
    writeSelection(next);
  };

  const clear = () => {
    setSelected([]);
    writeSelection([]);
  };

  const preview = (
    <div className="relative aspect-[16/9] overflow-hidden rounded-[22px] lg:aspect-[16/10] lg:rounded-[24px]">
      {services.map((group, i) => (
        <MediaImage
          key={group.id}
          image={{
            src: group.image,
            srcSet: group.imageSrcSet,
            webpSrcSet: group.imageWebpSrcSet,
            sizes: group.imageSizes,
            width: group.imageWidth,
            height: group.imageHeight,
            alt: group.imageAlt,
          }}
          sizes="(min-width: 1024px) 48vw, 100vw"
          className={clsx(
            "absolute inset-0 h-full w-full object-cover transition-all duration-700",
            active === i ? "scale-100 opacity-100" : "scale-105 opacity-0"
          )}
        />
      ))}
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 p-5">
        <span className="text-[12.5px] font-medium text-white/75">
          {current.tag} · {current.items.length}{" "}
          {pluralRu(current.items.length, "услуга", "услуги", "услуг")}
        </span>
        <span className="mt-1 block font-display text-[22px] font-medium leading-tight tracking-[-0.03em] text-white">
          {current.title}
        </span>
      </div>
    </div>
  );

  return (
    <section id="services" className="section bg-base">
      <div className="shell">
        <SectionHeading
          eyebrow="Услуги"
          lines={["Полный цикл", "ухода за авто"]}
          lead="Полировка, керамика, оклейка и защита. Соберите программу — стоимость назовём после осмотра."
        />

        {/* Category tabs */}
        <div
          role="group"
          aria-label="Категории услуг"
          className="no-scrollbar -mx-5 mt-9 flex gap-2 overflow-x-auto px-5 pb-1 sm:mx-0 sm:mt-12 sm:flex-wrap sm:overflow-visible sm:px-0"
        >
          {services.map((group, i) => {
            const isActive = active === i;
            return (
              <button
                key={group.id}
                type="button"
                aria-pressed={isActive}
                onClick={() => setActive(i)}
                className={clsx(
                  "shrink-0 whitespace-nowrap rounded-full px-4 py-2.5 text-[13.5px] font-medium transition-colors duration-300 sm:px-5",
                  isActive
                    ? "bg-ink text-ink-dark"
                    : "border border-white/15 text-ink/65 hover:border-white/30 hover:text-ink"
                )}
              >
                {group.title}
              </button>
            );
          })}
        </div>

        <div className="mt-6 grid gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-7">
            <div className="lg:hidden">{preview}</div>

            <div className="mt-6 lg:mt-0">
              <p className="max-w-[52ch] text-[15.5px] leading-[1.55] text-ink/80 sm:text-[16px]">
                {current.summary}
              </p>

              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={current.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.25, ease: EASE }}
                >
                  <ul className="mt-4 divide-y divide-white/10 overflow-hidden rounded-2xl border border-white/10">
                    {current.items.map((item) => {
                      const isSelected = selected.includes(item.name);
                      return (
                        <li key={item.name}>
                          <button
                            type="button"
                            onClick={() => toggle(item.name)}
                            aria-pressed={isSelected}
                            className={clsx(
                              "group flex w-full items-center gap-3.5 px-4 py-4 text-left transition-colors duration-300 sm:gap-4 sm:px-5 sm:py-5",
                              isSelected ? "bg-accent/[0.08]" : "hover:bg-white/[0.04]"
                            )}
                          >
                            <span
                              className={clsx(
                                "grid h-7 w-7 shrink-0 place-items-center rounded-full border transition-all duration-300",
                                isSelected
                                  ? "border-accent bg-accent text-[#17130f]"
                                  : "border-white/25 text-ink/50 group-hover:border-white/45 group-hover:text-ink"
                              )}
                              aria-hidden
                            >
                              {isSelected ? (
                                <Check className="h-3.5 w-3.5" />
                              ) : (
                                <Plus className="h-3.5 w-3.5" />
                              )}
                            </span>

                            <span
                              className={clsx(
                                "min-w-0 flex-1 text-[15px] leading-snug transition-colors duration-300 sm:text-[16px]",
                                isSelected ? "text-ink" : "text-ink/85 group-hover:text-ink"
                              )}
                            >
                              {item.name}
                            </span>

                            <span className="shrink-0 text-[14px] font-semibold text-ink/75 sm:text-[15px]">
                              {item.price}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </motion.div>
              </AnimatePresence>

              <ProgramSummary
                className="mt-6 lg:hidden"
                selected={selectedDetails}
                onRemove={toggle}
                onClear={clear}
              />
            </div>
          </div>

          {/* Desktop preview + summary */}
          <div className="hidden lg:col-span-5 lg:block">
            <div className="sticky top-24">
              {preview}
              <ProgramSummary
                className="mt-4"
                selected={selectedDetails}
                onRemove={toggle}
                onClear={clear}
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
