import { useId } from "react";

/**
 * Form input with Stone (#6E665A) border, 8px radius, single clean focus ring,
 * 16px+ text to prevent mobile zoom, persistent error border when focused,
 * and optional endAdornment (e.g. Show/Hide password toggle).
 */
export default function Input({
  label,
  hint,
  error,
  id,
  endAdornment,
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
    <div className={`flex min-w-0 flex-col gap-[8px] ${className}`}>
      {label ? (
        <label
          htmlFor={inputId}
          className="text-[14px] font-medium leading-[1.3] text-ink"
        >
          {label}
        </label>
      ) : null}

      <div className="relative flex items-center">
        <input
          id={inputId}
          suppressHydrationWarning
          aria-invalid={error ? "true" : undefined}
          aria-describedby={describedBy}
          className={`t4l-input min-h-[44px] w-full rounded-control bg-paper px-[12px] py-[10px] font-sans text-[16px] leading-[1.4] text-ink placeholder:text-stone/75 disabled:cursor-not-allowed disabled:opacity-60 ${
            endAdornment ? "pr-[68px]" : ""
          } ${inputClassName}`}
          {...props}
        />

        {endAdornment ? (
          <div className="absolute right-[4px] flex items-center">
            {endAdornment}
          </div>
        ) : null}
      </div>

      {error ? (
        <p
          id={errorId}
          role="alert"
          className="text-[14px] leading-[1.4] text-deep-terracotta"
        >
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
