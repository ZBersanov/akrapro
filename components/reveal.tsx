"use client";

import { motion, useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";

const EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

/**
 * Content is always visible on the server and after hydration. If JS fails,
 * a cached chunk is stale or a crawler doesn't scroll, nothing disappears.
 * Only a small vertical offset is animated — never opacity/clip hiding.
 */
export function Reveal({
  children,
  className,
  delay = 0,
  y = 22,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  y?: number;
}) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const [armed, setArmed] = useState(false);
  const inView = useInView(ref, { once: true, margin: "-8% 0px -8% 0px" });

  useEffect(() => {
    if (reduce) return;
    const el = ref.current;
    if (!el) return;
    // Only elements below the first screen get the slide-in offset.
    if (el.getBoundingClientRect().top > window.innerHeight * 0.92) {
      setArmed(true);
    }
  }, [reduce]);

  return (
    <motion.div
      ref={ref}
      className={className}
      initial={false}
      animate={{ y: armed && !inView && !reduce ? y : 0 }}
      transition={{ duration: 0.8, delay, ease: EASE }}
    >
      {children}
    </motion.div>
  );
}

/**
 * Historically the hero lines used a clip/translate mask. It caused the big
 * title to disappear when stale HTML was hydrated with a newer client bundle.
 * Now it's a plain, always-visible span. `animateOnMount` is kept for API
 * compatibility but intentionally does nothing.
 */
export function MaskLine({
  children,
  className,
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
  animateOnMount?: boolean;
}) {
  return <span className={className ? `block ${className}` : "block"}>{children}</span>;
}

export function LineReveal({
  children,
  className,
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  return <MaskLine className={className}>{children}</MaskLine>;
}
