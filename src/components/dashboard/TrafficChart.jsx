"use client";

import { useState } from "react";
import Panel from "@/components/ui/Panel";

const RANGES = [
  { key: "today", label: "Today" },
  { key: "7d", label: "7 days" },
  { key: "30d", label: "30 days" },
];

const SVG_WIDTH = 640;
const SVG_HEIGHT = 210;
const PAD_LEFT = 36;
const PAD_RIGHT = 18;
const PAD_TOP = 18;
const PAD_BOTTOM = 34;

/**
 * Simple dependency-free SVG traffic chart with Today / 7 days / 30 days toggle
 * and keyboard-focusable / hoverable data points.
 */
export default function TrafficChart({ traffic }) {
  const [range, setRange] = useState("today");
  const [activeIndex, setActiveIndex] = useState(null);

  const series = traffic[range] || [];
  const totalVisits = series.reduce((sum, point) => sum + point.count, 0);
  const rawMax = Math.max(0, ...series.map((point) => point.count));
  const yMax = Math.max(2, Math.ceil(rawMax / 2) * 2);

  const plotWidth = SVG_WIDTH - PAD_LEFT - PAD_RIGHT;
  const plotHeight = SVG_HEIGHT - PAD_TOP - PAD_BOTTOM;

  const coords = series.map((point, index) => {
    const x =
      series.length <= 1
        ? PAD_LEFT + plotWidth / 2
        : PAD_LEFT + (index / (series.length - 1)) * plotWidth;
    const y = PAD_TOP + plotHeight - (point.count / yMax) * plotHeight;
    return { ...point, x, y, index };
  });

  const polylinePoints = coords.map((pt) => `${pt.x},${pt.y}`).join(" ");
  const activePoint =
    activeIndex !== null && coords[activeIndex] ? coords[activeIndex] : null;

  const yTicks = [0, yMax / 2, yMax];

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
                  selected
                    ? "bg-paper text-ink"
                    : "text-stone hover:text-ink"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      }
    >
      <div className="flex flex-col gap-[12px]">
        <div className="w-full overflow-hidden">
          <svg
            viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
            role="img"
            aria-label={`Sample traffic chart for ${
              RANGES.find((r) => r.key === range)?.label || range
            }, total ${totalVisits} visits`}
            className="h-auto w-full select-none"
          >
            {/* Horizontal gridlines */}
            {yTicks.map((tick) => {
              const y = PAD_TOP + plotHeight - (tick / yMax) * plotHeight;
              return (
                <g key={tick}>
                  <line
                    x1={PAD_LEFT}
                    y1={y}
                    x2={SVG_WIDTH - PAD_RIGHT}
                    y2={y}
                    stroke="#E6DDCC"
                    strokeWidth="1"
                  />
                  <text
                    x={PAD_LEFT - 10}
                    y={y + 4}
                    textAnchor="end"
                    fontSize="12"
                    fill="#6E665A"
                  >
                    {tick}
                  </text>
                </g>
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

            {/* X labels and interactive points */}
            {coords.map((pt) => {
              const isSelected = activeIndex === pt.index;
              const hitRadius = range === "30d" ? 9 : 16;
              return (
                <g key={pt.key}>
                  {pt.shortLabel ? (
                    <text
                      x={pt.x}
                      y={SVG_HEIGHT - 10}
                      textAnchor="middle"
                      fontSize="12"
                      fill="#6E665A"
                    >
                      {pt.shortLabel}
                    </text>
                  ) : null}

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
                    r={isSelected ? 6 : range === "30d" ? 3.5 : 5}
                    fill="#B4532F"
                    stroke="#FFFCF6"
                    strokeWidth="2"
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

        <p className="text-[14px] text-stone">
          {totalVisits === 0
            ? "No sample visits recorded in this window."
            : "Hover or tab across stops to inspect exact counts."}
        </p>
      </div>
    </Panel>
  );
}
