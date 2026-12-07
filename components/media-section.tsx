"use client";

import { useReducedMotion } from "motion/react";
import { useRef, useState } from "react";
import { media, ytChannel, ytUrl } from "@/lib/content";
import { pluralRu } from "@/lib/plural";
import { ArrowDown, ArrowUp, ArrowUpRight, Play, YouTube } from "./icons";
import { MediaImage } from "./media-image";
import { Reveal } from "./reveal";
import { SectionHeading } from "./section-heading";

/**
 * Сколько роликов показываем до кнопки «Ещё».
 * Меняйте значение — кнопка появится автоматически, когда роликов станет больше.
 */
const INITIAL_VISIBLE = 3;

export function MediaSection() {
  const featured = media.featured;
  const [expanded, setExpanded] = useState(false);
  const gridRef = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();

  const hasMore = media.episodes.length > INITIAL_VISIBLE;
  const hiddenCount = Math.max(0, media.episodes.length - INITIAL_VISIBLE);
  const visibleEpisodes = expanded
    ? media.episodes
    : media.episodes.slice(0, INITIAL_VISIBLE);

  const toggle = () => {
    if (expanded) {
      setExpanded(false);
      window.requestAnimationFrame(() => {
        gridRef.current?.scrollIntoView({
          block: "nearest",
          behavior: reduce ? "auto" : "smooth",
        });
      });
    } else {
      setExpanded(true);
    }
  };

  return (
    <section id="media" className="section bg-paper text-ink-dark">
      <div className="shell">
        <SectionHeading
          eyebrow="Медиа"
          lines={["Смотрим, как это", "устроено изнутри"]}
          lead={media.lead}
          theme="light"
          action={
            <a
              href={ytChannel}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-[14px] font-semibold text-ink-dark transition-colors hover:text-accent"
            >
              <YouTube className="h-4 w-4" />
              Смотреть на YouTube
              <ArrowUpRight className="h-4 w-4" />
            </a>
          }
        />

        <Reveal className="mt-12 sm:mt-14">
          <a
            href={ytUrl(featured.id)}
            target="_blank"
            rel="noopener noreferrer"
            className="group relative block aspect-[16/10] overflow-hidden rounded-[28px] sm:aspect-[16/8] lg:rounded-[32px]"
          >
            <MediaImage
              image={{
                src: featured.poster,
                srcSet: featured.posterSrcSet,
                webpSrcSet: featured.posterWebpSrcSet,
                sizes: featured.posterSizes,
                width: featured.posterWidth,
                height: featured.posterHeight,
                alt: featured.posterAlt,
              }}
              alt={featured.title}
              sizes="100vw"
              className="img-cover absolute inset-0 brightness-[0.82] sm:brightness-[0.88]"
            />
            <span
              className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-black/10"
              aria-hidden
            />

            <span className="absolute left-5 top-5 rounded-full border border-white/20 bg-black/25 px-3 py-1.5 text-[12.5px] font-medium text-white/85 backdrop-blur-sm">
              {featured.note}
            </span>

            <span className="absolute left-1/2 top-1/2 grid h-16 w-16 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white/95 text-ink-dark shadow-[0_10px_40px_rgba(0,0,0,0.35)] transition-transform duration-500 group-hover:scale-105 sm:h-20 sm:w-20">
              <Play className="ml-0.5 h-6 w-6" />
            </span>

            <span className="absolute inset-x-0 bottom-0 block p-5 sm:p-8">
              <span className="block max-w-[24ch] font-display text-[24px] font-medium leading-[1.1] tracking-[-0.03em] text-white sm:text-[34px] lg:text-[38px]">
                {featured.title}
              </span>
            </span>
          </a>
        </Reveal>

        <div
          ref={gridRef}
          id="media-episodes"
          className="mt-5 grid scroll-mt-24 grid-cols-2 gap-x-4 gap-y-7 sm:mt-6 lg:grid-cols-3 lg:gap-5"
        >
          {visibleEpisodes.map((video, i) => (
            <Reveal key={video.id} delay={Math.min(i * 0.04, 0.16)}>
              <a
                href={ytUrl(video.id)}
                target="_blank"
                rel="noopener noreferrer"
                className="group block"
              >
                <span className="relative block aspect-[16/10] overflow-hidden rounded-[18px]">
                  <MediaImage
                    image={{
                      src: video.poster,
                      srcSet: video.posterSrcSet,
                      webpSrcSet: video.posterWebpSrcSet,
                      sizes: video.posterSizes,
                      width: video.posterWidth,
                      height: video.posterHeight,
                      alt: video.posterAlt,
                    }}
                    alt={video.title}
                    sizes="(min-width: 1024px) 33vw, 50vw"
                    className="img-cover absolute inset-0 brightness-[0.85] saturate-[0.9] transition-[filter,transform] duration-700 group-hover:brightness-100 group-hover:saturate-100"
                  />
                  <span className="absolute inset-0 grid place-items-center bg-black/20">
                    <span className="grid h-9 w-9 place-items-center rounded-full bg-white/90 text-ink-dark">
                      <Play className="ml-0.5 h-3 w-3" />
                    </span>
                  </span>
                </span>
                <span className="mt-3 block text-[14px] font-medium leading-[1.45] text-ink-dark transition-colors group-hover:text-accent sm:text-[14.5px]">
                  {video.title}
                </span>
                <span className="mt-1 block text-[12.5px] text-muted-dark">{video.note}</span>
              </a>
            </Reveal>
          ))}
        </div>

        {hasMore && (
          <div className="mt-8 flex justify-center sm:mt-10">
            <button
              type="button"
              onClick={toggle}
              aria-expanded={expanded}
              aria-controls="media-episodes"
              className="btn btn-outline-dark min-w-[190px]"
            >
              {expanded ? (
                <>
                  Свернуть
                  <ArrowUp className="h-4 w-4" />
                </>
              ) : (
                <>
                  Ещё {hiddenCount} {pluralRu(hiddenCount, "ролик", "ролика", "роликов")}
                  <ArrowDown className="h-4 w-4" />
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
