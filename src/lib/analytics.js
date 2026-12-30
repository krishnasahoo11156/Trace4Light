export const SESSION_TIMEOUT_MINUTES = 30;
export const LIVE_WINDOW_SECONDS = 60;
export const LIVE_WINDOW_MS = LIVE_WINDOW_SECONDS * 1000;

export function buildTrackingSnippet(siteId, origin = "") {
  const cleanOrigin = String(origin || "").replace(/\/+$/, "");
  const src = cleanOrigin ? `${cleanOrigin}/t4l.js` : "/t4l.js";
  return `<script defer src="${src}" data-site="${siteId}"></script>`;
}

export function isTimestampLive(isoString, nowMs = Date.now()) {
  if (!isoString) {
    return false;
  }
  const diff = nowMs - Date.parse(isoString);
  return diff >= 0 && diff <= LIVE_WINDOW_MS;
}

export function formatDuration(totalSeconds) {
  const rounded = Math.max(0, Math.round(totalSeconds || 0));
  const minutes = Math.floor(rounded / 60);
  const seconds = rounded % 60;
  if (minutes === 0) {
    return `${seconds}s`;
  }
  return `${minutes}m ${seconds}s`;
}

export function formatRelativeTime(isoString, nowMs = Date.now()) {
  if (!isoString) {
    return "Unknown";
  }
  const diffSeconds = Math.max(
    0,
    Math.floor((nowMs - Date.parse(isoString)) / 1000)
  );
  if (diffSeconds < 60) {
    return `${diffSeconds}s ago`;
  }
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) {
    return `${diffMinutes}m ago`;
  }
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) {
    return `${diffHours}h ago`;
  }
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays}d ago`;
}

export function formatUtcDateTime(isoString) {
  if (!isoString) {
    return "Unknown";
  }
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return "Unknown";
  }
  const month = date.toLocaleString("en-US", {
    month: "short",
    timeZone: "UTC",
  });
  const day = date.getUTCDate();
  const hours = String(date.getUTCHours()).padStart(2, "0");
  const minutes = String(date.getUTCMinutes()).padStart(2, "0");
  return `${month} ${day}, ${hours}:${minutes} UTC`;
}

export function displayOrUnknown(value) {
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : "Unknown";
  }
  return value ? String(value) : "Unknown";
}

export function buildTrafficSeries(visits, range, nowMs = Date.now()) {
  const nowDate = new Date(nowMs);
  const todayIso = nowDate.toISOString().slice(0, 10);

  if (range === "today") {
    const buckets = [
      { key: "00", label: "00:00–02:00 UTC", shortLabel: "00h", startHour: 0, endHour: 2, count: 0 },
      { key: "02", label: "02:00–04:00 UTC", shortLabel: "02h", startHour: 2, endHour: 4, count: 0 },
      { key: "04", label: "04:00–06:00 UTC", shortLabel: "04h", startHour: 4, endHour: 6, count: 0 },
      { key: "06", label: "06:00–08:00 UTC", shortLabel: "06h", startHour: 6, endHour: 8, count: 0 },
      { key: "08", label: "08:00–10:00 UTC", shortLabel: "08h", startHour: 8, endHour: 10, count: 0 },
      { key: "10", label: "10:00–12:00 UTC", shortLabel: "10h", startHour: 10, endHour: 12, count: 0 },
      { key: "12", label: "12:00–14:00 UTC", shortLabel: "12h", startHour: 12, endHour: 14, count: 0 },
      { key: "14", label: "14:00–16:00 UTC", shortLabel: "14h", startHour: 14, endHour: 16, count: 0 },
      { key: "16", label: "16:00–18:00 UTC", shortLabel: "16h", startHour: 16, endHour: 18, count: 0 },
      { key: "18", label: "18:00–20:00 UTC", shortLabel: "18h", startHour: 18, endHour: 20, count: 0 },
      { key: "20", label: "20:00–22:00 UTC", shortLabel: "20h", startHour: 20, endHour: 22, count: 0 },
      { key: "22", label: "22:00–24:00 UTC", shortLabel: "22h", startHour: 22, endHour: 24, count: 0 },
    ];

    for (const visit of visits) {
      if (!visit.startedAt || visit.startedAt.slice(0, 10) !== todayIso) {
        continue;
      }
      const hour = new Date(visit.startedAt).getUTCHours();
      const bucket = buckets.find(
        (item) => hour >= item.startHour && hour < item.endHour
      );
      if (bucket) {
        bucket.count += 1;
      }
    }

    return buckets.map(({ key, label, shortLabel, count }) => ({
      key,
      label,
      shortLabel,
      count,
    }));
  }

  const totalDays = range === "30d" ? 30 : 7;
  const dayBuckets = [];
  const baseDate = new Date(nowMs);
  baseDate.setUTCHours(0, 0, 0, 0);

  for (let offset = totalDays - 1; offset >= 0; offset -= 1) {
    const day = new Date(baseDate.getTime() - offset * 86400 * 1000);
    const isoDay = day.toISOString().slice(0, 10);
    const month = day.toLocaleString("en-US", {
      month: "short",
      timeZone: "UTC",
    });
    const dateNum = day.getUTCDate();
    dayBuckets.push({
      key: isoDay,
      label: `${month} ${dateNum}`,
      shortLabel:
        totalDays === 7 || offset === 0 || offset === totalDays - 1 || offset % 7 === 0
          ? `${month} ${dateNum}`
          : "",
      count: 0,
    });
  }

  const bucketByKey = Object.fromEntries(dayBuckets.map((b) => [b.key, b]));
  for (const visit of visits) {
    if (!visit.startedAt) {
      continue;
    }
    const dayKey = visit.startedAt.slice(0, 10);
    if (bucketByKey[dayKey]) {
      bucketByKey[dayKey].count += 1;
    }
  }

  return dayBuckets;
}
