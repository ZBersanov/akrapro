import { studio } from "@/lib/content";
import { Counter } from "./counter";
import { ArrowUpRight } from "./icons";
import { ParallaxImage } from "./parallax-image";
import { Reveal } from "./reveal";
import { SectionHeading } from "./section-heading";

export function Studio() {
  return (
    <section id="studio" className="section bg-paper text-ink-dark">
      <div className="shell">
        <SectionHeading
          eyebrow="Студия"
          lines={["Не просто чистим.", "Возвращаем форму."]}
          lead={studio.lead}
          theme="light"
        />

        <div className="mt-12 grid gap-12 sm:mt-16 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-7">
            <div className="relative">
              <ParallaxImage
                src={studio.image.src}
                srcSet={studio.image.srcSet}
                sizes={studio.image.sizes}
                alt={studio.image.alt}
                strength={3}
                className="aspect-[4/3] rounded-[28px] sm:rounded-[32px]"
              />
              <Reveal
                delay={0.1}
                className="absolute -bottom-7 -right-4 hidden w-[42%] sm:block"
              >
                <img
                  src={studio.detail.src}
                  srcSet={studio.detail.srcSet}
                  sizes={studio.detail.sizes}
                  alt={studio.detail.alt}
                  loading="lazy"
                  decoding="async"
                  className="aspect-[4/5] w-full rounded-[22px] border-[6px] border-paper object-cover"
                />
              </Reveal>
            </div>

            <div className="mt-14 grid grid-cols-3 gap-6 border-t border-line-dark pt-7 sm:gap-8">
              {[
                { value: 5000, suffix: "+", label: "автомобилей в работе" },
                { value: 37, suffix: "", label: "мастеров в команде" },
                { value: 2017, suffix: "", label: "год основания студии", animate: false },
              ].map((stat) => (
                <div key={stat.label}>
                  <div className="display text-[clamp(1.8rem,3.4vw,2.9rem)] font-medium leading-none tracking-[-0.045em] text-ink-dark">
                    <Counter
                      value={stat.value}
                      suffix={stat.suffix}
                      animate={stat.animate ?? true}
                    />
                  </div>
                  <div className="mt-2 text-[12.5px] leading-[1.45] text-muted-dark sm:text-[13px]">
                    {stat.label}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-col lg:col-span-5 lg:pt-2">
            <div className="space-y-8">
              {studio.principles.map((principle) => (
                <Reveal key={principle.title}>
                  <h3 className="text-[18px] font-semibold leading-snug text-ink-dark sm:text-[19px]">
                    {principle.title}
                  </h3>
                  <p className="mt-2 text-[15px] leading-[1.7] text-muted-dark sm:text-[15.5px]">
                    {principle.text}
                  </p>
                </Reveal>
              ))}
            </div>

            <Reveal delay={0.1} className="mt-auto pt-10">
              <a href="#portfolio" className="btn btn-dark">
                Смотреть работы
                <ArrowUpRight className="h-4 w-4" />
              </a>
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}
