"use client";

import { useEffect, useState } from "react";
import clsx from "clsx";
import { AnimatePresence, motion } from "motion/react";
import { services } from "@/lib/content";
import { ArrowUpRight, Check, Close, Plus } from "./icons";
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
      <div className="flex items-center justify-between gap-4">
        <span className="text-[15px] font-semibold text-ink">Ваша программа</span>
        <span className="text-[12.5px] text-ink/45">
          {selected.length
            ? `${selected.length} ${pluralRu(selected.length, "услуга", "услуги", "услуг")}`
            : "не выбрано"}
        </span>
      </div>

      {selected.length ? (
        <>
          <ul className="no-scrollbar mt-4 max-h-[220px] space-y-2.5 overflow-y-auto pr-1">
            {selected.map((item) => (
              <li
                key={item.name}
                className="flex items-start justify-between gap-3 text-[14px] leading-snug text-ink/80"
              >
                <span className="min-w-0">
                  <span className="block">{item.name}</span>
                  <span className="mt-0.5 block text-[12.5px] text-ink/40">{item.price}</span>
                </span>
                <button
                  type="button"
                  onClick={() => onRemove(item.name)}
                  aria-label={`Убрать ${item.name}`}
                  className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full text-ink/35 transition-colors hover:bg-white/10 hover:text-ink"
                >
                  <Close className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-[12.5px] leading-[1.5] text-ink/40">
            Стоимость и сроки уточним после осмотра автомобиля.
          </p>
          <a href="#contacts" className="btn btn-primary mt-4 w-full">
            Записаться
            <ArrowUpRight className="h-4 w-4" />
          </a>
          <button
            type="button"
            onClick={onClear}
            className="mt-3 w-full text-[12.5px] text-ink/40 transition-colors hover:text-ink"
          >
            Очистить программу
          </button>
        </>
      ) : (
        <p className="mt-3 text-[14px] leading-[1.6] text-ink/50">
          Нажмите на нужные услуги — они появятся здесь. Можно выбрать несколько из разных
          категорий, затем открыть заявку: выбранные услуги подставятся в форму автоматически.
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
        <img
          key={group.id}
          src={group.image}
          alt=""
          loading="lazy"
          decoding="async"
          className={clsx(
            "absolute inset-0 h-full w-full object-cover transition-all duration-700",
            active === i ? "scale-100 opacity-100" : "scale-105 opacity-0"
          )}
        />
      ))}
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 p-5">
        <span className="text-[12.5px] font-medium text-white/70">{current.tag}</span>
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
          lead="Выберите конкретные работы: полировку, керамику, оклейку или что-то ещё. Соберём программу и назовём стоимость после осмотра автомобиля."
        />

        {/* Category tabs */}
        <div
          role="group"
          aria-label="Категории услуг"
          className="mt-10 flex flex-wrap gap-2 sm:mt-12"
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
                  "rounded-full px-4 py-2.5 text-[13.5px] font-medium transition-colors duration-300 sm:px-5",
                  isActive
                    ? "bg-ink text-ink-dark"
                    : "border border-white/15 text-ink/60 hover:border-white/30 hover:text-ink"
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
              <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2 border-b border-white/10 pb-4">
                <p className="max-w-[52ch] text-[14px] leading-[1.6] text-ink/50">
                  {current.summary}
                </p>
                <span className="text-[12.5px] text-ink/35">
                  {current.items.length}{" "}
                  {pluralRu(current.items.length, "услуга", "услуги", "услуг")}
                </span>
              </div>

              <p className="mt-5 text-[13.5px] leading-[1.5] text-ink/40">
                Нажмите на услугу, чтобы добавить её в программу. Можно выбрать несколько.
              </p>

              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={current.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.25, ease: EASE }}
                >
                  <ul className="mt-3 border-t border-white/10">
                    {current.items.map((item) => {
                      const isSelected = selected.includes(item.name);
                      return (
                        <li key={item.name}>
                          <button
                            type="button"
                            onClick={() => toggle(item.name)}
                            aria-pressed={isSelected}
                            className={clsx(
                              "group flex w-full items-center gap-4 border-b border-white/10 px-1 py-4 text-left transition-colors duration-300 hover:bg-white/[0.03] sm:gap-5 sm:px-3 sm:py-5",
                              isSelected && "bg-white/[0.04]"
                            )}
                          >
                            <span
                              className={clsx(
                                "grid h-6 w-6 shrink-0 place-items-center rounded-full border transition-all duration-300",
                                isSelected
                                  ? "border-accent bg-accent text-[#17130f]"
                                  : "border-white/20 text-ink/40 group-hover:border-white/40 group-hover:text-ink"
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
                                "min-w-0 flex-1 text-[14.5px] leading-snug transition-colors duration-300 sm:text-[15px]",
                                isSelected ? "text-ink" : "text-ink/75 group-hover:text-ink"
                              )}
                            >
                              {item.name}
                            </span>

                            <span className="shrink-0 text-[13.5px] font-medium text-ink/50 sm:text-[14px]">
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
