"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

const DEFAULT_INTERVAL_MS = 15000;

/**
 * Periodically refreshes Server Component data every 15s only while the
 * browser tab is visible, pausing when hidden.
 */
export default function AutoRefresh({
  intervalMs = DEFAULT_INTERVAL_MS,
  enabled = true,
}) {
  const router = useRouter();
  const lastRefreshAtRef = useRef(0);

  useEffect(() => {
    if (!enabled) {
      return undefined;
    }

    lastRefreshAtRef.current = Date.now();
    let timerId = null;

    function refreshNow() {
      lastRefreshAtRef.current = Date.now();
      router.refresh();
    }

    function startTimer() {
      if (timerId !== null || document.visibilityState !== "visible") {
        return;
      }
      timerId = setInterval(() => {
        if (document.visibilityState === "visible") {
          refreshNow();
        }
      }, intervalMs);
    }

    function stopTimer() {
      if (timerId !== null) {
        clearInterval(timerId);
        timerId = null;
      }
    }

    function handleVisibilityChange() {
      if (document.visibilityState === "hidden") {
        stopTimer();
      } else if (document.visibilityState === "visible") {
        if (Date.now() - lastRefreshAtRef.current >= intervalMs) {
          refreshNow();
        }
        startTimer();
      }
    }

    startTimer();
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      stopTimer();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [enabled, intervalMs, router]);

  return null;
}
