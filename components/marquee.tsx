import clsx from "clsx";
import { marquee } from "@/lib/content";

export function Marquee() {
  const items = [...marquee, ...marquee];

  return (
    <div className="relative overflow-hidden border-y border-line bg-graphite" aria-hidden>
      <div className="marquee-mask py-5 sm:py-6">
        <div className="flex w-max animate-marquee items-center hover:[animation-play-state:paused]">
          {[0, 1].map((group) => (
            <div key={group} className="flex shrink-0 items-center">
              {items.map((label, i) => (
                <span key={`${group}-${i}`} className="flex items-center">
                  <span
                    className={clsx(
                      "px-5 font-display text-[clamp(0.95rem,1.6vw,1.35rem)] font-medium uppercase leading-none tracking-[-0.02em] sm:px-8",
                      i % 3 === 0 ? "text-ink/25" : "text-ink/50"
                    )}
                  >
                    {label}
                  </span>
                  <span className="h-1 w-1 shrink-0 bg-accent" />
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
