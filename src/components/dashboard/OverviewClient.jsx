"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import Panel from "@/components/ui/Panel";
import DataStateNotice from "@/components/dashboard/DataStateNotice";
import SiteSelector from "@/components/dashboard/SiteSelector";
import TrafficChart from "@/components/dashboard/TrafficChart";
import {
  formatDuration,
  formatRelativeToSampleNow,
  getOverviewData,
  normalizeSelectedSiteId,
} from "@/data/sampleDashboardData";
import { resolveDevPreviewState } from "@/lib/viewState";

/**
 * Overview client view with URL-synced site selector, KPI summary,
 * timeframe traffic chart, recent activity, and dev preview states.
 */
export default function OverviewClient() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const previewState = resolveDevPreviewState(searchParams);
  const selectedSiteId = normalizeSelectedSiteId(searchParams.get("site"));

  function updateQueryParam(key, nextValue) {
    const params = new URLSearchParams(searchParams.toString());
    if (!nextValue || nextValue === "all") {
      params.delete(key);
    } else {
      params.set(key, nextValue);
    }
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, {
      scroll: false,
    });
  }

  const overview = getOverviewData(selectedSiteId);

  return (
    <div className="flex flex-col gap-[24px]">
      <div className="flex flex-wrap items-end justify-between gap-[16px]">
        <div className="flex min-w-0 flex-col gap-[6px]">
          <h1 className="font-heading text-[clamp(28px,5vw,44px)] font-normal leading-[1.15] text-ink">
            Overview
          </h1>
          <p className="max-w-[60ch] text-[14px] leading-[1.5] text-stone">
            Sample data anchored to Dec 30, 2026 · 12:00 UTC. Live means
            activity in the last 60s; visits end after 30m of inactivity.
          </p>
        </div>

        <SiteSelector
          value={selectedSiteId}
          onChange={(nextSite) => updateQueryParam("site", nextSite)}
          className="w-full sm:w-auto"
        />
      </div>

      {previewState !== "ready" ? (
        <DataStateNotice
          state={previewState}
          title={
            previewState === "empty"
              ? "No overview data yet"
              : previewState === "error"
                ? "Could not load overview"
                : "Loading overview"
          }
          message={
            previewState === "empty"
              ? "Add a site and send your first event to see live visitors, visits today, and traffic."
              : previewState === "error"
                ? "A temporary issue prevented loading sample overview metrics."
                : undefined
          }
          actionLabel="Return to sample data"
          onAction={() => updateQueryParam("state", "")}
        />
      ) : (
        <>
          {/* KPI summary */}
          <section
            aria-label="Key metrics"
            className="grid grid-cols-1 gap-[16px] sm:grid-cols-3"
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
          <TrafficChart traffic={overview.traffic} />

          {/* Recent activity */}
          <Panel
            title="Recent activity"
            subtitle={
              overview.selectedSite
                ? `Latest sample visits on ${overview.selectedSite.domain}`
                : "Latest sample visits across all connected sites"
            }
          >
            {overview.recentActivity.length === 0 ? (
              <p className="text-[16px] text-stone">
                No sample visits recorded for{" "}
                {overview.selectedSite?.name || "this selection"} yet — waiting
                for the first event.
              </p>
            ) : (
              <ul className="flex flex-col divide-y divide-sand">
                {overview.recentActivity.map((visit) => {
                  const firstPage = visit.pages[0]?.path || "/";
                  const lastPage =
                    visit.pages[visit.pages.length - 1]?.path || firstPage;
                  const routeSummary =
                    firstPage === lastPage
                      ? firstPage
                      : `${firstPage} → ${lastPage}`;

                  return (
                    <li
                      key={visit.id}
                      className="flex flex-col gap-[8px] py-[14px] first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex min-w-0 flex-col gap-[4px]">
                        <div className="flex flex-wrap items-center gap-[8px]">
                          <span className="text-[16px] font-medium text-ink">
                            {visit.visitorId}
                          </span>
                          <span className="text-[14px] text-stone">
                            {visit.siteDomain}
                          </span>
                          {visit.isLive ? (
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
                          {routeSummary} · {visit.pages.length}{" "}
                          {visit.pages.length === 1 ? "page" : "pages"}
                        </span>
                      </div>

                      <div className="flex shrink-0 items-center justify-between gap-[16px] text-[14px] sm:justify-end">
                        <span className="font-medium text-ink">
                          {formatDuration(visit.activeSeconds)}
                        </span>
                        <span className="text-stone">
                          {formatRelativeToSampleNow(visit.lastActivityAt)}
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>
        </>
      )}
    </div>
  );
}
