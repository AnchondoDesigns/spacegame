import Link from "next/link";
import { LogoMark } from "@/components/logo-mark";
import { cn } from "@/lib/utils";

/**
 * Brand wordmark. The mark + name are isolated here so swapping in the real
 * Rare & Exotic logo later is a single-file change.
 */
export function Brand({
  href = "/dashboard",
  className,
  compact = false,
  onClick,
}: {
  href?: string;
  className?: string;
  compact?: boolean;
  onClick?: () => void;
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className={cn("flex items-center gap-2.5 group", className)}
    >
      <LogoMark className="h-9 w-9 shrink-0 rounded-lg shadow-sm" />
      {!compact && (
        <span className="leading-tight">
          <span className="block font-display text-base font-semibold tracking-tight text-foreground">
            Rare &amp; Exotic
          </span>
          <span className="block text-[0.65rem] font-medium uppercase tracking-[0.18em] text-gold">
            Training &amp; Compliance
          </span>
        </span>
      )}
    </Link>
  );
}
