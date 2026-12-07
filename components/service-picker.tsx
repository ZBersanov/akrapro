"use client";

import clsx from "clsx";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { services } from "@/lib/content";
import { extraServices } from "@/lib/service-catalog";
import { Check, ChevronDown, Close, Search } from "./icons";

const EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

type PickerGroup = {
  id: string;
  title: string;
  items: { name: string; price: string }[];
};

const groups: PickerGroup[] = [
  ...services.map((group) => ({
    id: group.id,
    title: group.title,
    items: group.items,
  })),
  {
    id: "extra",
    title: "Дополнительно",
    items: extraServices.map((item) => ({ name: item.name, price: item.price })),
  },
];

function countLabel(count: number) {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return "услуга";
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return "услуги";
  return "услуг";
}

export function ServicePicker({
  selected,
  onChange,
  label = "Услуги",
  hint = "Можно выбрать сразу несколько услуг",
}: {
  selected: string[];
  onChange: (next: string[]) => void;
  label?: string;
  hint?: string;
}) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [draft, setDraft] = useState<string[]>(selected);
  const [query, setQuery] = useState("");
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const restoreRef = useRef<HTMLElement | null>(null);
  const titleId = useId();
  const reduce = useReducedMotion();

  useEffect(() => setMounted(true), []);

  const selectedSet = useMemo(() => new Set(draft), [draft]);

  const filteredGroups = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return groups;

    return groups
      .map((group) => ({
        ...group,
        items: group.items.filter(
          (item) =>
            item.name.toLowerCase().includes(needle) ||
            group.title.toLowerCase().includes(needle)
        ),
      }))
      .filter((group) => group.items.length > 0);
  }, [query]);

  const totalVisible = filteredGroups.reduce((sum, group) => sum + group.items.length, 0);

  const openPicker = () => {
    restoreRef.current = document.activeElement as HTMLElement | null;
    setDraft(selected);
    setQuery("");
    setOpen(true);
  };

  const closePicker = () => {
    setOpen(false);
    window.setTimeout(() => restoreRef.current?.focus?.(), 30);
  };

  const commit = () => {
    onChange(draft);
    setOpen(false);
    window.setTimeout(() => restoreRef.current?.focus?.(), 30);
  };

  const toggle = (name: string) => {
    setDraft((prev) =>
      prev.includes(name) ? prev.filter((item) => item !== name) : [...prev, name]
    );
  };

  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const focusTimer = window.setTimeout(() => closeRef.current?.focus(), 50);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closePicker();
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
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={openPicker}
        aria-haspopup="dialog"
        aria-expanded={open}
        className="group flex w-full items-center justify-between gap-4 rounded-[16px] border border-white/10 bg-white/[0.04] px-4 py-3.5 text-left transition-colors hover:border-white/20 hover:bg-white/[0.06]"
      >
        <span className="min-w-0">
          <span className="block text-[12.5px] font-medium text-ink/55">{label}</span>
          <span className="mt-0.5 block truncate text-[15px] text-ink/90">
            {selected.length
              ? `Выбрано ${selected.length} ${countLabel(selected.length)}`
              : "Выберите услуги"}
          </span>
        </span>
        <span className="flex shrink-0 items-center gap-2">
          {selected.length > 0 && (
            <span className="grid h-6 min-w-6 place-items-center rounded-full bg-accent px-1.5 text-[12px] font-bold text-[#17130f]">
              {selected.length}
            </span>
          )}
          <ChevronDown className="h-4 w-4 text-ink/55 transition-transform duration-300 group-hover:translate-y-0.5" />
        </span>
      </button>

      <p className="mt-1.5 text-[12px] leading-[1.5] text-ink/40">{hint}</p>

      {mounted &&
        createPortal(
          <AnimatePresence>
            {open && (
              <motion.div
                className="fixed inset-0 z-[130] flex items-end justify-center sm:items-center sm:p-6"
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
                  onClick={closePicker}
                  aria-hidden
                />

                <motion.div
                  ref={panelRef}
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby={titleId}
                  className="relative flex h-[92dvh] w-full flex-col overflow-hidden rounded-t-[28px] border border-white/10 bg-[#111113] shadow-[0_40px_120px_rgba(0,0,0,0.7)] sm:h-auto sm:max-h-[min(760px,calc(100dvh-48px))] sm:max-w-[720px] sm:rounded-[28px]"
                  initial={reduce ? false : { y: 40, opacity: 0, scale: 0.99 }}
                  animate={{ y: 0, opacity: 1, scale: 1 }}
                  exit={reduce ? undefined : { y: 30, opacity: 0, scale: 0.995 }}
                  transition={{ duration: 0.4, ease: EASE }}
                >
                  <div className="flex shrink-0 items-start justify-between gap-4 border-b border-white/10 px-5 pb-4 pt-5 sm:px-7 sm:pt-6">
                    <div className="min-w-0">
                      <h2
                        id={titleId}
                        className="font-display text-[20px] font-medium leading-tight tracking-[-0.03em] text-ink sm:text-[24px]"
                      >
                        Выберите услуги
                      </h2>
                      <p className="mt-1 text-[13px] leading-[1.5] text-ink/50">
                        Отметьте нужное — можно выбрать несколько из разных категорий.
                      </p>
                    </div>
                    <button
                      ref={closeRef}
                      type="button"
                      onClick={closePicker}
                      aria-label="Закрыть выбор услуг"
                      className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-white/15 text-ink transition-colors hover:border-white/35 hover:bg-white/5"
                    >
                      <Close className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="shrink-0 px-5 pt-4 sm:px-7">
                    <label className="relative block">
                      <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/40" />
                      <input
                        type="search"
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        placeholder="Найти услугу"
                        autoComplete="off"
                        className="h-12 w-full rounded-[14px] border border-white/10 bg-white/[0.04] pl-11 pr-4 text-[16px] text-ink outline-none transition-colors placeholder:text-ink/45 focus:border-white/25"
                      />
                    </label>
                  </div>

                  <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-4 pt-3 sm:px-5">
                    {filteredGroups.length === 0 ? (
                      <p className="px-4 py-10 text-center text-[14px] text-ink/45">
                        Ничего не нашлось. Попробуйте другое слово.
                      </p>
                    ) : (
                      filteredGroups.map((group) => (
                        <section key={group.id} className="mb-4 last:mb-0">
                          <h3 className="sticky top-0 z-10 bg-[#111113]/95 px-2 py-2 text-[11.5px] font-semibold uppercase tracking-[0.12em] text-ink/40 backdrop-blur">
                            {group.title}
                          </h3>
                          <div className="space-y-1">
                            {group.items.map((item) => {
                              const isSelected = selectedSet.has(item.name);
                              return (
                                <button
                                  key={item.name}
                                  type="button"
                                  onClick={() => toggle(item.name)}
                                  aria-pressed={isSelected}
                                  className={clsx(
                                    "flex min-h-[56px] w-full items-center gap-3.5 rounded-[14px] px-3 py-3 text-left transition-colors sm:gap-4 sm:px-3.5",
                                    isSelected
                                      ? "bg-accent/[0.12] ring-1 ring-inset ring-accent/35"
                                      : "hover:bg-white/[0.05]"
                                  )}
                                >
                                  <span
                                    className={clsx(
                                      "grid h-7 w-7 shrink-0 place-items-center rounded-[9px] border transition-colors",
                                      isSelected
                                        ? "border-accent bg-accent text-[#17130f]"
                                        : "border-white/20 text-transparent"
                                    )}
                                    aria-hidden
                                  >
                                    <Check className="h-4 w-4" />
                                  </span>
                                  <span className="min-w-0 flex-1">
                                    <span
                                      className={clsx(
                                        "block text-[14.5px] leading-[1.35] sm:text-[15px]",
                                        isSelected ? "text-ink" : "text-ink/80"
                                      )}
                                    >
                                      {item.name}
                                    </span>
                                    <span className="mt-0.5 block text-[12.5px] text-ink/40">
                                      {item.price}
                                    </span>
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </section>
                      ))
                    )}
                  </div>

                  <div className="shrink-0 border-t border-white/10 bg-[#111113] px-5 pb-[calc(16px+env(safe-area-inset-bottom))] pt-4 sm:px-7 sm:pb-5">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[13px] text-ink/50" aria-live="polite">
                        {draft.length
                          ? `Выбрано ${draft.length} ${countLabel(draft.length)}`
                          : `Доступно ${totalVisible} ${countLabel(totalVisible)}`}
                      </span>
                      <div className="flex items-center gap-2">
                        {draft.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setDraft([])}
                            className="rounded-full px-3 py-2 text-[13px] text-ink/45 transition-colors hover:text-ink"
                          >
                            Очистить
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={commit}
                          className="btn btn-primary h-[44px] px-6 text-[13.5px]"
                        >
                          Готово
                        </button>
                      </div>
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
