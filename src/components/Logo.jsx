import Image from "next/image";
import Link from "next/link";

const SIZE_MAP = {
  sm: { icon: 22, text: "text-[20px]" },
  md: { icon: 28, text: "text-[24px]" },
  lg: { icon: 34, text: "text-[28px]" },
};

/**
 * Trace4Light terracotta tile mark and wordmark for light backgrounds.
 */
export default function Logo({
  href = "/",
  size = "md",
  showWordmark = true,
  className = "",
}) {
  const dimensions = SIZE_MAP[size] || SIZE_MAP.md;

  const content = (
    <span className={`inline-flex items-center gap-[10px] ${className}`}>
      <Image
        src="/brand/trace4light-tile-terracotta.svg"
        alt={showWordmark ? "" : "Trace4Light"}
        width={dimensions.icon}
        height={dimensions.icon}
        unoptimized
        priority
        className="shrink-0"
      />
      {showWordmark ? (
        <span
          className={`font-heading font-medium leading-none tracking-[-0.015em] text-ink ${dimensions.text}`}
        >
          Trace4Light
        </span>
      ) : null}
    </span>
  );

  if (!href) {
    return content;
  }

  return (
    <Link
      href={href}
      className="inline-flex min-h-[44px] items-center rounded-control text-ink no-underline hover:text-ink"
      aria-label="Trace4Light home"
    >
      {content}
    </Link>
  );
}
