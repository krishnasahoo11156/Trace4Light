"use client";

const VARIANT_CLASSES = {
  primary:
    "bg-terracotta text-paper hover:bg-terracotta-hover border border-transparent",
  secondary:
    "bg-paper text-ink border border-stone hover:bg-ink/5",
  ghost:
    "bg-transparent text-deep-terracotta border border-transparent hover:bg-ink/5",
};

const SIZE_CLASSES = {
  sm: "min-h-[44px] px-[12px] py-[8px] text-[14px]",
  md: "min-h-[44px] px-[16px] py-[10px] text-[16px]",
  lg: "min-h-[48px] px-[24px] py-[12px] text-[16px]",
};

/**
 * Accessible button that darkens on hover, scales to 98% on press,
 * and preserves its exact width while loading.
 */
export default function Button({
  children,
  variant = "primary",
  size = "md",
  loading = false,
  disabled = false,
  type = "button",
  className = "",
  ...props
}) {
  const isDisabled = disabled || loading;
  const variantClass = VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary;
  const sizeClass = SIZE_CLASSES[size] || SIZE_CLASSES.md;

  return (
    <button
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      className={`relative inline-flex items-center justify-center rounded-control font-sans font-medium leading-none transition-[background-color,transform,opacity] duration-150 select-none ${
        isDisabled
          ? "cursor-not-allowed opacity-60"
          : "cursor-pointer active:scale-[0.98]"
      } ${variantClass} ${sizeClass} ${className}`}
      {...props}
    >
      <span
        className={`inline-flex items-center gap-[8px] ${
          loading ? "opacity-0" : "opacity-100"
        }`}
      >
        {children}
      </span>

      {loading ? (
        <span
          className="absolute inset-0 flex items-center justify-center"
          aria-live="polite"
        >
          <svg
            className="h-[18px] w-[18px] animate-spin"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="9"
              stroke="currentColor"
              strokeWidth="2.5"
            />
            <path
              className="opacity-90"
              fill="currentColor"
              d="M12 3a9 9 0 0 1 9 9h-2.5A6.5 6.5 0 0 0 12 5.5V3z"
            />
          </svg>
          <span className="sr-only">Loading</span>
        </span>
      ) : null}
    </button>
  );
}
