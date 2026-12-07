"use client";

import { useEffect, useRef, useState } from "react";
import { useInView, useReducedMotion } from "motion/react";

function format(value: number) {
  return String(value);
}

export function Counter({
  value,
  suffix = "",
  animate = true,
  duration = 1.8,
  className,
}: {
  value: number;
  suffix?: string;
  animate?: boolean;
  duration?: number;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-8% 0px" });
  const reduce = useReducedMotion();
  const [current, setCurrent] = useState(value);
  const started = useRef(false);

  useEffect(() => {
    if (!animate || reduce || !inView || started.current) return;

    started.current = true;
    let frame = 0;
    const startedAt = performance.now();

    const tick = (now: number) => {
      const progress = Math.min(1, (now - startedAt) / (duration * 1000));
      const eased = 1 - Math.pow(1 - progress, 3);
      setCurrent(Math.round(value * eased));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };

    setCurrent(0);
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [animate, duration, inView, reduce, value]);

  return (
    <span ref={ref} className={className}>
      {format(current)}
      {suffix}
    </span>
  );
}
