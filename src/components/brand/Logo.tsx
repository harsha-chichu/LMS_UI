import Link from "next/link";
import { BRAND_NAME } from "@/lib/brand";
import { cn } from "@/lib/utils";

/** One honeycomb cell in the accent colour. Sits after the name like a full stop. */
export function HexMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden data-hex className={cn("inline-block size-[0.34em] shrink-0", className)}>
      <path d="M12 1.6 21 6.8v10.4L12 22.4 3 17.2V6.8Z" fill="var(--brand)" stroke="var(--brand)" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  );
}

/** "BeePrep" followed by the hexagon. */
export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-baseline", className)}>
      {BRAND_NAME}
      <HexMark className="ml-[0.08em]" />
    </span>
  );
}

export function Logo({ className, href = "/" }: { className?: string; href?: string }) {
  return (
    <Link
      href={href}
      aria-label={`${BRAND_NAME} home`}
      className={cn("text-xl font-semibold tracking-tight text-foreground", className)}
    >
      <Wordmark />
    </Link>
  );
}
