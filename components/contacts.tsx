import { site, waBooking } from "@/lib/content";
import { BookingForm } from "./booking-form";
import { ArrowUpRight, Clock, MapPin, Phone, WhatsApp } from "./icons";
import { MapCard } from "./map-card";
import { Reveal } from "./reveal";

const rows = [
  { label: "Адрес", value: site.address, href: site.mapUrl, icon: MapPin, external: true },
  { label: "Телефон", value: site.phone, href: site.phoneHref, icon: Phone },
  {
    label: "WhatsApp",
    value: "Написать в мессенджер",
    href: waBooking,
    icon: WhatsApp,
    external: true,
  },
  { label: "Режим работы", value: site.hours, icon: Clock },
];

export function Contacts() {
  return (
    <section id="contacts" className="section bg-base">
      <div className="shell">
        <Reveal>
          <div className="flex items-center gap-2.5">
            <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden />
            <span className="eyebrow text-ink/60">Контакты</span>
          </div>

          <h2 className="mt-5 max-w-[16ch] break-words hyphens-auto font-display text-[clamp(2.1rem,6vw,5.4rem)] font-medium leading-[1.02] tracking-[-0.045em] text-ink">
            Ваш автомобиль заслуживает{" "}
            <span className="text-accent">лучшего.</span>
          </h2>

          <p className="mt-6 max-w-[54ch] text-[16px] leading-[1.65] text-ink/55 sm:text-[17px]">
            Напишите, что хотите сделать с автомобилем. Подберём решение, назовём стоимость и
            предложим удобное время. Приём по записи.
          </p>
        </Reveal>

        <div className="mt-12 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12">
          <Reveal className="order-2 min-w-0 lg:order-1 lg:col-span-5">
            <div className="border-y border-white/10">
              {rows.map((row) => {
                const Icon = row.icon;
                const inner = (
                  <>
                    <span className="flex items-center gap-3.5">
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/[0.05] text-ink/55">
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-[12.5px] text-ink/40">{row.label}</span>
                        <span className="mt-1 block break-words text-[15px] font-medium text-ink/85 transition-colors duration-300 group-hover:text-accent sm:text-[16px]">
                          {row.value}
                        </span>
                      </span>
                    </span>
                    {row.href && (
                      <ArrowUpRight className="h-4 w-4 shrink-0 text-ink/30 transition-colors group-hover:text-accent" />
                    )}
                  </>
                );

                return row.href ? (
                  <a
                    key={row.label}
                    href={row.href}
                    target={row.external ? "_blank" : undefined}
                    rel={row.external ? "noopener noreferrer" : undefined}
                    className="group flex items-center justify-between gap-4 border-b border-white/10 py-4 last:border-b-0"
                  >
                    {inner}
                  </a>
                ) : (
                  <div
                    key={row.label}
                    className="group flex items-center justify-between gap-4 border-b border-white/10 py-4 last:border-b-0"
                  >
                    {inner}
                  </div>
                );
              })}
            </div>

            <div className="mt-6">
              <MapCard />
            </div>
          </Reveal>

          <Reveal delay={0.08} className="order-1 min-w-0 lg:order-2 lg:col-span-7">
            <BookingForm />
          </Reveal>
        </div>

        <div className="mt-8 flex flex-col gap-1.5 text-[13px] text-ink/50 sm:flex-row sm:items-center sm:gap-5">
          <span>
            {site.hours} · {site.city}
          </span>
          <span>Ответим в течение дня</span>
        </div>
      </div>
    </section>
  );
}
