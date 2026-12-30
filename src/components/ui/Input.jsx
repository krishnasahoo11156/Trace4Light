import { useId } from "react";

/**
 * Form input with Stone (#6E665A) border, 8px radius, 44px touch target,
 * and accessible hint/error descriptions.
 */
export default function Input({
  label,
  hint,
  error,
  id,
  className = "",
  inputClassName = "",
  ...props
}) {
  const generatedId = useId();
  const inputId = id || generatedId;
  const hintId = hint ? `${inputId}-hint` : undefined;
  const errorId = error ? `${inputId}-error` : undefined;
  const describedBy = [errorId, hintId].filter(Boolean).join(" ") || undefined;

  return (
    <div className={`flex flex-col gap-[8px] ${className}`}>
      {label ? (
        <label
          htmlFor={inputId}
          className="text-[14px] font-medium leading-[1.3] text-ink"
        >
          {label}
        </label>
      ) : null}

      <input
        id={inputId}
        aria-invalid={error ? "true" : undefined}
        aria-describedby={describedBy}
        className={`min-h-[44px] w-full rounded-control border bg-paper px-[12px] py-[10px] font-sans text-[16px] leading-[1.4] text-ink placeholder:text-stone/75 transition-colors duration-150 focus:outline-2 focus:outline-offset-2 focus:outline-deep-terracotta disabled:cursor-not-allowed disabled:opacity-60 ${
          error ? "border-deep-terracotta" : "border-stone"
        } ${inputClassName}`}
        {...props}
      />

      {error ? (
        <p id={errorId} role="alert" className="text-[14px] leading-[1.4] text-deep-terracotta">
          {error}
        </p>
      ) : null}

      {hint ? (
        <p id={hintId} className="text-[14px] leading-[1.4] text-stone">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
