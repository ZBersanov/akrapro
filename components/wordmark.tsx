import clsx from "clsx";

export function Wordmark({ className, dark = false }: { className?: string; dark?: boolean }) {
  return (
    <span className={clsx("inline-flex flex-col leading-none", className)}>
      <span className="flex items-center gap-1.5">
        <span
          className={clsx(
            "font-display text-[19px] font-medium tracking-[-0.045em] sm:text-[20px]",
            dark ? "text-ink-dark" : "text-ink"
          )}
        >
          AKRAPRO
        </span>
        <span className="mb-[5px] h-1.5 w-1.5 rounded-full bg-accent" aria-hidden />
      </span>
      <span
        className={clsx(
          "mt-1 text-[11px] font-medium uppercase tracking-[0.22em] sm:text-[11.5px]",
          dark ? "text-muted-dark" : "text-muted"
        )}
      >
        Detailing Studio
      </span>
    </span>
  );
}
