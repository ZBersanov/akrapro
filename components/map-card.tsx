import { site } from "@/lib/content";
import { ArrowUpRight, MapPin } from "./icons";

export function MapCard() {
  return (
    <div
      className="relative h-full min-h-[300px] overflow-hidden rounded-[24px] border border-white/10 bg-[#111113]"
      role="group"
      aria-label="Схема расположения студии Akrapro в Грозном"
    >
      <svg
        className="absolute inset-0 h-full w-full"
        viewBox="0 0 800 620"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden
      >
        <defs>
          <pattern id="map-grid-clean" width="52" height="52" patternUnits="userSpaceOnUse">
            <path d="M52 0H0V52" fill="none" stroke="rgba(244,242,238,0.05)" strokeWidth="1" />
          </pattern>
          <radialGradient id="map-fade-clean" cx="50%" cy="45%" r="70%">
            <stop offset="0%" stopColor="#18181A" stopOpacity="0" />
            <stop offset="100%" stopColor="#0A0A0B" stopOpacity="0.75" />
          </radialGradient>
          <linearGradient id="map-road-clean" x1="0" x2="1" y1="0" y2="1">
            <stop offset="0%" stopColor="#FF6B1A" stopOpacity="0.8" />
            <stop offset="100%" stopColor="#FF6B1A" stopOpacity="0.15" />
          </linearGradient>
        </defs>

        <rect width="800" height="620" fill="#111113" />
        <rect width="800" height="620" fill="url(#map-grid-clean)" />

        <g fill="rgba(244,242,238,0.035)">
          <rect x="170" y="90" width="160" height="86" rx="16" />
          <rect x="420" y="70" width="112" height="120" rx="16" />
          <rect x="620" y="120" width="130" height="76" rx="16" />
          <rect x="60" y="310" width="120" height="102" rx="16" />
          <rect x="470" y="430" width="160" height="74" rx="16" />
          <rect x="680" y="430" width="90" height="116" rx="16" />
          <rect x="290" y="500" width="100" height="64" rx="16" />
          <rect x="640" y="280" width="92" height="94" rx="16" />
        </g>

        <g stroke="rgba(244,242,238,0.12)" strokeWidth="9" fill="none" strokeLinecap="round">
          <path d="M-40 120 L 840 88" />
          <path d="M-40 400 L 840 448" />
          <path d="M208 -40 L 252 660" />
        </g>

        <g stroke="rgba(244,242,238,0.06)" strokeWidth="3" fill="none">
          <path d="M-40 250 L 840 232" />
          <path d="M-40 540 L 840 566" />
          <path d="M586 -40 L 548 660" />
          <path d="M400 -40 L 424 660" />
        </g>

        <path
          d="M-20 500 C 160 500, 210 392, 380 392 S 590 320, 820 316"
          stroke="url(#map-road-clean)"
          strokeWidth="3"
          fill="none"
          strokeDasharray="2 9"
          strokeLinecap="round"
        />

        <rect width="800" height="620" fill="url(#map-fade-clean)" />
      </svg>

      <div className="absolute left-5 top-5 flex items-center gap-2">
        <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden />
        <span className="text-[12.5px] font-medium text-ink/55">Студия на карте</span>
      </div>

      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-center">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-accent text-[#17130f] shadow-[0_12px_40px_rgba(255,107,26,0.4)]">
          <MapPin className="h-5 w-5" />
        </span>
        <div className="mt-3 text-[14px] font-semibold text-ink">Akrapro</div>
        <div className="mt-1 text-[12.5px] text-ink/55">{site.addressShort}</div>
      </div>

      <div className="absolute inset-x-4 bottom-4 flex items-center justify-between gap-3 rounded-[16px] border border-white/10 bg-black/55 p-3.5 backdrop-blur-md sm:inset-x-5 sm:bottom-5">
        <div>
          <div className="text-[12.5px] text-ink/55">Адрес</div>
          <div className="mt-0.5 text-[13px] text-ink/85">{site.address}</div>
        </div>
        <a
          href={site.mapUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-white px-4 text-[12.5px] font-semibold text-ink-dark transition-colors hover:bg-white/90"
        >
          Открыть
          <ArrowUpRight className="h-3.5 w-3.5" />
        </a>
      </div>
    </div>
  );
}
