import { cn } from "@/lib/utils";

/**
 * Rare & Exotic emblem — a botanical leaf set in a premium seal/shield,
 * signalling "exotic cultivation" + "audit-ready compliance".
 * Self-contained (includes its own background) so it doubles as an app icon.
 */
export function LogoMark({
  className,
  title = "Rare & Exotic",
}: {
  className?: string;
  title?: string;
}) {
  return (
    <svg
      viewBox="0 0 48 48"
      role="img"
      aria-label={title}
      className={cn("h-9 w-9", className)}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id="reBg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1f6f47" />
          <stop offset="1" stopColor="#123a27" />
        </linearGradient>
      </defs>

      {/* Seal background */}
      <rect x="1" y="1" width="46" height="46" rx="13" fill="url(#reBg)" />
      {/* Gold inner rim */}
      <rect
        x="4.5"
        y="4.5"
        width="39"
        height="39"
        rx="10"
        fill="none"
        stroke="#bd9a3c"
        strokeWidth="1.25"
        opacity="0.9"
      />

      {/* Leaf */}
      <g
        fill="none"
        stroke="#f6f4ec"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M24 10 C 32 18, 33.5 28, 24 39 C 14.5 28, 16 18, 24 10 Z" />
        {/* Midrib in gold */}
        <path d="M24 13.5 L 24 36.5" stroke="#bd9a3c" />
        {/* Veins */}
        <path d="M24 20 L 18.5 17.5" />
        <path d="M24 20 L 29.5 17.5" />
        <path d="M24 26 L 17.5 24" />
        <path d="M24 26 L 30.5 24" />
        <path d="M24 31.5 L 19 30" />
        <path d="M24 31.5 L 29 30" />
      </g>
    </svg>
  );
}
