"use client";

import { useId } from "react";
import { SAMPLE_SITES } from "@/data/sampleDashboardData";

/**
 * URL-synced site selector ("All sites" or a single site) using Stone border,
 * 8px radius, 44px touch target, and 16px text.
 */
export default function SiteSelector({ value, onChange, className = "" }) {
  const selectId = useId();

  return (
    <div className={`flex min-w-0 flex-col gap-[6px] ${className}`}>
      <label
        htmlFor={selectId}
        className="text-[14px] font-medium leading-[1.3] text-stone"
      >
        Site
      </label>
      <select
        id={selectId}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="t4l-input min-h-[44px] w-full rounded-control bg-paper px-[12px] py-[10px] font-sans text-[16px] leading-[1.4] text-ink sm:min-w-[240px]"
      >
        <option value="all">All sites</option>
        {SAMPLE_SITES.map((site) => (
          <option key={site.id} value={site.id}>
            {site.name} ({site.domain})
          </option>
        ))}
      </select>
    </div>
  );
}
