export const SESSION_TIMEOUT_MINUTES = 30;
export const LIVE_WINDOW_SECONDS = 60;
export const LIVE_WINDOW_MS = LIVE_WINDOW_SECONDS * 1000;

export function buildTrackingSnippet(siteId, origin = "") {
  const cleanOrigin = String(origin || "").replace(/\/+$/, "");
  const src = cleanOrigin ? `${cleanOrigin}/t4l.js` : "/t4l.js";
  return `<script defer src="${src}" data-site="${siteId}"></script>`;
}

export function buildAgentSetupPrompt({ siteId, domain, origin = "" }) {
  const cleanOrigin = String(origin || "").replace(/\/+$/, "");
  const scriptSrc = cleanOrigin ? `${cleanOrigin}/t4l.js` : "/t4l.js";
  const collectOrigin = cleanOrigin || "YOUR_TRACE4LIGHT_APP_URL";
  const snippet = `<script defer src="${scriptSrc}" data-site="${siteId}"></script>`;

  return [
    `Add Trace4Light analytics to this website (${domain}) cleanly without weakening existing security.`,
    ``,
    `1. Install the tracking script on every public page (once per page, no duplicates):`,
    `   - Detect whether this repo is a single-page app (index.html), Next.js App Router (app/layout.*), Next.js Pages Router (pages/_document.* or _app.*), Astro/framework layout, or multi-page static HTML (*.html across root and subdirectories).`,
    `   - For plain HTML / multi-page HTML sites, add inside <head> (or before </body>) of EVERY HTML page:`,
    `     ${snippet}`,
    `   - For Next.js App Router, use next/script with strategy="afterInteractive" in the root layout (or plain <script defer ...> in <head>):`,
    `     <Script src="${scriptSrc}" data-site="${siteId}" strategy="afterInteractive" />`,
    ``,
    `2. Check and safely update security policies only if present:`,
    `   - Search for Content-Security-Policy (in vercel.json, next.config.*, middleware/proxy, server config, or <meta http-equiv="Content-Security-Policy"> tags in HTML files).`,
    `   - If no CSP exists, do not add one or change existing security headers.`,
    `   - If a CSP exists, allow ONLY ${collectOrigin} in:`,
    `     * script-src (and script-src-elem if explicitly defined)`,
    `     * connect-src (and default-src only if script-src or connect-src is missing)`,
    `   - Never weaken CSP by adding 'unsafe-inline', 'unsafe-eval', or wildcards (*).`,
    `   - Keep existing X-Frame-Options, Referrer-Policy, HSTS, and Permissions-Policy intact. If Cross-Origin-Embedder-Policy: require-corp is enabled and blocks loading the external script, report it before relaxing it.`,
    ``,
    `3. Verify:`,
    `   - Confirm the deployed hostname matches "${domain}".`,
    `   - Check there are no console/CSP errors and that ${scriptSrc} loads with 200 and POST ${collectOrigin}/api/collect returns 202.`,
    `   - Commit and deploy the changes.`,
  ].join("\n");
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

const IST_OFFSET_MS = 330 * 60 * 1000;
const SHORT_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

function toIstShiftedDate(input) {
  if (input === null || input === undefined || input === "") {
    return null;
  }
  const ms = typeof input === "number" ? input : Date.parse(input);
  if (Number.isNaN(ms)) {
    return null;
  }
  return new Date(ms + IST_OFFSET_MS);
}

export function getIstDayKey(input) {
  const shifted = toIstShiftedDate(input);
  if (!shifted) {
    return "";
  }
  return shifted.toISOString().slice(0, 10);
}

export function formatIstDateTime(isoString) {
  const shifted = toIstShiftedDate(isoString);
  if (!shifted) {
    return "Unknown";
  }
  const month = SHORT_MONTHS[shifted.getUTCMonth()];
  const day = shifted.getUTCDate();
  const hours = String(shifted.getUTCHours()).padStart(2, "0");
  const minutes = String(shifted.getUTCMinutes()).padStart(2, "0");
  return `${month} ${day}, ${hours}:${minutes} IST`;
}

export function displayOrUnknown(value) {
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : "Unknown";
  }
  return value ? String(value) : "Unknown";
}

export function buildTrafficSeries(visits, range, nowMs = Date.now()) {
  const todayKey = getIstDayKey(nowMs);

  if (range === "today") {
    const buckets = [
      { key: "00", label: "00:00–02:00 IST", shortLabel: "00h", startHour: 0, endHour: 2, count: 0 },
      { key: "02", label: "02:00–04:00 IST", shortLabel: "02h", startHour: 2, endHour: 4, count: 0 },
      { key: "04", label: "04:00–06:00 IST", shortLabel: "04h", startHour: 4, endHour: 6, count: 0 },
      { key: "06", label: "06:00–08:00 IST", shortLabel: "06h", startHour: 6, endHour: 8, count: 0 },
      { key: "08", label: "08:00–10:00 IST", shortLabel: "08h", startHour: 8, endHour: 10, count: 0 },
      { key: "10", label: "10:00–12:00 IST", shortLabel: "10h", startHour: 10, endHour: 12, count: 0 },
      { key: "12", label: "12:00–14:00 IST", shortLabel: "12h", startHour: 12, endHour: 14, count: 0 },
      { key: "14", label: "14:00–16:00 IST", shortLabel: "14h", startHour: 14, endHour: 16, count: 0 },
      { key: "16", label: "16:00–18:00 IST", shortLabel: "16h", startHour: 16, endHour: 18, count: 0 },
      { key: "18", label: "18:00–20:00 IST", shortLabel: "18h", startHour: 18, endHour: 20, count: 0 },
      { key: "20", label: "20:00–22:00 IST", shortLabel: "20h", startHour: 20, endHour: 22, count: 0 },
      { key: "22", label: "22:00–24:00 IST", shortLabel: "22h", startHour: 22, endHour: 24, count: 0 },
    ];

    for (const visit of visits) {
      if (!visit.startedAt || getIstDayKey(visit.startedAt) !== todayKey) {
        continue;
      }
      const shiftedVisit = toIstShiftedDate(visit.startedAt);
      if (!shiftedVisit) {
        continue;
      }
      const hour = shiftedVisit.getUTCHours();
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
  const baseDate = toIstShiftedDate(nowMs) || new Date(nowMs + IST_OFFSET_MS);
  baseDate.setUTCHours(0, 0, 0, 0);

  for (let offset = totalDays - 1; offset >= 0; offset -= 1) {
    const day = new Date(baseDate.getTime() - offset * 86400 * 1000);
    const isoDay = day.toISOString().slice(0, 10);
    const month = SHORT_MONTHS[day.getUTCMonth()];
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
    const dayKey = getIstDayKey(visit.startedAt);
    if (dayKey && bucketByKey[dayKey]) {
      bucketByKey[dayKey].count += 1;
    }
  }

  return dayBuckets;
}
