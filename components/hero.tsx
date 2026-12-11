"use client";

import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { hero } from "@/lib/content";
import { Counter } from "./counter";
import { ArrowDown, ArrowUpRight } from "./icons";
import { MediaImage } from "./media-image";
import { MaskLine } from "./reveal";

/**
 * CMS stores the hero title as one string per visual line. The design accents
 * the last word of the last line (previously hardcoded as «удар»).
 */
function HeroLine({ text, accent }: { text: string; accent: boolean }) {
  if (!accent) return <>{text}</>;

  const words = text.trim().split(/\s+/);
  const last = words.pop();

  if (!last) return null;
  if (words.length === 0) return <span className="text-accent">{last}</span>;

  return (
    <>
      {words.join(" ")}{" "}
      <span className="text-accent">{last}</span>
    </>
  );
}

export function Hero() {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLElement>(null);
  const [mounted, setMounted] = useState(false);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end start"],
  });
  const imgY = useTransform(scrollYProgress, [0, 1], ["0%", "12%"]);

  useEffect(() => setMounted(true), []);

  return (
    <section
      ref={ref}
      id="top"
      className="relative flex min-h-[100svh] flex-col overflow-hidden bg-base"
    >
      <motion.div
        className="absolute inset-0"
        style={mounted && !reduce ? { y: imgY } : undefined}
      >
        <MediaImage
          image={hero.image}
          alt={hero.image.alt}
          sizes="100vw"
          priority
          className="hero-zoom h-full w-full object-cover object-[66%_center] sm:object-[62%_center]"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(90deg, rgba(10,10,11,0.94) 0%, rgba(10,10,11,0.72) 38%, rgba(10,10,11,0.22) 72%, rgba(10,10,11,0.4) 100%)",
          }}
          aria-hidden
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, rgba(10,10,11,0.75) 0%, rgba(10,10,11,0) 26%, rgba(10,10,11,0.25) 62%, rgba(10,10,11,0.92) 100%)",
          }}
          aria-hidden
        />
      </motion.div>

      <div className="relative z-10 flex min-h-[100svh] flex-col">
        <div className="shell flex flex-1 flex-col pb-8 pt-[104px] sm:pt-[116px]">
          <div className="hero-fade" style={{ animationDelay: "0.4s" }}>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-4 py-2 text-[12.5px] font-medium text-ink/75 backdrop-blur-sm">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden />
              {hero.eyebrow}
            </span>
          </div>

          <div className="mt-auto max-w-[900px] pb-10 pt-16 sm:pb-14 sm:pt-20">
            <h1 className="h1 break-words hyphens-auto text-[clamp(2.1rem,6.4vw,6.2rem)] text-ink">
              {hero.title.map((line, index) => (
                <MaskLine key={`${index}-${line}`} delay={0.06 * index}>
                  <HeroLine text={line} accent={index === hero.title.length - 1} />
                </MaskLine>
              ))}
            </h1>

            <p
              className="hero-fade mt-6 max-w-[46ch] text-[16px] leading-[1.65] text-ink/70 sm:mt-7 sm:text-[17px]"
              style={{ animationDelay: "0.75s" }}
            >
              {hero.lead}
            </p>

            <div
              className="hero-fade mt-8 flex flex-col gap-3 sm:flex-row sm:items-center"
              style={{ animationDelay: "0.9s" }}
            >
              <a href="#contacts" className="btn btn-primary btn-lg w-full sm:w-auto">
                {hero.primary || "Записаться"}
                <ArrowUpRight className="h-4 w-4" />
              </a>
              <a href="#portfolio" className="btn btn-outline btn-lg w-full sm:w-auto">
                {hero.secondary || "Смотреть работы"}
                <ArrowDown className="h-4 w-4" />
              </a>
            </div>
          </div>

          <dl
            className="hero-fade grid grid-cols-2 gap-x-8 gap-y-7 border-t border-white/15 pt-7 sm:grid-cols-4 sm:gap-x-6"
            style={{ animationDelay: "1.05s" }}
          >
            {hero.facts.map((fact) => (
              <div key={fact.label}>
                <dd className="display text-[26px] font-medium leading-none tracking-[-0.04em] text-ink sm:text-[30px]">
                  <Counter value={fact.value} suffix={fact.suffix} animate={fact.animate} />
                </dd>
                <dt className="mt-2 max-w-[18ch] text-[12.5px] leading-[1.45] text-ink/55 sm:text-[12.5px]">
                  {fact.label}
                </dt>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
