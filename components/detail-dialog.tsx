"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useId, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { MediaImage, type MediaImageAsset } from "./media-image";

const EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

export function DetailDialog({
  open,
  onClose,
  eyebrow,
  title,
  description,
  image,
  imageAlt,
  imageTag,
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  eyebrow: string;
  title: string;
  description: string;
  image: MediaImageAsset;
  imageAlt: string;
  imageTag?: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const reduce = useReducedMotion();
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return;

    const previousFocus = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusTimer = window.setTimeout(() => closeRef.current?.focus(), 60);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onCloseRef.current();
        return;
      }

      if (event.key !== "Tab" || !panelRef.current) return;

      const focusable = Array.from(
        panelRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])'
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
      previousFocus?.focus?.();
    };
  }, [open]);

  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[120] flex items-stretch justify-center sm:items-center sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
        >
          <motion.div
            className="absolute inset-0 bg-black/70 backdrop-blur-md"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            onClick={onClose}
            aria-hidden
          />

          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            className="relative flex h-[100dvh] w-full flex-col overflow-hidden bg-[#111113] sm:h-auto sm:max-h-[calc(100dvh-48px)] sm:max-w-[1040px] sm:rounded-[28px] sm:border sm:border-white/10"
            initial={reduce ? false : { opacity: 0, y: 28, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? undefined : { opacity: 0, y: 18, scale: 0.995 }}
            transition={{ duration: 0.45, ease: EASE }}
          >
            <button
              ref={closeRef}
              type="button"
              onClick={onClose}
              aria-label="Закрыть"
              className="absolute right-4 top-4 z-30 grid h-10 w-10 place-items-center rounded-full border border-white/15 bg-black/40 text-ink backdrop-blur-md transition-colors hover:border-white/35 sm:right-5 sm:top-5"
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

            <div className="flex min-h-0 flex-1 flex-col">
              <div className="grid min-h-0 flex-1 overflow-y-auto sm:grid-cols-[0.8fr_1.2fr] sm:overflow-hidden">
                <div className="relative h-[210px] shrink-0 overflow-hidden sm:h-auto sm:min-h-[560px]">
                  <MediaImage
                    image={image}
                    alt={imageAlt}
                    sizes="(min-width: 640px) 40vw, 100vw"
                    priority
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#111113] via-transparent to-transparent sm:bg-gradient-to-t sm:from-[#111113]/90 sm:via-transparent sm:to-black/20" />

                  {imageTag && (
                    <span className="absolute bottom-4 left-4 rounded-full border border-white/20 bg-black/40 px-3 py-1.5 text-[12.5px] font-medium text-white/85 backdrop-blur-sm sm:bottom-5 sm:left-5">
                      {imageTag}
                    </span>
                  )}
                </div>

                <div className="flex min-h-0 flex-col sm:max-h-[calc(100dvh-48px)] sm:overflow-y-auto">
                  <div className="p-5 pb-8 sm:p-8 sm:pb-10">
                    <div className="text-[12.5px] font-semibold uppercase tracking-[0.12em] text-accent">
                      {eyebrow}
                    </div>

                    <h2
                      id={titleId}
                      className="mt-3 font-display text-[clamp(1.75rem,3.6vw,2.6rem)] font-medium leading-[1.05] tracking-[-0.04em] text-ink"
                    >
                      {title}
                    </h2>
                    <p className="mt-3 max-w-[52ch] text-[14.5px] leading-[1.6] text-ink/50">
                      {description}
                    </p>

                    <div className="mt-6">{children}</div>
                  </div>

                  {footer && (
                    <div className="mt-auto hidden border-t border-white/10 bg-[#111113] p-5 sm:sticky sm:bottom-0 sm:block sm:px-8 sm:py-5">
                      {footer}
                    </div>
                  )}
                </div>
              </div>

              {footer && (
                <div className="shrink-0 border-t border-white/10 bg-[#111113] p-4 pb-[calc(16px+env(safe-area-inset-bottom))] sm:hidden">
                  {footer}
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
