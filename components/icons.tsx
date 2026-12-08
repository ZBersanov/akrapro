import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement>;

const stroke = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.6,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

export function ArrowUpRight(props: IconProps) {
  return (
    <svg {...stroke} {...props}>
      <path d="M7 17 17 7M8 7h9v9" />
    </svg>
  );
}

export function ArrowLeft(props: IconProps) {
  return (
    <svg {...stroke} {...props}>
      <path d="M20 12H5M11 6l-6 6 6 6" />
    </svg>
  );
}

export function ArrowRight(props: IconProps) {
  return (
    <svg {...stroke} {...props}>
      <path d="M4 12h15M13 6l6 6-6 6" />
    </svg>
  );
}

export function ArrowDown(props: IconProps) {
  return (
    <svg {...stroke} {...props}>
      <path d="M12 4v15M6 13l6 6 6-6" />
    </svg>
  );
}

export function ArrowUp(props: IconProps) {
  return (
    <svg {...stroke} {...props}>
      <path d="M12 20V5M6 11l6-6 6 6" />
    </svg>
  );
}

export function Search(props: IconProps) {
  return (
    <svg {...stroke} {...props}>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16 16 4.5 4.5" />
    </svg>
  );
}

export function Play(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden {...props}>
      <path d="M8.4 5.6a1 1 0 0 1 1.52-.85l9.2 6.4a1 1 0 0 1 0 1.7l-9.2 6.4a1 1 0 0 1-1.52-.85V5.6Z" />
    </svg>
  );
}

export function MapPin(props: IconProps) {
  return (
    <svg {...stroke} {...props}>
      <path d="M12 21s6.5-5.2 6.5-10.5a6.5 6.5 0 1 0-13 0C5.5 15.8 12 21 12 21Z" />
      <circle cx="12" cy="10.3" r="2.3" />
    </svg>
  );
}

export function Phone(props: IconProps) {
  return (
    <svg {...stroke} {...props}>
      <path d="M5.2 3.5h2.6l1.8 4.6-2.1 1.4a12.5 12.5 0 0 0 6.8 6.8l1.4-2.1 4.6 1.8v2.6a2 2 0 0 1-2.2 2A17.6 17.6 0 0 1 3.2 5.7a2 2 0 0 1 2-2.2Z" />
    </svg>
  );
}

export function WhatsApp(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden {...props}>
      <path d="M12.04 2.2A9.72 9.72 0 0 0 3.8 17.1L2.2 21.9l4.95-1.58A9.72 9.72 0 1 0 12.04 2.2Zm0 17.75a8.03 8.03 0 0 1-4.09-1.12l-.29-.17-2.94.94.95-2.86-.19-.3a8.03 8.03 0 1 1 6.56 3.51Zm4.4-6a2.9 2.9 0 0 0-.4-.19c-.2-.1-1.19-.59-1.37-.66-.18-.07-.32-.1-.45.1-.13.2-.51.66-.63.8-.11.13-.23.15-.43.05-.2-.1-.85-.31-1.62-1a6.06 6.06 0 0 1-1.12-1.4c-.12-.2-.01-.3.09-.4.09-.1.2-.23.3-.34.1-.12.13-.2.2-.33.07-.13.03-.25-.02-.35-.05-.1-.45-1.08-.61-1.48-.16-.38-.33-.33-.45-.34h-.38c-.13 0-.34.05-.52.25-.18.2-.68.66-.68 1.61 0 .95.7 1.87.8 2 .1.13 1.37 2.09 3.32 2.93.46.2.83.32 1.11.41.47.15.9.13 1.23.08.37-.06 1.15-.47 1.31-.92.16-.45.16-.84.11-.92-.05-.08-.18-.13-.38-.23Z" />
    </svg>
  );
}

export function Clock(props: IconProps) {
  return (
    <svg {...stroke} {...props}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5v5l3.2 1.9" />
    </svg>
  );
}

export function Star(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden {...props}>
      <path d="M12 1.6c.36 3.9 1.36 6.42 3 8.05 1.63 1.64 4.16 2.64 8.05 3-3.89.36-6.42 1.36-8.05 3-1.64 1.63-2.64 4.16-3 8.05-.36-3.89-1.36-6.42-3-8.05-1.64-1.64-4.16-2.64-8.05-3 3.89-.36 6.41-1.36 8.05-3 1.64-1.63 2.64-4.15 3-8.05Z" />
    </svg>
  );
}

export function Check(props: IconProps) {
  return (
    <svg {...stroke} {...props}>
      <path d="m5 12.5 4.4 4.4L19 6.8" />
    </svg>
  );
}

export function Plus(props: IconProps) {
  return (
    <svg {...stroke} {...props}>
      <path d="M12 4v16M4 12h16" />
    </svg>
  );
}

export function Minus(props: IconProps) {
  return (
    <svg {...stroke} {...props}>
      <path d="M5 12h14" />
    </svg>
  );
}

export function Cart(props: IconProps) {
  return (
    <svg {...stroke} {...props}>
      <path d="M5.5 8h13l-1.1 12.2a1 1 0 0 1-1 .8H7.6a1 1 0 0 1-1-.8L5.5 8Z" />
      <path d="M9 8V6.2a3 3 0 0 1 6 0V8" />
    </svg>
  );
}

export function Trash(props: IconProps) {
  return (
    <svg {...stroke} {...props}>
      <path d="M4 7h16M9.5 7V4.8h5V7M7 7l.9 13h8.2L17 7M10.2 11v5.2M13.8 11v5.2" />
    </svg>
  );
}

export function Truck(props: IconProps) {
  return (
    <svg {...stroke} {...props}>
      <path d="M3 6.5h10.5v10H3zM13.5 9.5H18l3 3.2V16.5h-7.5z" />
      <circle cx="7.2" cy="18" r="1.9" />
      <circle cx="17.4" cy="18" r="1.9" />
    </svg>
  );
}

export function Close(props: IconProps) {
  return (
    <svg {...stroke} {...props}>
      <path d="m5 5 14 14M19 5 5 19" />
    </svg>
  );
}

export function Grid(props: IconProps) {
  return (
    <svg {...stroke} {...props}>
      <rect x="3.5" y="3.5" width="7" height="7" rx="1.2" />
      <rect x="13.5" y="3.5" width="7" height="7" rx="1.2" />
      <rect x="3.5" y="13.5" width="7" height="7" rx="1.2" />
      <rect x="13.5" y="13.5" width="7" height="7" rx="1.2" />
    </svg>
  );
}

export function YouTube(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden {...props}>
      <path d="M21.6 7.2a2.5 2.5 0 0 0-1.76-1.77C18.28 5 12 5 12 5s-6.28 0-7.84.43A2.5 2.5 0 0 0 2.4 7.2 26.1 26.1 0 0 0 2 12a26.1 26.1 0 0 0 .4 4.8 2.5 2.5 0 0 0 1.76 1.77C5.72 19 12 19 12 19s6.28 0 7.84-.43a2.5 2.5 0 0 0 1.76-1.77A26.1 26.1 0 0 0 22 12a26.1 26.1 0 0 0-.4-4.8ZM10 15.2V8.8l5.2 3.2-5.2 3.2Z" />
    </svg>
  );
}

export function ChevronDown(props: IconProps) {
  return (
    <svg {...stroke} {...props}>
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}
