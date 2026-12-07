"use client";

import clsx from "clsx";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { useEffect, useRef, useState } from "react";

export function ParallaxImage({
  src,
  srcSet,
  sizes,
  alt,
  className,
  imgClassName,
  strength = 5,
  priority = false,
  scale = 1.12,
}: {
  src: string;
  srcSet?: string;
  sizes?: string;
  alt: string;
  className?: string;
  imgClassName?: string;
  strength?: number;
  priority?: boolean;
  scale?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const [mounted, setMounted] = useState(false);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });
  const y = useTransform(scrollYProgress, [0, 1], [`-${strength}%`, `${strength}%`]);

  useEffect(() => setMounted(true), []);

  return (
    <div ref={ref} className={clsx("relative w-full overflow-hidden", className)}>
      <motion.img
        src={src}
        srcSet={srcSet}
        sizes={sizes}
        alt={alt}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
        fetchPriority={priority ? "high" : undefined}
        style={mounted && !reduce ? { y, scale } : undefined}
        className={clsx("h-full w-full object-cover", imgClassName)}
      />
    </div>
  );
}
