"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import Panel from "@/components/ui/Panel";
import AutoRefresh from "@/components/dashboard/AutoRefresh";
import DataStateNotice from "@/components/dashboard/DataStateNotice";
import SiteSelector from "@/components/dashboard/SiteSelector";
import TrafficChart from "@/components/dashboard/TrafficChart";
import { formatDuration, formatRelativeTime } from "@/lib/analytics";
import { resolveDevPreviewState } from "@/lib/viewState";

/**
 * Overview client view backed by real Supabase queries, with empty states
 * for accounts without tracking data yet and dev ?state= preview support.
 */
export default function OverviewClient({
  sites = [],
  overview,
  queryError = null,
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const previewState = resolveDevPreviewState(searchParams);
  const selectedSiteId = overview?.selectedSiteId || "all";

  function updateQueryParam(key, nextValue) {
    const params = new URLSearchParams(searchParams.toString());
    if (!nextValue || (key === "site" && nextValue === "all")) {
      params.delete(key);
    } else {
      params.set(key, nextValue);
    }
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, {
      scroll: false,
    });
  }

  function buildVisitorHref(visitorId) {
    const params = new URLSearchParams();
    if (selectedSiteId !== "all") {
      params.set("site", selectedSiteId);
    }
    params.set("visitor", visitorId);
    return `/dashboard/visitors?${params.toString()}`;
  }

  const effectiveState =
    previewState !== "ready"
      ? previewState
      : queryError
        ? "error"
        : !overview || !overview.hasAnyData
          ? "empty"
          : "ready";

  return (
    <div className="flex flex-col gap-[24px]">
      <AutoRefresh
        enabled={
          previewState === "ready" &&
          (effectiveState === "ready" || effectiveState === "empty")
        }
      />
      <div className="flex flex-wrap items-end justify-between gap-[16px]">
        <div className="flex min-w-0 flex-col gap-[6px]">
          <h1 className="font-heading text-[clamp(28px,5vw,44px)] font-normal leading-[1.15] text-ink">
            Overview
          </h1>
          <p className="max-w-[60ch] text-[14px] leading-[1.5] text-stone">
            Live means activity in the last 60s; visits end after 30m of
            inactivity. Updates every 15s while visible.
          </p>
        </div>

        <SiteSelector
          sites={sites}
          value={selectedSiteId}
          onChange={(nextSite) => updateQueryParam("site", nextSite)}
          className="w-full sm:w-auto"
        />
      </div>

      {effectiveState !== "ready" ? (
        <DataStateNotice
          state={effectiveState}
          title={
            effectiveState === "loading"
              ? "Loading overview"
              : effectiveState === "error"
                ? "Could not load overview"
                : sites.length === 0
                  ? "No sites added yet"
                  : overview?.selectedSite
                    ? `No visits yet for ${overview.selectedSite.name}`
                    : "No visits recorded yet"
          }
          message={
            effectiveState === "error"
              ? queryError ||
                "A temporary issue prevented loading overview metrics."
              : effectiveState === "empty"
                ? sites.length === 0
                  ? "Add your first Vercel site on the Sites page to get started."
                  : "Once tracking is enabled and your sites receive visits, live visitors, active time, and traffic will appear here."
                : undefined
          }
          actionLabel={
            previewState !== "ready"
              ? "Return to view"
              : effectiveState === "error"
                ? "Try again"
                : "Go to Sites"
          }
          onAction={() => {
            if (previewState !== "ready") {
              updateQueryParam("state", "");
            } else if (effectiveState === "error") {
              router.refresh();
            } else {
              router.push("/dashboard/sites");
            }
          }}
        />
      ) : (
        <>
          {/* KPI summary */}
          <section
            key={`kpi-${selectedSiteId}`}
            aria-label="Key metrics"
            className="t4l-fade-180 grid grid-cols-1 gap-[16px] sm:grid-cols-3"
          >
            <Panel>
              <div className="flex flex-col gap-[8px]">
                <div className="flex items-center justify-between gap-[8px]">
                  <span className="text-[14px] font-medium text-stone">
                    Live visitors
                  </span>
                  <span
                    className={`inline-block h-[10px] w-[10px] rounded-full ${
                      overview.liveVisitors > 0 ? "bg-sage" : "bg-sand"
                    }`}
                    aria-hidden="true"
                  />
                </div>
                <p className="font-heading text-[28px] font-normal leading-[1.15] text-ink sm:text-[44px]">
                  {overview.liveVisitors}
                </p>
                <span className="text-[14px] text-stone">
                  Active in last 60s
                </span>
              </div>
            </Panel>

            <Panel>
              <div className="flex flex-col gap-[8px]">
                <span className="text-[14px] font-medium text-stone">
                  Visits today
                </span>
                <p className="font-heading text-[28px] font-normal leading-[1.15] text-ink sm:text-[44px]">
                  {overview.visitsToday}
                </p>
                <span className="text-[14px] text-stone">
                  30m inactivity rule
                </span>
              </div>
            </Panel>

            <Panel>
              <div className="flex flex-col gap-[8px]">
                <span className="text-[14px] font-medium text-stone">
                  Average active time
                </span>
                <p className="font-heading text-[28px] font-normal leading-[1.15] text-ink sm:text-[44px]">
                  {formatDuration(overview.avgActiveSeconds)}
                </p>
                <span className="text-[14px] text-stone">
                  Visible tab time today
                </span>
              </div>
            </Panel>
          </section>

          {/* Traffic chart */}
          <TrafficChart traffic={overview.traffic} siteKey={selectedSiteId} />

          {/* Recent activity (up to 8 latest page views) */}
          <Panel
            key={`recent-${selectedSiteId}`}
            className="t4l-fade-180"
            title="Recent activity"
            subtitle={
              overview.selectedSite
                ? `Latest page views on ${overview.selectedSite.name} (${overview.selectedSite.domain})`
                : "Latest page views across all sites"
            }
          >
            {overview.recentActivity.length === 0 ? (
              <p className="text-[16px] text-stone">
                No page views recorded for{" "}
                {overview.selectedSite?.name || "this selection"} yet.
              </p>
            ) : (
              <ul className="flex flex-col divide-y divide-sand">
                {overview.recentActivity.map((view) => (
                  <li key={view.id}>
                    <Link
                      href={buildVisitorHref(view.visitorId)}
                      className="t4l-hover-tint -mx-[10px] flex min-h-[44px] flex-col gap-[8px] rounded-control px-[10px] py-[12px] text-ink no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deep-terracotta sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex min-w-0 flex-col gap-[4px]">
                        <div className="flex flex-wrap items-center gap-[8px]">
                          <span className="text-[16px] font-medium text-ink">
                            {view.path}
                          </span>
                          <span className="text-[14px] text-stone">
                            {view.title}
                          </span>
                          {view.isLive ? (
                            <span className="inline-flex items-center gap-[6px] rounded-control bg-cream px-[8px] py-[2px] text-[14px] font-medium text-sage">
                              <span
                                className="h-[7px] w-[7px] rounded-full bg-sage"
                                aria-hidden="true"
                              />
                              Live
                            </span>
                          ) : null}
                        </div>
                        <span className="truncate text-[14px] text-stone">
                          {view.visitorLabel} · {view.siteDomain}
                        </span>
                      </div>

                      <div className="flex shrink-0 items-center justify-between gap-[16px] text-[14px] sm:justify-end">
                        <span className="font-medium text-ink">
                          {formatDuration(view.activeSeconds)}
                        </span>
                        <span className="text-stone">
                          {formatRelativeTime(view.viewedAt)}
                        </span>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </>
      )}
    </div>
  );
}
