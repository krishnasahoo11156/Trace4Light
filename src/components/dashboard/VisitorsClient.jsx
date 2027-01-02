"use client";

import { useId, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Panel from "@/components/ui/Panel";
import SideDrawer from "@/components/ui/SideDrawer";
import AutoRefresh from "@/components/dashboard/AutoRefresh";
import DataStateNotice from "@/components/dashboard/DataStateNotice";
import SiteSelector from "@/components/dashboard/SiteSelector";
import {
  formatDuration,
  formatIstDateTime,
  formatRelativeTime,
} from "@/lib/analytics";
import { resolveDevPreviewState } from "@/lib/viewState";

const SEGMENTS = [
  { key: "all", label: "All" },
  { key: "new", label: "New" },
  { key: "returning", label: "Returning" },
];

function getTrailDotSize(activeSeconds) {
  return Math.max(10, Math.min(20, Math.round(8 + activeSeconds / 15)));
}

function VisitorDrawerBody({ visitor, onClose }) {
  const baseId = useId();
  const [expandedIds, setExpandedIds] = useState(
    () => new Set(visitor.visits[0] ? [visitor.visits[0].id] : [])
  );

  function toggleVisit(visitId) {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(visitId)) {
        next.delete(visitId);
      } else {
        next.add(visitId);
      }
      return next;
    });
  }

  const hasGps =
    typeof visitor.gpsLat === "number" && typeof visitor.gpsLng === "number";
  const gpsCoordsText = hasGps
    ? `${visitor.gpsLat.toFixed(5)}, ${visitor.gpsLng.toFixed(5)}${
        typeof visitor.gpsAccuracyM === "number"
          ? ` (±${visitor.gpsAccuracyM}m)`
          : ""
      }`
    : "Unknown";
  const gpsMapUrl = hasGps
    ? `https://www.openstreetmap.org/?mlat=${encodeURIComponent(
        visitor.gpsLat
      )}&mlon=${encodeURIComponent(visitor.gpsLng)}#map=16/${encodeURIComponent(
        visitor.gpsLat
      )}/${encodeURIComponent(visitor.gpsLng)}`
    : null;

  const metadataRows = [
    { label: "First seen", value: formatIstDateTime(visitor.firstSeen) },
    {
      label: "Last seen",
      value: `${formatIstDateTime(visitor.lastSeen)} (${formatRelativeTime(visitor.lastSeen)})`,
    },
    { label: "Location", value: visitor.location },
    { label: "Exact GPS", value: gpsCoordsText, href: gpsMapUrl },
    { label: "ISP / Org", value: visitor.isp },
    { label: "Device", value: visitor.device },
    { label: "Hardware model", value: visitor.deviceModel },
    { label: "OS", value: visitor.os },
    { label: "Browser", value: visitor.browser },
    { label: "Screen", value: visitor.screenSize },
    { label: "Language", value: visitor.language },
    { label: "Timezone", value: visitor.timezone },
    { label: "Referrer", value: visitor.referrer },
  ];

  return (
    <div className="flex flex-col gap-[24px]">
      <div className="flex flex-wrap items-center justify-between gap-[8px] rounded-control bg-cream px-[12px] py-[10px]">
        <span className="inline-flex items-center gap-[8px] text-[14px] font-medium text-ink">
          <span
            className={`h-[8px] w-[8px] rounded-full ${
              visitor.isLive ? "bg-sage" : "bg-stone"
            }`}
            aria-hidden="true"
          />
          {visitor.isLive ? "Live visitor" : "Recent visitor"}
        </span>
        <span className="text-[14px] text-stone">{visitor.siteDomain}</span>
      </div>

      {/* Visitor attributes */}
      <section aria-label="Visitor details" className="flex flex-col gap-[8px]">
        <h3 className="font-heading text-[20px] font-normal text-ink">
          Details
        </h3>
        <dl className="grid grid-cols-1 divide-y divide-sand rounded-control bg-cream/55 px-[12px]">
          {metadataRows.map((row) => (
            <div
              key={row.label}
              className="flex flex-wrap items-baseline justify-between gap-[8px] py-[10px]"
            >
              <dt className="text-[14px] text-stone">{row.label}</dt>
              <dd className="text-right text-[14px] font-medium text-ink">
                {row.href ? (
                  <span className="inline-flex flex-wrap items-center justify-end gap-[8px]">
                    <span>{row.value}</span>
                    <a
                      href={row.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-deep-terracotta underline underline-offset-4 hover:text-terracotta-hover"
                    >
                      Open map
                    </a>
                  </span>
                ) : (
                  row.value
                )}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Expandable visits with page trail */}
      <section aria-label="Visit history" className="flex flex-col gap-[12px]">
        <div className="flex items-baseline justify-between gap-[8px]">
          <h3 className="font-heading text-[20px] font-normal text-ink">
            Visits ({visitor.visitCount})
          </h3>
          <span className="text-[14px] text-stone">
            Total active: {formatDuration(visitor.totalActiveSeconds)}
          </span>
        </div>

        {visitor.visits.length === 0 ? (
          <p className="text-[14px] text-stone">
            No visits recorded for this visitor yet.
          </p>
        ) : (
          <div className="flex flex-col gap-[12px]">
            {visitor.visits.map((visit, visitIndex) => {
              const isExpanded = expandedIds.has(visit.id);
              const panelId = `${baseId}-visit-${visit.id}`;
              return (
                <div
                  key={visit.id}
                  className="rounded-control bg-cream/55"
                >
                  <button
                    type="button"
                    aria-expanded={isExpanded}
                    aria-controls={panelId}
                    onClick={() => toggleVisit(visit.id)}
                    className="t4l-hover-tint flex min-h-[44px] w-full cursor-pointer items-center justify-between gap-[12px] rounded-control px-[12px] py-[10px] text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deep-terracotta"
                  >
                    <div className="flex min-w-0 flex-col gap-[2px]">
                      <span className="text-[14px] font-medium text-ink">
                        Visit {visitor.visits.length - visitIndex} ·{" "}
                        {formatIstDateTime(visit.startedAt)}
                      </span>
                      <span className="text-[14px] text-stone">
                        {visit.pages.length}{" "}
                        {visit.pages.length === 1 ? "page" : "pages"} ·{" "}
                        {formatDuration(visit.activeSeconds)} active
                      </span>
                    </div>

                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 18 18"
                      fill="none"
                      aria-hidden="true"
                      className={`shrink-0 text-stone transition-transform duration-[180ms] ease-out ${
                        isExpanded ? "rotate-180" : "rotate-0"
                      }`}
                    >
                      <path
                        d="M4.5 6.75L9 11.25l4.5-4.5"
                        stroke="currentColor"
                        strokeWidth="1.75"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </button>

                  <div
                    id={panelId}
                    data-expanded={isExpanded ? "true" : "false"}
                    aria-hidden={!isExpanded}
                    className="t4l-collapse"
                  >
                    <div className="t4l-collapse-inner">
                      <div className="border-t border-sand px-[12px] py-[14px]">
                        {visit.pages.length === 0 ? (
                          <p className="text-[14px] text-stone">
                            No page views recorded for this visit.
                          </p>
                        ) : (
                          <ol
                            aria-label="Page trail"
                            className="flex flex-col gap-[4px]"
                          >
                            {visit.pages.map((page, pageIndex) => {
                              const dotSize = getTrailDotSize(
                                page.activeSeconds
                              );
                              const hasNext =
                                pageIndex < visit.pages.length - 1;
                              return (
                                <li
                                  key={page.id}
                                  className="t4l-hover-tint -mx-[6px] flex items-stretch gap-[12px] rounded-control px-[6px] py-[6px]"
                                >
                                  <div className="flex w-[22px] shrink-0 flex-col items-center pt-[4px]">
                                    <span
                                      className="inline-block shrink-0 rounded-full bg-terracotta"
                                      style={{
                                        width: `${dotSize}px`,
                                        height: `${dotSize}px`,
                                      }}
                                      aria-hidden="true"
                                    />
                                    {hasNext ? (
                                      <span
                                        className="mt-[4px] w-[2px] flex-1 bg-sand"
                                        aria-hidden="true"
                                      />
                                    ) : null}
                                  </div>
                                  <div className="flex min-w-0 flex-1 flex-col gap-[2px] pb-[4px]">
                                    <div className="flex flex-wrap items-baseline justify-between gap-[8px]">
                                      <span className="break-all text-[15px] font-medium text-ink">
                                        {page.path}
                                      </span>
                                      <span className="shrink-0 text-[14px] text-stone">
                                        {formatDuration(page.activeSeconds)}
                                      </span>
                                    </div>
                                    <span className="text-[14px] text-stone">
                                      {page.title || "Unknown"}
                                    </span>
                                  </div>
                                </li>
                              );
                            })}
                          </ol>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <hr className="border-sand" />

      <div className="flex flex-wrap justify-end gap-[12px]">
        <Button variant="secondary" onClick={onClose}>
          Close drawer
        </Button>
      </div>
    </div>
  );
}

/**
 * Visitors client view backed by real Supabase records, with empty states for
 * real accounts without visitors yet and URL-persisted SideDrawer inspection.
 */
export default function VisitorsClient({
  sites = [],
  selectedSiteId = "all",
  visitors = [],
  queryError = null,
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [search, setSearch] = useState("");
  const [segment, setSegment] = useState("all");

  const previewState = resolveDevPreviewState(searchParams);
  const selectedVisitorId = searchParams.get("visitor") || "";

  function updateQueryParam(key, nextValue, method = "replace") {
    const params = new URLSearchParams(searchParams.toString());
    if (!nextValue || (key === "site" && nextValue === "all")) {
      params.delete(key);
    } else {
      params.set(key, nextValue);
    }
    const query = params.toString();
    const targetUrl = query ? `${pathname}?${query}` : pathname;
    if (method === "push") {
      router.push(targetUrl, { scroll: false });
    } else {
      router.replace(targetUrl, { scroll: false });
    }
  }

  function openVisitor(visitorId) {
    updateQueryParam("visitor", visitorId, "push");
  }

  function closeVisitor() {
    updateQueryParam("visitor", "", "replace");
  }

  const query = search.trim().toLowerCase();
  const filteredVisitors = visitors.filter((visitor) => {
    if (segment === "new" && visitor.isReturning) {
      return false;
    }
    if (segment === "returning" && !visitor.isReturning) {
      return false;
    }
    if (!query) {
      return true;
    }

    const haystack = [
      visitor.visitorKey,
      visitor.id,
      visitor.location,
      visitor.isp,
      visitor.device,
      visitor.deviceModel,
      visitor.browser,
      visitor.os,
      visitor.screenSize,
      visitor.language,
      visitor.timezone,
      visitor.referrer,
      visitor.siteName,
      visitor.siteDomain,
      ...visitor.visits.flatMap((visit) =>
        visit.pages.flatMap((page) => [page.path, page.title])
      ),
    ]
      .join(" ")
      .toLowerCase();

    return haystack.includes(query);
  });

  const selectedVisitor =
    visitors.find((v) => v.id === selectedVisitorId) || null;

  const selectedSite =
    selectedSiteId !== "all"
      ? sites.find((s) => s.id === selectedSiteId) || null
      : null;

  const effectiveState =
    previewState !== "ready"
      ? previewState
      : queryError
        ? "error"
        : visitors.length === 0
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
            Visitors
          </h1>
          <p className="max-w-[60ch] text-[14px] leading-[1.5] text-stone">
            Visitor journeys ordered newest first. Select any visitor to inspect
            their visits and page trail. Updates every 15s while visible.
          </p>
        </div>

        <SiteSelector
          sites={sites}
          value={selectedSiteId}
          onChange={(nextSite) => {
            const params = new URLSearchParams(searchParams.toString());
            if (!nextSite || nextSite === "all") {
              params.delete("site");
            } else {
              params.set("site", nextSite);
            }
            params.delete("visitor");
            const queryStr = params.toString();
            router.replace(queryStr ? `${pathname}?${queryStr}` : pathname, {
              scroll: false,
            });
          }}
          className="w-full sm:w-auto"
        />
      </div>

      {effectiveState !== "ready" ? (
        <DataStateNotice
          state={effectiveState}
          title={
            effectiveState === "loading"
              ? "Loading visitors"
              : effectiveState === "error"
                ? "Could not load visitors"
                : sites.length === 0
                  ? "No sites added yet"
                  : selectedSite
                    ? `No visitors yet on ${selectedSite.name}`
                    : "No visitors yet"
          }
          message={
            effectiveState === "error"
              ? queryError ||
                "A temporary issue prevented loading the visitor list."
              : effectiveState === "empty"
                ? sites.length === 0
                  ? "Add a Vercel site first on the Sites page."
                  : "Once visitors arrive on your sites, anonymous visitor trails will appear here."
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
          <Panel>
            <div className="flex flex-col gap-[16px] md:flex-row md:items-end md:justify-between">
              <Input
                label="Search visitors"
                placeholder="Search ID, location, device, or page path"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                spellCheck={false}
                autoCapitalize="none"
                autoCorrect="off"
                className="w-full md:max-w-[380px]"
              />

              <div className="flex flex-col gap-[8px]">
                <span className="text-[14px] font-medium leading-[1.3] text-ink">
                  Visitor type
                </span>
                <div
                  role="group"
                  aria-label="Filter by visitor type"
                  className="inline-flex flex-wrap items-center gap-[4px] rounded-control bg-cream p-[4px]"
                >
                  {SEGMENTS.map((item) => {
                    const active = segment === item.key;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setSegment(item.key)}
                        className={`t4l-hover-tint min-h-[44px] cursor-pointer rounded-control px-[14px] text-[14px] font-medium transition-[background-color,color] duration-[180ms] ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deep-terracotta ${
                          active
                            ? "bg-paper text-ink"
                            : "text-stone hover:text-ink"
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </Panel>

          {filteredVisitors.length === 0 ? (
            <Panel
              key={`empty-${selectedSiteId}-${segment}`}
              className="t4l-fade-180"
              title="No matching visitors"
              subtitle="Try adjusting your search term or switching the All / New / Returning filter."
            >
              <Button
                variant="secondary"
                onClick={() => {
                  setSearch("");
                  setSegment("all");
                }}
              >
                Clear filters
              </Button>
            </Panel>
          ) : (
            <Panel
              key={`list-${selectedSiteId}-${segment}`}
              className="t4l-fade-180"
              title={
                selectedSite
                  ? `Visitors on ${selectedSite.name}`
                  : "Visitors across all sites"
              }
              subtitle={`Showing ${filteredVisitors.length} of ${visitors.length} visitors`}
            >
              <ul className="flex flex-col gap-[12px] md:gap-0 md:divide-y md:divide-sand">
                {filteredVisitors.map((visitor) => {
                  const isSelected = selectedVisitor?.id === visitor.id;
                  const latestVisit = visitor.visits[0];
                  return (
                    <li
                      key={visitor.id}
                      className="rounded-control bg-cream/50 md:rounded-none md:bg-transparent"
                    >
                      <button
                        type="button"
                        aria-expanded={isSelected}
                        onClick={() => openVisitor(visitor.id)}
                        className={`t4l-hover-tint flex min-h-[44px] w-full cursor-pointer flex-col gap-[12px] rounded-control p-[14px] text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deep-terracotta md:flex-row md:items-center md:justify-between md:px-[10px] md:py-[14px] ${
                          isSelected ? "bg-cream/80" : ""
                        }`}
                      >
                        <div className="flex min-w-0 flex-1 flex-col gap-[6px]">
                          <div className="flex flex-wrap items-center gap-[8px]">
                            <span className="text-[16px] font-medium text-ink">
                              {visitor.visitorKey}
                            </span>
                            {visitor.isLive ? (
                              <span className="inline-flex items-center gap-[6px] rounded-control bg-cream px-[8px] py-[2px] text-[14px] font-medium text-sage">
                                <span
                                  className="h-[7px] w-[7px] rounded-full bg-sage"
                                  aria-hidden="true"
                                />
                                Live
                              </span>
                            ) : null}
                            <span className="rounded-control bg-cream px-[8px] py-[2px] text-[14px] text-stone">
                              {visitor.isReturning ? "Returning" : "New"}
                            </span>
                            <span className="text-[14px] text-stone">
                              {visitor.siteDomain}
                            </span>
                          </div>

                          {latestVisit && latestVisit.pages.length > 0 ? (
                            <div
                              aria-hidden="true"
                              className="flex flex-wrap items-center gap-[6px]"
                            >
                              {latestVisit.pages.map((page, idx) => (
                                <span
                                  key={page.id}
                                  className="inline-flex items-center gap-[6px]"
                                >
                                  <span
                                    className="inline-block rounded-full bg-terracotta"
                                    style={{
                                      width: `${Math.max(7, Math.round(getTrailDotSize(page.activeSeconds) * 0.65))}px`,
                                      height: `${Math.max(7, Math.round(getTrailDotSize(page.activeSeconds) * 0.65))}px`,
                                    }}
                                  />
                                  {idx < latestVisit.pages.length - 1 ? (
                                    <span className="h-[2px] w-[12px] bg-sand" />
                                  ) : null}
                                </span>
                              ))}
                              <span className="truncate text-[14px] text-stone">
                                {latestVisit.pages
                                  .map((p) => p.path)
                                  .join(" → ")}
                              </span>
                            </div>
                          ) : null}
                        </div>

                        <dl className="grid grid-cols-2 gap-x-[16px] gap-y-[8px] text-[14px] sm:grid-cols-3 md:flex md:shrink-0 md:items-center md:gap-[20px]">
                          <div className="flex flex-col">
                            <dt className="text-stone md:sr-only">Location</dt>
                            <dd className="font-medium text-ink">
                              {visitor.location}
                            </dd>
                          </div>
                          <div className="flex flex-col">
                            <dt className="text-stone md:sr-only">Device</dt>
                            <dd className="text-ink">
                              {visitor.deviceModel &&
                              visitor.deviceModel !== "Unknown"
                                ? `${visitor.device} · ${visitor.deviceModel}`
                                : visitor.device}
                            </dd>
                          </div>
                          <div className="flex flex-col">
                            <dt className="text-stone md:sr-only">Visits</dt>
                            <dd className="text-ink">
                              {visitor.visitCount}{" "}
                              {visitor.visitCount === 1 ? "visit" : "visits"}
                            </dd>
                          </div>
                          <div className="flex flex-col">
                            <dt className="text-stone md:sr-only">
                              Active time
                            </dt>
                            <dd className="font-medium text-ink">
                              {formatDuration(visitor.totalActiveSeconds)}
                            </dd>
                          </div>
                          <div className="flex flex-col">
                            <dt className="text-stone md:sr-only">Last seen</dt>
                            <dd className="text-stone">
                              {formatRelativeTime(visitor.lastSeen)}
                            </dd>
                          </div>
                        </dl>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </Panel>
          )}
        </>
      )}

      <SideDrawer
        open={Boolean(selectedVisitor)}
        onClose={closeVisitor}
        title={
          selectedVisitor
            ? `Visitor ${selectedVisitor.visitorKey}`
            : "Visitor"
        }
        description={
          selectedVisitor
            ? `${selectedVisitor.isReturning ? "Returning" : "New"} visitor on ${selectedVisitor.siteName}`
            : undefined
        }
      >
        {selectedVisitor ? (
          <VisitorDrawerBody
            key={selectedVisitor.id}
            visitor={selectedVisitor}
            onClose={closeVisitor}
          />
        ) : null}
      </SideDrawer>
    </div>
  );
}
