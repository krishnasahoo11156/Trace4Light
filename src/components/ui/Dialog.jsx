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
 * Accessible modal dialog with 200ms open/close animation, Esc dismissal,
 * focus trap & restoration, background scroll lock + restoration, and
 * dvh sizing so forms stay usable when mobile keyboards open.
 */
export default function Dialog({
  open,
  onClose,
  title,
  description,
  initialFocusRef,
  children,
}) {
  const titleId = useId();
  const descriptionId = useId();
  const closeButtonRef = useRef(null);
  const dialogRef = useRef(null);
  const previousFocusRef = useRef(null);

  const [mounted, setMounted] = useState(open);
  const [visible, setVisible] = useState(false);

  if (open && !mounted) {
    setMounted(true);
  }

  useEffect(() => {
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (open && mounted) {
      if (
        !previousFocusRef.current &&
        document.activeElement instanceof HTMLElement
      ) {
        previousFocusRef.current = document.activeElement;
      }

      const focusTarget = initialFocusRef?.current || closeButtonRef.current;
      if (focusTarget) {
        focusTarget.focus({ preventScroll: true });
      }

      if (reducedMotion) {
        const frame = requestAnimationFrame(() => {
          setVisible(true);
        });
        return () => cancelAnimationFrame(frame);
      }

      let frame2 = 0;
      const frame1 = requestAnimationFrame(() => {
        frame2 = requestAnimationFrame(() => {
          setVisible(true);
        });
      });
      return () => {
        cancelAnimationFrame(frame1);
        cancelAnimationFrame(frame2);
      };
    }

    if (!open && mounted) {
      const frame = requestAnimationFrame(() => {
        setVisible(false);
      });
      const timer = setTimeout(
        () => {
          setMounted(false);
        },
        reducedMotion ? 0 : TRANSITION_MS + 30
      );
      return () => {
        cancelAnimationFrame(frame);
        clearTimeout(timer);
      };
    }

    if (!open && !mounted && previousFocusRef.current) {
      previousFocusRef.current.focus({ preventScroll: true });
      previousFocusRef.current = null;
    }

    return undefined;
  }, [open, mounted, initialFocusRef]);

  // Lock background scroll while mounted and restore overflow & scroll position after closing.
  useEffect(() => {
    if (!mounted) {
      return undefined;
    }

    const htmlEl = document.documentElement;
    const bodyEl = document.body;
    const savedScrollX = window.scrollX;
    const savedScrollY = window.scrollY;
    const prevHtmlOverflow = htmlEl.style.overflow;
    const prevBodyOverflow = bodyEl.style.overflow;
    const prevBodyPaddingRight = bodyEl.style.paddingRight;

    const scrollbarWidth = window.innerWidth - htmlEl.clientWidth;
    htmlEl.style.overflow = "hidden";
    bodyEl.style.overflow = "hidden";
    if (scrollbarWidth > 0) {
      bodyEl.style.paddingRight = `${scrollbarWidth}px`;
    }

    return () => {
      htmlEl.style.overflow = prevHtmlOverflow;
      bodyEl.style.overflow = prevBodyOverflow;
      bodyEl.style.paddingRight = prevBodyPaddingRight;
      window.scrollTo({
        left: savedScrollX,
        top: savedScrollY,
        behavior: "instant",
      });
    };
  }, [mounted]);

  // Trap focus and close on Esc while open.
  useEffect(() => {
    if (!open) {
      return undefined;
    }

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }

      if (event.key === "Tab" && dialogRef.current) {
        const focusable = Array.from(
          dialogRef.current.querySelectorAll(FOCUSABLE_SELECTOR)
        );
        if (focusable.length === 0) {
          event.preventDefault();
          dialogRef.current.focus();
          return;
        }
        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (event.shiftKey) {
          if (
            document.activeElement === first ||
            !dialogRef.current.contains(document.activeElement)
          ) {
            event.preventDefault();
            last.focus();
          }
        } else if (
          document.activeElement === last ||
          !dialogRef.current.contains(document.activeElement)
        ) {
          event.preventDefault();
          first.focus();
        }
      }
    }

    function handleFocusIn(event) {
      if (dialogRef.current && !dialogRef.current.contains(event.target)) {
        const focusable = dialogRef.current.querySelectorAll(FOCUSABLE_SELECTOR);
        if (focusable.length > 0) {
          focusable[0].focus();
        } else {
          dialogRef.current.focus();
        }
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("focusin", handleFocusIn);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("focusin", handleFocusIn);
    };
  }, [open, onClose]);

  if (!mounted) {
    return null;
  }

  const phase = open ? "opening" : "closing";

  function handleTransitionEnd(event) {
    if (
      !open &&
      event.target === dialogRef.current &&
      event.propertyName === "opacity"
    ) {
      setMounted(false);
    }
  }

  return (
    <div
      style={{
        paddingTop: "max(12px, env(safe-area-inset-top))",
        paddingBottom: "max(12px, env(safe-area-inset-bottom))",
        paddingLeft: "max(12px, env(safe-area-inset-left))",
        paddingRight: "max(12px, env(safe-area-inset-right))",
      }}
      className="fixed inset-0 z-50 flex items-center justify-center sm:p-[24px]"
    >
      <div
        aria-hidden="true"
        data-phase={phase}
        data-visible={visible ? "true" : "false"}
        onClick={onClose}
        className="t4l-dialog-backdrop fixed inset-0 bg-ink/30"
      />

      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        aria-describedby={description ? descriptionId : undefined}
        data-phase={phase}
        data-visible={visible ? "true" : "false"}
        onTransitionEnd={handleTransitionEnd}
        className="t4l-dialog-panel relative z-10 flex max-h-[calc(100dvh-24px)] w-full max-w-[480px] flex-col overflow-hidden rounded-panel bg-paper shadow-[var(--shadow-floating)] focus:outline-none sm:max-h-[calc(100dvh-48px)]"
      >
        <div className="flex shrink-0 items-start justify-between gap-[16px] border-b border-sand px-[20px] py-[16px] sm:px-[24px] sm:py-[20px]">
          <div className="flex min-w-0 flex-col gap-[4px]">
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
            aria-label="Close dialog"
            className="t4l-hover-tint inline-flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-control text-stone focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deep-terracotta"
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

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-[20px] py-[20px] sm:px-[24px] sm:py-[24px]">
          {children}
        </div>
      </div>
    </div>
  );
}
