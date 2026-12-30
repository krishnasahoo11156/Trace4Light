"use client";

import Button from "@/components/ui/Button";
import Panel from "@/components/ui/Panel";

/**
 * Shared loading, empty, and error state views for dashboard pages.
 */
export default function DataStateNotice({
  state,
  title,
  message,
  actionLabel,
  onAction,
  skeletonCount = 3,
}) {
  if (state === "loading") {
    return (
      <div
        role="status"
        aria-live="polite"
        aria-label={title || "Loading data"}
        className="flex flex-col gap-[24px]"
      >
        <span className="sr-only">{title || "Loading dashboard data..."}</span>
        <div className="grid grid-cols-1 gap-[16px] sm:grid-cols-3">
          {Array.from({ length: skeletonCount }).map((_, index) => (
            <Panel key={index}>
              <div className="flex animate-pulse flex-col gap-[12px]">
                <div className="h-[14px] w-[96px] rounded-[4px] bg-sand/70" />
                <div className="h-[32px] w-[72px] rounded-[4px] bg-sand" />
                <div className="h-[14px] w-[120px] rounded-[4px] bg-sand/60" />
              </div>
            </Panel>
          ))}
        </div>

        <Panel>
          <div className="flex animate-pulse flex-col gap-[16px]">
            <div className="h-[20px] w-[160px] rounded-[4px] bg-sand" />
            <div className="h-[180px] w-full rounded-control bg-sand/50" />
          </div>
        </Panel>
      </div>
    );
  }

  if (state === "error") {
    return (
      <Panel
        title={title || "Could not load analytics"}
        subtitle={
          message ||
          "Something interrupted this sample view. Try loading it again."
        }
      >
        <div className="flex flex-wrap items-center justify-between gap-[16px]">
          <p
            role="alert"
            className="text-[14px] font-medium text-deep-terracotta"
          >
            Preview state: error
          </p>
          {onAction ? (
            <Button variant="primary" onClick={onAction}>
              {actionLabel || "Try again"}
            </Button>
          ) : null}
        </div>
      </Panel>
    );
  }

  if (state === "empty") {
    return (
      <Panel
        title={title || "No visits recorded yet"}
        subtitle={
          message ||
          "Once a connected site receives its first page view, visitor trails and counts will appear here."
        }
      >
        {onAction ? (
          <Button variant="secondary" onClick={onAction}>
            {actionLabel || "Reset view"}
          </Button>
        ) : null}
      </Panel>
    );
  }

  return null;
}
