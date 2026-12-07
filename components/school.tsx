"use client";

import { useState } from "react";
import { school, site, type Course } from "@/lib/content";
import { ArrowUpRight, Check } from "./icons";
import { DetailDialog } from "./detail-dialog";
import { MediaImage } from "./media-image";
import { Reveal } from "./reveal";
import { SectionHeading } from "./section-heading";

export function School() {
  const [active, setActive] = useState<Course | null>(null);

  return (
    <section id="school" className="section bg-base">
      <div className="shell">
        <SectionHeading
          eyebrow="Школа"
          lines={["Учим ремеслу,", "а не теории"]}
          lead={school.lead}
        />

        <div className="mt-12 grid gap-5 sm:mt-14 sm:grid-cols-2 lg:grid-cols-3">
          {school.courses.map((course, i) => (
            <Reveal key={course.title} delay={Math.min(i * 0.04, 0.2)}>
              <button
                type="button"
                onClick={() => setActive(course)}
                aria-haspopup="dialog"
                aria-label={`Подробнее о курсе: ${course.title}`}
                className="group block w-full text-left"
              >
                <span className="relative block aspect-[4/3] overflow-hidden rounded-[22px] bg-card sm:rounded-[24px]">
                  <MediaImage
                    image={{
                      src: course.image,
                      srcSet: course.imageSrcSet,
                      webpSrcSet: course.imageWebpSrcSet,
                      sizes: course.imageSizes,
                      width: course.imageWidth,
                      height: course.imageHeight,
                    }}
                    alt={course.title}
                    sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                    className="h-full w-full object-cover brightness-[0.82] saturate-[0.9] transition-all duration-700 group-hover:scale-[1.04] group-hover:brightness-100"
                  />
                  <span
                    className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent"
                    aria-hidden
                  />
                  <span className="absolute inset-x-0 bottom-0 block p-4 sm:p-5">
                    <span className="block text-[12.5px] font-medium text-white/65">
                      {course.duration}
                    </span>
                    <span className="mt-1.5 block font-display text-[19px] font-medium leading-[1.15] tracking-[-0.03em] text-white sm:text-[21px]">
                      {course.title}
                    </span>
                  </span>
                </span>

                <span className="mt-3 flex items-center justify-between gap-4">
                  <span className="text-[14px] font-semibold text-ink">{course.price}</span>
                  <span className="inline-flex items-center gap-1.5 text-[13px] text-ink/50 transition-colors group-hover:text-ink">
                    Подробнее
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </span>
                </span>
              </button>
            </Reveal>
          ))}
        </div>

        <p className="mt-6 max-w-[62ch] text-[14px] leading-[1.6] text-ink/45">
          По итогам обучения — сертификат школы. Помогаем с закупом инструмента и запуском дела.
        </p>
      </div>

      <DetailDialog
        open={active !== null}
        onClose={() => setActive(null)}
        eyebrow="Курс школы"
        title={active?.title ?? ""}
        description="Практический курс школы Akrapro: работа на реальных автомобилях, разбор материалов и поддержка наставников."
        image={{
          src: active?.image ?? school.courses[0].image,
          srcSet: active?.imageSrcSet ?? school.courses[0].imageSrcSet,
          webpSrcSet: active?.imageWebpSrcSet ?? school.courses[0].imageWebpSrcSet,
          sizes: active?.imageSizes ?? school.courses[0].imageSizes,
          width: active?.imageWidth ?? school.courses[0].imageWidth,
          height: active?.imageHeight ?? school.courses[0].imageHeight,
        }}
        imageAlt={active?.title ?? school.alt}
        footer={
          active ? (
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
              <a
                href="#contacts"
                onClick={() => setActive(null)}
                className="btn btn-primary w-full sm:w-auto"
              >
                Записаться на курс
                <ArrowUpRight className="h-4 w-4" />
              </a>
              <a href={site.phoneHref} className="btn btn-outline w-full sm:w-auto">
                Позвонить
              </a>
            </div>
          ) : null
        }
      >
        {active && (
          <>
            <div className="flex items-start justify-between gap-6 border-y border-white/10 py-5">
              <div>
                <div className="text-[12.5px] text-ink/45">Стоимость</div>
                <div className="mt-1.5 text-[24px] font-semibold leading-none text-ink">
                  {active.price}
                </div>
              </div>
              <div className="text-right">
                <div className="text-[12.5px] text-ink/45">Длительность</div>
                <div className="mt-1.5 text-[15px] text-ink/80">{active.duration}</div>
              </div>
            </div>

            <p className="mt-5 text-[12.5px] font-semibold uppercase tracking-[0.1em] text-ink/40">
              Программа
            </p>
            <ul className="mt-2">
              {active.points.map((point) => (
                <li
                  key={point}
                  className="flex items-start gap-2.5 border-b border-white/10 py-3.5 text-[14px] leading-[1.6] text-ink/80"
                >
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                  {point}
                </li>
              ))}
            </ul>

            <p className="mt-5 text-[13px] leading-[1.6] text-ink/45">
              После обучения — сертификат школы, помощь с закупом инструмента и консультации по
              запуску дела.
            </p>
          </>
        )}
      </DetailDialog>
    </section>
  );
}
