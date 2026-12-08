import type { ReactNode } from "react";
import clsx from "clsx";
import { MaskLine, Reveal } from "./reveal";

type Theme = "dark" | "light" | "burnt";

export function SectionHeading({
  eyebrow,
  lines,
  lead,
  action,
  theme = "dark",
  className,
  titleClassName,
  titleAs = "h2",
}: {
  eyebrow: string;
  lines: ReactNode[];
  lead?: ReactNode;
  action?: ReactNode;
  theme?: Theme;
  className?: string;
  titleClassName?: string;
  titleAs?: "h1" | "h2";
}) {
  const Title = titleAs;
  const eyebrowColor =
    theme === "light" ? "text-muted-dark" : theme === "burnt" ? "text-[#FFD9C4]" : "text-ink/60";

  const titleColor =
    theme === "light" ? "text-ink-dark" : theme === "burnt" ? "text-[#FFF6EF]" : "text-ink";

  const leadColor =
    theme === "light" ? "text-muted-dark" : theme === "burnt" ? "text-[#FFE7D8]/80" : "text-muted";

  return (
    <div className={clsx("relative", className)}>
      <Reveal>
        <div className="flex items-center gap-2.5">
          <span
            className={clsx(
              "h-1.5 w-1.5 rounded-full",
              theme === "burnt" ? "bg-[#FFF6EF]" : "bg-accent"
            )}
            aria-hidden
          />
          <span className={clsx("eyebrow", eyebrowColor)}>{eyebrow}</span>
        </div>
      </Reveal>

      <div className="mt-5 grid gap-6 sm:mt-6 lg:grid-cols-12 lg:items-end lg:gap-10">
        <Title className={clsx("h2 lg:col-span-8", titleColor, titleClassName)}>
          {lines.map((line, i) => (
            <MaskLine key={i} delay={0.06 * i} className="block">
              {line}
            </MaskLine>
          ))}
        </Title>

        {(lead || action) && (
          <div className="lg:col-span-4">
            {lead && (
              <Reveal delay={0.12}>
                <p className={clsx("lead", leadColor)}>{lead}</p>
              </Reveal>
            )}
            {action && (
              <Reveal delay={0.18}>
                <div className="mt-6">{action}</div>
              </Reveal>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
