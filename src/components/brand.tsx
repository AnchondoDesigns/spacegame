import Link from "next/link";
import { Leaf } from "lucide-react";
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
      <span className="grid h-9 w-9 place-items-center rounded-lg bg-primary text-primary-foreground shadow-sm ring-1 ring-gold/30">
        <Leaf className="h-5 w-5" />
      </span>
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
