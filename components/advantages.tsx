import { advantages } from "@/lib/content";
import { Counter } from "./counter";
import { Reveal } from "./reveal";
import { SectionHeading } from "./section-heading";

export function Advantages() {
  return (
    <section
      id="advantages"
      className="section text-[#FFF6EF]"
      style={{ background: "linear-gradient(135deg, #A8431C 0%, #8A3413 55%, #722A0E 100%)" }}
    >
      <div className="shell">
        <div className="grid gap-12 lg:grid-cols-12 lg:items-end lg:gap-14">
          <div className="lg:col-span-7">
            <SectionHeading
              eyebrow="Преимущества"
              lines={["Почему", "Akrapro"]}
              theme="burnt"
            />

            <p className="mt-6 max-w-[52ch] text-[16px] leading-[1.65] text-[#FFE7D8]/80 sm:text-[16.5px]">
              {advantages.lead}
            </p>

            <div className="mt-10 grid grid-cols-2 gap-x-6 gap-y-10 border-t border-white/25 pt-8 sm:mt-12 sm:gap-x-10">
              {advantages.stats.map((stat, i) => (
                <Reveal key={stat.label} delay={i * 0.05}>
                  <div>
                    <div className="display text-[clamp(2.3rem,4.4vw,3.8rem)] font-medium leading-none tracking-[-0.045em] text-[#FFF6EF]">
                      <Counter value={stat.value} suffix={stat.suffix} />
                    </div>
                    <div className="mt-3 text-[13.5px] leading-[1.5] text-[#FFE7D8]/75 sm:text-[14px]">
                      {stat.label}
                    </div>
                  </div>
                </Reveal>
              ))}
            </div>

            <Reveal delay={0.1}>
              <ul className="mt-10 flex flex-wrap gap-x-6 gap-y-3">
                {advantages.points.map((point) => (
                  <li key={point} className="flex items-center gap-2 text-[13.5px] text-[#FFE7D8]/80">
                    <span className="h-1 w-1 rounded-full bg-[#FFF6EF]/60" aria-hidden />
                    {point}
                  </li>
                ))}
              </ul>
            </Reveal>
          </div>

          <Reveal delay={0.08} className="lg:col-span-5">
            <img
              src="/images/work/w09-1000.webp"
              srcSet="/images/work/w09-640.webp 640w, /images/work/w09-1000.webp 1000w"
              sizes="(min-width: 1024px) 38vw, 100vw"
              alt="Bugatti Veyron после полировки в студии Akrapro"
              loading="lazy"
              decoding="async"
              className="aspect-[4/5] w-full rounded-[28px] object-cover sm:aspect-[16/11] lg:aspect-[4/5]"
            />
          </Reveal>
        </div>
      </div>
    </section>
  );
}
