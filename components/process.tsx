import { process, trust } from "@/lib/content";
import { Reveal } from "./reveal";
import { SectionHeading } from "./section-heading";

export function Process() {
  return (
    <section id="process" className="section bg-paper text-ink-dark">
      <div className="shell">
        <SectionHeading
          eyebrow="Процесс"
          lines={["Прозрачно", "на каждом этапе"]}
          lead={process.lead}
          theme="light"
        />

        <div className="mt-12 grid gap-8 sm:mt-14 sm:grid-cols-2 lg:grid-cols-4 lg:gap-10">
          {process.steps.map((step, i) => (
            <Reveal key={step.title} delay={i * 0.05}>
              <div className="border-t border-line-dark pt-5">
                <span className="block h-1.5 w-1.5 rounded-full bg-accent" aria-hidden />
                <h3 className="mt-4 text-[18px] font-semibold leading-snug text-ink-dark sm:text-[19px]">
                  {step.title}
                </h3>
                <p className="mt-2 text-[14.5px] leading-[1.65] text-muted-dark sm:text-[15px]">
                  {step.text}
                </p>
              </div>
            </Reveal>
          ))}
        </div>

        <Reveal delay={0.08} className="mt-12 sm:mt-14">
          <div className="group relative overflow-hidden rounded-[28px] sm:rounded-[32px]">
            <img
              src="/images/work/w14-1500.webp"
              srcSet="/images/work/w14-900.webp 900w, /images/work/w14-1500.webp 1500w"
              sizes="100vw"
              alt="Мастер полирует кузов автомобиля под контрольно-измерительным светом"
              loading="lazy"
              decoding="async"
              className="img-cover h-[320px] w-full sm:h-[420px]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" aria-hidden />
            <div className="absolute inset-x-0 bottom-0 p-5 sm:p-8">
              <p className="max-w-[24ch] font-display text-[24px] font-medium leading-[1.1] tracking-[-0.03em] text-white sm:text-[34px] lg:text-[38px]">
                Результат, который видно в отражении
              </p>
              <p className="mt-2 max-w-[52ch] text-[14px] leading-[1.6] text-white/65">
                Каждый автомобиль проверяем под контрольно-измерительным светом перед выдачей.
              </p>
            </div>
          </div>
        </Reveal>

        <Reveal delay={0.1}>
          <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] text-muted-dark">
            {trust.map((item, i) => (
              <span key={item} className="flex items-center gap-5">
                {item}
                {i < trust.length - 1 && <span className="h-1 w-1 rounded-full bg-accent/50" aria-hidden />}
              </span>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
