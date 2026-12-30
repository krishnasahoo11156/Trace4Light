"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Panel from "@/components/ui/Panel";

const RANGES = [
  { key: "today", label: "Today" },
  { key: "7d", label: "7 days" },
  { key: "30d", label: "30 days" },
];

const PAD_LEFT = 32;
const PAD_RIGHT = 24;
const PAD_TOP = 16;
const PAD_BOTTOM = 28;
const CROSSFADE_MS = 300;

function buildSnapshot(key, range, series) {
  const totalVisits = series.reduce((sum, point) => sum + point.count, 0);
  const rawMax = Math.max(0, ...series.map((point) => point.count));
  const yMax = Math.max(2, Math.ceil(rawMax / 2) * 2);
  return {
    key,
    range,
    series,
    totalVisits,
    yMax,
  };
}

function getXLabelIndices(range, count, plotWidth) {
  if (count <= 0) {
    return new Set();
  }
  if (range === "today" || range === "7d") {
    return new Set(Array.from({ length: count }, (_, idx) => idx));
  }
  if (plotWidth < 360) {
    return new Set([0, Math.floor((count - 1) / 2), count - 1]);
  }
  return new Set([0, 7, 14, 21, count - 1]);
}

function formatXLabel(point, range, plotWidth) {
  if (range === "today") {
    return point.shortLabel || point.label;
  }
  if (range === "7d") {
    if (plotWidth < 360) {
      return String(Number(point.key.slice(-2)));
    }
    return point.label;
  }
  return point.label;
}

function ChartLayer({
  snapshot,
  width,
  height,
  className,
  interactive,
  activeIndex,
  focusedIndex,
  onSelectIndex,
  onClearIndex,
  onFocusIndex,
  onBlurIndex,
}) {
  const plotWidth = Math.max(60, width - PAD_LEFT - PAD_RIGHT);
  const plotHeight = Math.max(40, height - PAD_TOP - PAD_BOTTOM);
  const baselineY = PAD_TOP + plotHeight;

  const { series, yMax, range } = snapshot;
  const coords = series.map((point, index) => {
    const x =
      series.length <= 1
        ? PAD_LEFT + plotWidth / 2
        : PAD_LEFT + (index / (series.length - 1)) * plotWidth;
    const y = PAD_TOP + plotHeight - (point.count / yMax) * plotHeight;
    return { ...point, x, y, index };
  });

  const polylinePoints = coords.map((pt) => `${pt.x},${pt.y}`).join(" ");
  const areaPoints =
    coords.length > 0
      ? `${coords[0].x},${baselineY} ${polylinePoints} ${coords[coords.length - 1].x},${baselineY}`
      : "";

  const yTicks = [yMax, yMax / 2, 0];
  const visibleXIndices = getXLabelIndices(range, coords.length, plotWidth);

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      aria-hidden={interactive ? undefined : "true"}
      role={interactive ? "img" : undefined}
      aria-label={
        interactive
          ? `Sample traffic chart for ${
              RANGES.find((r) => r.key === range)?.label || range
            }, total ${snapshot.totalVisits} visits`
          : undefined
      }
      className={`absolute inset-0 block select-none overflow-visible ${className}`}
    >
      {/* Faint 1px gridlines and centered Y labels */}
      {yTicks.map((tick) => {
        const y = PAD_TOP + plotHeight - (tick / yMax) * plotHeight;
        return (
          <g key={tick}>
            <line
              x1={PAD_LEFT}
              y1={y}
              x2={width - PAD_RIGHT}
              y2={y}
              stroke="#E6DDCC"
              strokeOpacity={0.75}
              strokeWidth={1}
            />
            <text
              x={PAD_LEFT - 10}
              y={y}
              dominantBaseline="central"
              textAnchor="end"
              fontSize={12}
              fill="#6E665A"
            >
              {tick}
            </text>
          </g>
        );
      })}

      {/* Soft flat terracotta fill under the line */}
      {coords.length > 1 ? (
        <polygon points={areaPoints} fill="#B4532F" fillOpacity={0.09} />
      ) : null}

      {/* 2px terracotta line */}
      {coords.length > 1 ? (
        <polyline
          fill="none"
          stroke="#B4532F"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          points={polylinePoints}
        />
      ) : null}

      {/* X labels centered under points & 6px dots (10px on hover/focus) */}
      {coords.map((pt) => {
        const isActive = interactive && activeIndex === pt.index;
        const isFocused = interactive && focusedIndex === pt.index;
        const showLabel = visibleXIndices.has(pt.index);
        return (
          <g key={pt.key}>
            {showLabel ? (
              <text
                x={pt.x}
                y={height - 8}
                textAnchor="middle"
                fontSize={12}
                fill="#6E665A"
              >
                {formatXLabel(pt, range, plotWidth)}
              </text>
            ) : null}

            {isFocused ? (
              <circle
                cx={pt.x}
                cy={pt.y}
                r={9}
                fill="none"
                stroke="#A84C2A"
                strokeWidth={2}
              />
            ) : null}

            <circle
              cx={pt.x}
              cy={pt.y}
              r={isActive ? 5 : 3}
              fill="#B4532F"
              stroke="#FFFCF6"
              strokeWidth={1.5}
              className="t4l-chart-dot"
            />

            {interactive ? (
              <circle
                cx={pt.x}
                cy={pt.y}
                r={14}
                fill="transparent"
                tabIndex={0}
                role="button"
                aria-label={`${pt.label}: ${pt.count} ${
                  pt.count === 1 ? "visit" : "visits"
                }`}
                className="cursor-pointer focus:outline-none"
                onMouseEnter={() => onSelectIndex(pt.index)}
                onMouseLeave={() => onClearIndex()}
                onClick={(event) => {
                  event.stopPropagation();
                  onSelectIndex(pt.index, true);
                }}
                onFocus={() => onFocusIndex(pt.index)}
                onBlur={() => onBlurIndex()}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    onSelectIndex(pt.index);
                  } else if (event.key === "Escape") {
                    onClearIndex();
                  }
                }}
              />
            ) : null}
          </g>
        );
      })}
    </svg>
  );
}

