"use client";

import { useState } from "react";
import Panel from "@/components/ui/Panel";

const RANGES = [
  { key: "today", label: "Today" },
  { key: "7d", label: "7 days" },
  { key: "30d", label: "30 days" },
];

const SVG_WIDTH = 320;
const SVG_HEIGHT = 148;
const PAD_X = 16;
const PAD_Y = 16;

/**
 * Simple dependency-free SVG traffic chart designed to stay readable
 * with zero clipped labels or points down to 320px viewports.
 */
export default function TrafficChart({ traffic }) {
  const [range, setRange] = useState("today");
  const [activeIndex, setActiveIndex] = useState(null);

  const series = traffic[range] || [];
  const totalVisits = series.reduce((sum, point) => sum + point.count, 0);
  const rawMax = Math.max(0, ...series.map((point) => point.count));
  const yMax = Math.max(2, Math.ceil(rawMax / 2) * 2);

  const plotWidth = SVG_WIDTH - PAD_X * 2;
  const plotHeight = SVG_HEIGHT - PAD_Y * 2;

  const coords = series.map((point, index) => {
    const x =
      series.length <= 1
        ? PAD_X + plotWidth / 2
        : PAD_X + (index / (series.length - 1)) * plotWidth;
    const y = PAD_Y + plotHeight - (point.count / yMax) * plotHeight;
    return { ...point, x, y, index };
  });

  const polylinePoints = coords.map((pt) => `${pt.x},${pt.y}`).join(" ");
  const activePoint =
    activeIndex !== null && coords[activeIndex] ? coords[activeIndex] : null;

  const yTicks = [yMax, yMax / 2, 0];

  const xAxisLabels =
    range === "30d" && series.length >= 3
      ? [
          { key: "start", full: series[0].label, compact: series[0].label },
          {
            key: "mid",
            full: series[Math.floor(series.length / 2)].label,
            compact: series[Math.floor(series.length / 2)].label,
          },
          {
            key: "end",
            full: series[series.length - 1].label,
            compact: series[series.length - 1].label,
          },
        ]
      : series.map((point) => ({
          key: point.key,
          full: point.shortLabel || point.label,
          compact:
            range === "7d"
              ? String(Number(point.key.slice(-2)))
              : point.shortLabel || point.label,
        }));

  return (
    <Panel
      title="Traffic"
      subtitle={
        activePoint
          ? `${activePoint.label}: ${activePoint.count} ${
              activePoint.count === 1 ? "visit" : "visits"
            }`
          : `Sample visits in timeframe: ${totalVisits}`
      }
      action={
        <div
          role="group"
          aria-label="Chart timeframe"
          className="inline-flex flex-wrap items-center gap-[4px] rounded-control bg-cream p-[4px]"
        >
          {RANGES.map((item) => {
            const selected = range === item.key;
            return (
              <button
                key={item.key}
                type="button"
                aria-pressed={selected}
                onClick={() => {
                  setRange(item.key);
                  setActiveIndex(null);
                }}
                className={`t4l-hover-tint min-h-[44px] cursor-pointer rounded-control px-[12px] text-[14px] font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deep-terracotta ${
                  selected ? "bg-paper text-ink" : "text-stone hover:text-ink"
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
        <div className="flex items-stretch gap-[8px]">
          {/* Real CSS-sized Y-axis ticks so labels never shrink on 320px phones */}
          <div
            aria-hidden="true"
            className="flex w-[24px] shrink-0 flex-col justify-between py-[8px] text-right text-[12px] leading-none text-stone"
          >
            {yTicks.map((tick) => (
              <span key={tick}>{tick}</span>
            ))}
          </div>

          <div className="min-w-0 flex-1">
            <svg
              viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
              role="img"
              aria-label={`Sample traffic chart for ${
                RANGES.find((r) => r.key === range)?.label || range
              }, total ${totalVisits} visits`}
              className="block h-auto w-full select-none"
            >
              {/* Horizontal gridlines */}
              {yTicks.map((tick) => {
                const y = PAD_Y + plotHeight - (tick / yMax) * plotHeight;
                return (
                  <line
                    key={tick}
                    x1={PAD_X}
                    y1={y}
                    x2={SVG_WIDTH - PAD_X}
                    y2={y}
                    stroke="#E6DDCC"
                    strokeWidth="1"
                  />
                );
              })}

              {/* Connecting trail line */}
              {coords.length > 1 ? (
                <polyline
                  fill="none"
                  stroke="#B4532F"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={polylinePoints}
                />
              ) : null}

              {/* Interactive points */}
              {coords.map((pt) => {
                const isSelected = activeIndex === pt.index;
                const hitRadius = range === "30d" ? 8 : 14;
                return (
                  <g key={pt.key}>
                    {isSelected ? (
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={10}
                        fill="none"
                        stroke="#A84C2A"
                        strokeWidth="2"
                      />
                    ) : null}

                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isSelected ? 5.5 : range === "30d" ? 3 : 4.5}
                      fill="#B4532F"
                      stroke="#FFFCF6"
                      strokeWidth="1.75"
                    />

                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={hitRadius}
                      fill="transparent"
                      tabIndex={0}
                      role="button"
                      aria-label={`${pt.label}: ${pt.count} ${
                        pt.count === 1 ? "visit" : "visits"
                      }`}
                      className="cursor-pointer focus:outline-none"
                      onMouseEnter={() => setActiveIndex(pt.index)}
                      onMouseLeave={() => setActiveIndex(null)}
                      onFocus={() => setActiveIndex(pt.index)}
                      onBlur={() => setActiveIndex(null)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          setActiveIndex(pt.index);
                        }
                      }}
                    />
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Real CSS-sized X-axis labels */}
        <div
          aria-hidden="true"
          className="flex items-center justify-between gap-[4px] pl-[32px] text-[12px] leading-none text-stone"
        >
          {xAxisLabels.map((item) => (
            <span key={item.key} className="truncate">
              <span className="sm:hidden">{item.compact}</span>
              <span className="hidden sm:inline">{item.full}</span>
            </span>
          ))}
        </div>

        <p className="pt-[4px] text-[14px] text-stone">
          {totalVisits === 0
            ? "No sample visits recorded in this window."
            : "Hover or tab across stops to inspect exact counts."}
        </p>
      </div>
    </Panel>
  );
}
