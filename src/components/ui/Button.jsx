"use client";

const VARIANT_CLASSES = {
  primary: "t4l-btn-primary",
  secondary: "t4l-btn-secondary",
  ghost: "t4l-btn-ghost",
};

const SIZE_CLASSES = {
  sm: "min-h-[44px] px-[12px] py-[8px] text-[14px]",
  md: "min-h-[44px] px-[16px] py-[10px] text-[16px]",
  lg: "min-h-[48px] px-[24px] py-[12px] text-[16px]",
};

/**
 * Accessible button with 180ms ease-out hover/shadow polish (hover-capable devices only),
 * scale(0.98) press feedback, and exact width preservation while loading.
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
      className={`t4l-btn relative inline-flex items-center justify-center rounded-control font-sans font-medium leading-none select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deep-terracotta ${
        isDisabled ? "cursor-not-allowed opacity-60" : "cursor-pointer"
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
