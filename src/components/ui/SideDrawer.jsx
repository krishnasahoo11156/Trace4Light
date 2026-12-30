"use client";

import { useEffect, useId, useRef, useState } from "react";

const TRANSITION_MS = 200;

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "[tabindex]:not([tabindex='-1'])",
].join(", ");

/**
 * Floating side drawer with 200ms slide/fade animation, Esc-to-close,
 * focus trapping while open, and focus restoration to the trigger on close.
 */
export default function SideDrawer({
  open,
  onClose,
  title,
  description,
  children,
}) {
  const titleId = useId();
  const descriptionId = useId();
  const closeButtonRef = useRef(null);
  const drawerRef = useRef(null);
  const previousFocusRef = useRef(null);

  const [mounted, setMounted] = useState(open);
  const [visible, setVisible] = useState(false);

  if (open && !mounted) {
    setMounted(true);
  }

  useEffect(() => {
    if (open && mounted) {
      if (
        !previousFocusRef.current &&
        document.activeElement instanceof HTMLElement
      ) {
        previousFocusRef.current = document.activeElement;
      }

      if (closeButtonRef.current) {
        closeButtonRef.current.focus();
      }

      const frame = requestAnimationFrame(() => {
        setVisible(true);
      });
      return () => cancelAnimationFrame(frame);
    }

    if (!open && mounted) {
      const frame = requestAnimationFrame(() => {
        setVisible(false);
      });
      const timer = setTimeout(() => {
        setMounted(false);
      }, TRANSITION_MS);
      return () => {
        cancelAnimationFrame(frame);
        clearTimeout(timer);
      };
    }

    if (!open && !mounted && previousFocusRef.current) {
      previousFocusRef.current.focus();
      previousFocusRef.current = null;
    }

    return undefined;
  }, [open, mounted]);

  useEffect(() => {
    if (!open) {
      return undefined;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }

      if (event.key === "Tab" && drawerRef.current) {
        const focusable = Array.from(
          drawerRef.current.querySelectorAll(FOCUSABLE_SELECTOR)
        );
        if (focusable.length === 0) {
          return;
        }
        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onClose]);

  if (!mounted) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        aria-hidden="true"
        onClick={onClose}
        className={`fixed inset-0 bg-ink/30 transition-opacity duration-200 ${
          visible ? "opacity-100" : "opacity-0"
        }`}
      />

      <div
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        aria-describedby={description ? descriptionId : undefined}
        className={`relative z-10 flex h-full w-full max-w-[440px] flex-col bg-paper shadow-[var(--shadow-floating)] transition-transform duration-200 ease-out sm:rounded-l-[14px] ${
          visible ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="flex items-start justify-between gap-[16px] border-b border-sand px-[24px] py-[20px]">
          <div className="flex flex-col gap-[4px]">
            {title ? (
              <h2
                id={titleId}
                className="font-heading text-[20px] font-normal leading-[1.25] text-ink"
              >
                {title}
              </h2>
            ) : null}
            {description ? (
              <p
                id={descriptionId}
                className="text-[14px] leading-[1.45] text-stone"
              >
                {description}
              </p>
            ) : null}
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="inline-flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-control text-stone transition-[background-color,transform,color] duration-150 hover:bg-ink/5 hover:text-ink active:scale-[0.98]"
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 20 20"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M5 5l10 10M15 5L5 15"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-[24px] py-[24px]">
          {children}
        </div>
      </div>
    </div>
  );
}