/**
 * Pixel-measured SVG traffic chart with sliding pill selector,
 * 300ms cross-fade across ranges & sites, flat terracotta area fill,
 * and hover/tap/keyboard tooltip.
 */
export default function TrafficChart({ traffic, siteKey = "all" }) {
  const containerRef = useRef(null);
  const [range, setRange] = useState("today");
  const [activeIndex, setActiveIndex] = useState(null);
  const [focusedIndex, setFocusedIndex] = useState(null);
  const [size, setSize] = useState({ width: 0, height: 0 });

  const targetSeries = traffic[range] || [];
  const dataFingerprint = targetSeries
    .map((pt) => `${pt.key}:${pt.count}`)
    .join("|");
  const rangeKey = `${siteKey}:${range}`;
  const targetKey = `${rangeKey}:${dataFingerprint}`;

  const [view, setView] = useState(() => ({
    current: buildSnapshot(targetKey, range, targetSeries),
    previous: null,
    rangeKey,
  }));

  if (view.current.key !== targetKey) {
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const rangeChanged = view.rangeKey !== rangeKey;
    setView({
      current: buildSnapshot(targetKey, range, targetSeries),
      previous: reduced ? null : view.current,
      rangeKey,
    });
    if (rangeChanged && activeIndex !== null) {
      setActiveIndex(null);
    }
    if (rangeChanged && focusedIndex !== null) {
      setFocusedIndex(null);
    }
  }

  // Clean up exiting layer after 300ms; rapid clicks cancel prior timers.
  useEffect(() => {
    if (!view.previous) {
      return undefined;
    }
    const timer = setTimeout(() => {
      setView((prev) => (prev.previous ? { ...prev, previous: null } : prev));
    }, CROSSFADE_MS);
    return () => clearTimeout(timer);
  }, [view.previous, view.current.key]);

  // Measure real CSS pixels synchronously before paint and track resizes.
  useLayoutEffect(() => {
    const el = containerRef.current;
    if (!el) {
      return undefined;
    }

    function updateSize() {
      const rect = el.getBoundingClientRect();
      const nextW = Math.round(rect.width);
      const nextH = Math.round(rect.height);
      if (nextW > 0 && nextH > 0) {
        setSize((prev) =>
          prev.width === nextW && prev.height === nextH
            ? prev
            : { width: nextW, height: nextH }
        );
      }
    }

    updateSize();

    if (typeof ResizeObserver !== "undefined") {
      const observer = new ResizeObserver(updateSize);
      observer.observe(el);
      return () => observer.disconnect();
    }

    window.addEventListener("resize", updateSize);
    return () => window.removeEventListener("resize", updateSize);
  }, []);

  const rangeIndex = Math.max(
    0,
    RANGES.findIndex((item) => item.key === range)
  );

  // Compute tooltip position in real pixels for active point.
  const currentSeries = view.current.series;
  const activePoint =
    activeIndex !== null && currentSeries[activeIndex]
      ? currentSeries[activeIndex]
      : null;

  let tooltipStyle = null;
  if (activePoint && size.width > 0 && size.height > 0) {
    const plotWidth = Math.max(60, size.width - PAD_LEFT - PAD_RIGHT);
    const plotHeight = Math.max(40, size.height - PAD_TOP - PAD_BOTTOM);
    const px =
      currentSeries.length <= 1
        ? PAD_LEFT + plotWidth / 2
        : PAD_LEFT + (activeIndex / (currentSeries.length - 1)) * plotWidth;
    const py =
      PAD_TOP + plotHeight - (activePoint.count / view.current.yMax) * plotHeight;
    const clampedLeft = Math.max(8, Math.min(size.width - 148, px - 68));
    const placeBelow = py < 56;
    tooltipStyle = {
      left: `${clampedLeft}px`,
      top: placeBelow ? `${py + 14}px` : `${Math.max(4, py - 52)}px`,
    };
  }

  return (
    <Panel
      title="Traffic"
      subtitle={
        <span className="relative inline-grid">
          {view.previous ? (
            <span
              key={`sub-out-${view.previous.key}`}
              className="t4l-chart-out col-start-1 row-start-1"
              aria-hidden="true"
            >
              Sample visits in timeframe: {view.previous.totalVisits}
            </span>
          ) : null}
          <span
            key={`sub-in-${view.current.key}`}
            className={`${view.previous ? "t4l-chart-in " : ""}col-start-1 row-start-1`}
          >
            Sample visits in timeframe: {view.current.totalVisits}
          </span>
        </span>
      }
      action={
        <div
          role="group"
          aria-label="Chart timeframe"
          className="relative grid w-full grid-cols-3 rounded-control bg-cream p-[4px] sm:w-[264px]"
        >
          <span
            aria-hidden="true"
            className="t4l-pill-slider pointer-events-none absolute top-[4px] bottom-[4px] left-[4px] w-[calc((100%-8px)/3)] rounded-control bg-paper"
            style={{ transform: `translateX(${rangeIndex * 100}%)` }}
          />
          {RANGES.map((item) => {
            const selected = range === item.key;
            return (
              <button
                key={item.key}
                type="button"
                aria-pressed={selected}
                onClick={() => setRange(item.key)}
                className={`relative z-10 min-h-[44px] cursor-pointer rounded-control px-[8px] text-center text-[14px] font-medium transition-colors duration-[180ms] ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deep-terracotta ${
                  selected ? "text-ink" : "text-stone hover:text-ink"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      }
    >
      <div className="flex flex-col gap-[8px]">
        <div
          ref={containerRef}
          onClick={() => setActiveIndex(null)}
          className="relative h-[200px] w-full sm:h-[260px]"
        >
          {size.width > 0 && size.height > 0 ? (
            <>
              {view.previous ? (
                <ChartLayer
                  key={`out-${view.previous.key}`}
                  snapshot={view.previous}
                  width={size.width}
                  height={size.height}
                  className="t4l-chart-out pointer-events-none"
                  interactive={false}
                  activeIndex={null}
                  focusedIndex={null}
                />
              ) : null}

              <ChartLayer
                key={`in-${view.current.key}`}
                snapshot={view.current}
                width={size.width}
                height={size.height}
                className={view.previous ? "t4l-chart-in" : ""}
                interactive={true}
                activeIndex={activeIndex}
                focusedIndex={focusedIndex}
                onSelectIndex={(idx, toggle) => {
                  setActiveIndex((prev) =>
                    toggle && prev === idx ? null : idx
                  );
                }}
                onClearIndex={() => setActiveIndex(null)}
                onFocusIndex={(idx) => {
                  setFocusedIndex(idx);
                  setActiveIndex(idx);
                }}
                onBlurIndex={() => {
                  setFocusedIndex(null);
                  setActiveIndex(null);
                }}
              />
            </>
          ) : null}

          {activePoint && tooltipStyle ? (
            <div
              role="status"
              aria-live="polite"
              style={tooltipStyle}
              className="pointer-events-none absolute z-20 min-w-[132px] rounded-control bg-paper px-[10px] py-[6px] shadow-[var(--shadow-floating)]"
            >
              <p className="text-[12px] leading-[1.3] text-stone">
                {activePoint.label}
              </p>
              <p className="text-[14px] font-medium leading-[1.3] text-ink">
                {activePoint.count}{" "}
                {activePoint.count === 1 ? "visit" : "visits"}
              </p>
            </div>
          ) : null}
        </div>

        <p className="text-[14px] text-stone">
          {view.current.totalVisits === 0
            ? "No sample visits recorded in this window."
            : "Hover, tap, or tab across stops to inspect exact counts."}
        </p>
      </div>
    </Panel>
  );
}
