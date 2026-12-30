export const SAMPLE_NOW_ISO = "2026-12-30T12:00:00Z";
export const SAMPLE_NOW_MS = Date.parse(SAMPLE_NOW_ISO);
export const SESSION_TIMEOUT_MINUTES = 30;
export const SESSION_TIMEOUT_MS = SESSION_TIMEOUT_MINUTES * 60 * 1000;
export const LIVE_WINDOW_SECONDS = 60;
export const LIVE_WINDOW_MS = LIVE_WINDOW_SECONDS * 1000;

export const SAMPLE_SNIPPET_ORIGIN = "https://trace4light.example.com";

export const SAMPLE_SITES = [
  {
    id: "site_docs",
    name: "Trace4Light Docs",
    domain: "trace4light-docs.vercel.app",
    status: "connected",
    createdAt: "2026-12-01T09:00:00Z",
  },
  {
    id: "site_notes",
    name: "Studio Notes",
    domain: "studio-notes.vercel.app",
    status: "connected",
    createdAt: "2026-12-08T14:20:00Z",
  },
  {
    id: "site_launch",
    name: "Launch Preview",
    domain: "launch-preview.vercel.app",
    status: "waiting",
    createdAt: "2026-12-29T18:10:00Z",
  },
];

export const SAMPLE_VISITORS = [
  {
    id: "vis_8a4f1c",
    siteId: "site_docs",
    location: "Bengaluru, IN",
    device: "Desktop",
    browser: "Chrome 131",
    os: "macOS",
    referrer: "vercel.com",
    visits: [
      {
        id: "visit_01",
        siteId: "site_docs",
        startedAt: "2026-12-30T11:54:10Z",
        lastActivityAt: "2026-12-30T11:59:42Z",
        pages: [
          { path: "/", title: "Overview", activeSeconds: 28 },
          { path: "/docs/install", title: "Install script", activeSeconds: 94 },
          { path: "/docs/privacy", title: "Privacy model", activeSeconds: 52 },
        ],
      },
      {
        id: "visit_01b",
        siteId: "site_docs",
        startedAt: "2026-12-28T16:12:00Z",
        lastActivityAt: "2026-12-28T16:14:20Z",
        pages: [
          { path: "/", title: "Overview", activeSeconds: 32 },
          { path: "/pricing", title: "Plans", activeSeconds: 48 },
        ],
      },
    ],
  },
  {
    id: "vis_7b2d55",
    siteId: "site_notes",
    location: "Berlin, DE",
    device: "Desktop",
    browser: "Firefox 133",
    os: "Linux",
    referrer: "github.com",
    visits: [
      {
        id: "visit_03",
        siteId: "site_notes",
        startedAt: "2026-12-30T11:55:20Z",
        lastActivityAt: "2026-12-30T11:59:51Z",
        pages: [
          { path: "/essays/quiet-metrics", title: "Quiet metrics", activeSeconds: 148 },
          { path: "/about", title: "About", activeSeconds: 31 },
        ],
      },
    ],
  },
  {
    id: "vis_3c9e02",
    siteId: "site_docs",
    location: "Toronto, CA",
    device: "Mobile",
    browser: "Safari",
    os: "iOS 18",
    referrer: null,
    visits: [
      {
        id: "visit_02",
        siteId: "site_docs",
        startedAt: "2026-12-30T11:57:05Z",
        lastActivityAt: "2026-12-30T11:59:18Z",
        pages: [
          { path: "/", title: "Overview", activeSeconds: 19 },
          { path: "/pricing", title: "Plans", activeSeconds: 44 },
        ],
      },
    ],
  },
  {
    id: "vis_1f6a89",
    siteId: "site_docs",
    location: "London, UK",
    device: "Desktop",
    browser: "Safari 18",
    os: "macOS",
    referrer: "news.ycombinator.com",
    visits: [
      {
        id: "visit_04",
        siteId: "site_docs",
        startedAt: "2026-12-30T10:40:00Z",
        lastActivityAt: "2026-12-30T10:43:20Z",
        pages: [
          { path: "/docs/install", title: "Install script", activeSeconds: 110 },
          { path: "/docs/api", title: "Collect endpoint", activeSeconds: 45 },
        ],
      },
      {
        id: "visit_11",
        siteId: "site_docs",
        startedAt: "2026-12-27T14:20:00Z",
        lastActivityAt: "2026-12-27T14:23:10Z",
        pages: [
          { path: "/", title: "Overview", activeSeconds: 36 },
          { path: "/docs/install", title: "Install script", activeSeconds: 88 },
        ],
      },
    ],
  },
  {
    id: "vis_6c1f90",
    siteId: "site_notes",
    location: "Seattle, US",
    device: "Tablet",
    browser: "Safari",
    os: "iPadOS",
    referrer: "bsky.app",
    visits: [
      {
        id: "visit_08",
        siteId: "site_notes",
        startedAt: "2026-12-30T10:05:00Z",
        lastActivityAt: "2026-12-30T10:09:30Z",
        pages: [
          { path: "/", title: "Home", activeSeconds: 22 },
          { path: "/essays/zero-cookies", title: "Zero cookies", activeSeconds: 198 },
        ],
      },
      {
        id: "visit_13",
        siteId: "site_notes",
        startedAt: "2026-12-28T09:10:00Z",
        lastActivityAt: "2026-12-28T09:13:40Z",
        pages: [
          { path: "/essays/quiet-metrics", title: "Quiet metrics", activeSeconds: 134 },
        ],
      },
      {
        id: "visit_14",
        siteId: "site_notes",
        startedAt: "2026-12-12T19:04:00Z",
        lastActivityAt: "2026-12-12T19:06:15Z",
        pages: [
          { path: "/", title: "Home", activeSeconds: 29 },
          { path: "/about", title: "About", activeSeconds: 46 },
        ],
      },
    ],
  },
  {
    id: "vis_9d4b12",
    siteId: "site_docs",
    location: null,
    device: "Mobile",
    browser: "Chrome Mobile",
    os: "Android",
    referrer: "vercel.com",
    visits: [
      {
        id: "visit_05",
        siteId: "site_docs",
        startedAt: "2026-12-30T09:15:00Z",
        lastActivityAt: "2026-12-30T09:17:10Z",
        pages: [
          { path: "/", title: "Overview", activeSeconds: 25 },
          { path: "/changelog", title: "Changelog", activeSeconds: 65 },
        ],
      },
    ],
  },
  {
    id: "vis_4d7a08",
    siteId: "site_notes",
    location: "Melbourne, AU",
    device: "Desktop",
    browser: "Arc",
    os: "macOS",
    referrer: null,
    visits: [
      {
        id: "visit_09",
        siteId: "site_notes",
        startedAt: "2026-12-30T08:30:00Z",
        lastActivityAt: "2026-12-30T08:31:40Z",
        pages: [
          { path: "/essays/quiet-metrics", title: "Quiet metrics", activeSeconds: 80 },
        ],
      },
      {
        id: "visit_15",
        siteId: "site_notes",
        startedAt: "2026-12-25T22:15:00Z",
        lastActivityAt: "2026-12-25T22:17:10Z",
        pages: [
          { path: "/", title: "Home", activeSeconds: 41 },
          { path: "/colophon", title: "Colophon", activeSeconds: 59 },
        ],
      },
    ],
  },
  {
    id: "vis_5e0c74",
    siteId: "site_docs",
    location: "Amsterdam, NL",
    device: "Desktop",
    browser: "Edge",
    os: "Windows",
    referrer: "github.com",
    visits: [
      {
        id: "visit_06",
        siteId: "site_docs",
        startedAt: "2026-12-30T07:22:00Z",
        lastActivityAt: "2026-12-30T07:25:45Z",
        pages: [
          { path: "/docs/security", title: "Row-level security", activeSeconds: 135 },
        ],
      },
      {
        id: "visit_12",
        siteId: "site_docs",
        startedAt: "2026-12-24T13:05:00Z",
        lastActivityAt: "2026-12-24T13:08:00Z",
        pages: [
          { path: "/", title: "Overview", activeSeconds: 30 },
          { path: "/docs/privacy", title: "Privacy model", activeSeconds: 95 },
        ],
      },
    ],
  },
  {
    id: "vis_0b5e44",
    siteId: "site_notes",
    location: "Austin, US",
    device: "Mobile",
    browser: "Safari",
    os: "iOS 18",
    referrer: "read.cv",
    visits: [
      {
        id: "visit_10",
        siteId: "site_notes",
        startedAt: "2026-12-30T05:45:00Z",
        lastActivityAt: "2026-12-30T05:47:15Z",
        pages: [
          { path: "/", title: "Home", activeSeconds: 35 },
          { path: "/colophon", title: "Colophon", activeSeconds: 55 },
        ],
      },
    ],
  },
  {
    id: "vis_2a8e31",
    siteId: "site_docs",
    location: "Tokyo, JP",
    device: null,
    browser: null,
    os: null,
    referrer: "google.com",
    visits: [
      {
        id: "visit_07",
        siteId: "site_docs",
        startedAt: "2026-12-30T03:10:00Z",
        lastActivityAt: "2026-12-30T03:12:00Z",
        pages: [
          { path: "/", title: "Overview", activeSeconds: 40 },
          { path: "/docs/install", title: "Install script", activeSeconds: 50 },
        ],
      },
    ],
  },
  {
    id: "vis_9a1c33",
    siteId: "site_docs",
    location: "Warsaw, PL",
    device: "Desktop",
    browser: "Chrome 131",
    os: "Windows",
    referrer: "vercel.com",
    visits: [
      {
        id: "visit_16",
        siteId: "site_docs",
        startedAt: "2026-12-29T17:40:00Z",
        lastActivityAt: "2026-12-29T17:43:30Z",
        pages: [
          { path: "/docs/install", title: "Install script", activeSeconds: 120 },
          { path: "/docs/api", title: "Collect endpoint", activeSeconds: 60 },
        ],
      },
      {
        id: "visit_17",
        siteId: "site_docs",
        startedAt: "2026-12-19T11:15:00Z",
        lastActivityAt: "2026-12-19T11:17:00Z",
        pages: [
          { path: "/", title: "Overview", activeSeconds: 55 },
        ],
      },
    ],
  },
  {
    id: "vis_3f8e11",
    siteId: "site_notes",
    location: "Dublin, IE",
    device: "Desktop",
    browser: "Firefox 133",
    os: "macOS",
    referrer: "lobste.rs",
    visits: [
      {
        id: "visit_18",
        siteId: "site_notes",
        startedAt: "2026-12-26T15:05:00Z",
        lastActivityAt: "2026-12-26T15:09:10Z",
        pages: [
          { path: "/essays/zero-cookies", title: "Zero cookies", activeSeconds: 185 },
          { path: "/about", title: "About", activeSeconds: 40 },
        ],
      },
      {
        id: "visit_19",
        siteId: "site_notes",
        startedAt: "2026-12-06T12:25:00Z",
        lastActivityAt: "2026-12-06T12:27:30Z",
        pages: [
          { path: "/", title: "Home", activeSeconds: 70 },
        ],
      },
    ],
  },
];

const SITE_BY_ID = Object.fromEntries(
  SAMPLE_SITES.map((site) => [site.id, site])
);

const TODAY_DATE = SAMPLE_NOW_ISO.slice(0, 10);

export function getVisitActiveSeconds(visit) {
  return visit.pages.reduce((sum, page) => sum + page.activeSeconds, 0);
}

export function isTimestampLive(isoString) {
  const diff = SAMPLE_NOW_MS - Date.parse(isoString);
  return diff >= 0 && diff <= LIVE_WINDOW_MS;
}

export function formatDuration(totalSeconds) {
  const rounded = Math.max(0, Math.round(totalSeconds));
  const minutes = Math.floor(rounded / 60);
  const seconds = rounded % 60;
  if (minutes === 0) {
    return `${seconds}s`;
  }
  return `${minutes}m ${seconds}s`;
}

export function formatRelativeToSampleNow(isoString) {
  const diffSeconds = Math.max(
    0,
    Math.floor((SAMPLE_NOW_MS - Date.parse(isoString)) / 1000)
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

export function getSiteById(siteId) {
  if (!siteId || siteId === "all") {
    return null;
  }
  return SITE_BY_ID[siteId] || null;
}

export function normalizeSelectedSiteId(rawSiteId) {
  if (!rawSiteId || rawSiteId === "all") {
    return "all";
  }
  return SITE_BY_ID[rawSiteId] ? rawSiteId : "all";
}

function getVisitPageViews(visitor, visit, site) {
  const pages = visit.pages || [];
  let cursorMs = Date.parse(visit.lastActivityAt);
  const views = [];

  for (let i = pages.length - 1; i >= 0; i -= 1) {
    const page = pages[i];
    const viewedAt = new Date(cursorMs).toISOString();
    views.unshift({
      id: `${visit.id}_p${i}`,
      visitorId: visitor.id,
      visitId: visit.id,
      siteId: visitor.siteId,
      siteName: site ? site.name : "Unknown",
      siteDomain: site ? site.domain : "Unknown",
      path: page.path,
      title: page.title,
      activeSeconds: page.activeSeconds,
      viewedAt,
      isLive: isTimestampLive(viewedAt),
    });
    cursorMs -= page.activeSeconds * 1000;
  }

  return views;
}

function getAllNormalizedVisits(siteId = "all") {
  const normalizedSiteId = normalizeSelectedSiteId(siteId);
  const rows = [];

  for (const visitor of SAMPLE_VISITORS) {
    if (normalizedSiteId !== "all" && visitor.siteId !== normalizedSiteId) {
      continue;
    }
    const site = SITE_BY_ID[visitor.siteId];
    for (const visit of visitor.visits) {
      rows.push({
        ...visit,
        visitorId: visitor.id,
        siteName: site ? site.name : "Unknown",
        siteDomain: site ? site.domain : "Unknown",
        activeSeconds: getVisitActiveSeconds(visit),
        isLive: isTimestampLive(visit.lastActivityAt),
      });
    }
  }

  return rows.sort(
    (a, b) => Date.parse(b.lastActivityAt) - Date.parse(a.lastActivityAt)
  );
}

function getRecentPageViews(siteId = "all", limit = 8) {
  const normalizedSiteId = normalizeSelectedSiteId(siteId);
  const pageViews = [];

  for (const visitor of SAMPLE_VISITORS) {
    if (normalizedSiteId !== "all" && visitor.siteId !== normalizedSiteId) {
      continue;
    }
    const site = SITE_BY_ID[visitor.siteId];
    for (const visit of visitor.visits) {
      pageViews.push(...getVisitPageViews(visitor, visit, site));
    }
  }

  return pageViews
    .sort((a, b) => Date.parse(b.viewedAt) - Date.parse(a.viewedAt))
    .slice(0, limit);
}

function buildTrafficSeries(visits, range) {
  if (range === "today") {
    // 2-hour buckets from 00:00 through 12:00 UTC on SAMPLE_NOW_ISO
    const buckets = [
      { key: "00", label: "00:00", shortLabel: "00h", startHour: 0, endHour: 2, count: 0 },
      { key: "02", label: "02:00", shortLabel: "02h", startHour: 2, endHour: 4, count: 0 },
      { key: "04", label: "04:00", shortLabel: "04h", startHour: 4, endHour: 6, count: 0 },
      { key: "06", label: "06:00", shortLabel: "06h", startHour: 6, endHour: 8, count: 0 },
      { key: "08", label: "08:00", shortLabel: "08h", startHour: 8, endHour: 10, count: 0 },
      { key: "10", label: "10:00", shortLabel: "10h", startHour: 10, endHour: 12, count: 0 },
    ];

    for (const visit of visits) {
      if (visit.startedAt.slice(0, 10) !== TODAY_DATE) {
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
      label: `${label}–${String(Number(key) + 2).padStart(2, "0")}:00 UTC`,
      shortLabel,
      count,
    }));
  }

  const totalDays = range === "30d" ? 30 : 7;
  const dayBuckets = [];
  const baseDate = new Date(SAMPLE_NOW_ISO);
  baseDate.setUTCHours(0, 0, 0, 0);

  for (let offset = totalDays - 1; offset >= 0; offset -= 1) {
    const day = new Date(baseDate.getTime() - offset * 86400 * 1000);
    const isoDay = day.toISOString().slice(0, 10);
    const month = day.toLocaleString("en-US", { month: "short", timeZone: "UTC" });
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
    const dayKey = visit.startedAt.slice(0, 10);
    if (bucketByKey[dayKey]) {
      bucketByKey[dayKey].count += 1;
    }
  }

  return dayBuckets;
}

export function getOverviewData(siteId = "all") {
  const selectedSiteId = normalizeSelectedSiteId(siteId);
  const allVisits = getAllNormalizedVisits(selectedSiteId);
  const todayVisits = allVisits.filter(
    (visit) => visit.startedAt.slice(0, 10) === TODAY_DATE
  );

  const liveVisitorIds = new Set(
    allVisits.filter((visit) => visit.isLive).map((visit) => visit.visitorId)
  );

  const totalTodayActiveSeconds = todayVisits.reduce(
    (sum, visit) => sum + visit.activeSeconds,
    0
  );

  const avgActiveSeconds =
    todayVisits.length > 0
      ? Math.round(totalTodayActiveSeconds / todayVisits.length)
      : 0;

  return {
    selectedSiteId,
    selectedSite: getSiteById(selectedSiteId),
    liveVisitors: liveVisitorIds.size,
    visitsToday: todayVisits.length,
    avgActiveSeconds,
    traffic: {
      today: buildTrafficSeries(allVisits, "today"),
      "7d": buildTrafficSeries(allVisits, "7d"),
      "30d": buildTrafficSeries(allVisits, "30d"),
    },
    recentActivity: getRecentPageViews(selectedSiteId, 8),
  };
}

function normalizeVisitorRecord(visitor) {
  const site = SITE_BY_ID[visitor.siteId];
  const sortedVisits = [...visitor.visits]
    .sort((a, b) => Date.parse(b.lastActivityAt) - Date.parse(a.lastActivityAt))
    .map((visit) => ({
      ...visit,
      siteName: site ? site.name : "Unknown",
      siteDomain: site ? site.domain : "Unknown",
      activeSeconds: getVisitActiveSeconds(visit),
      isLive: isTimestampLive(visit.lastActivityAt),
    }));

  const earliestVisit = sortedVisits[sortedVisits.length - 1];
  const latestVisit = sortedVisits[0];
  const totalActiveSeconds = sortedVisits.reduce(
    (sum, visit) => sum + visit.activeSeconds,
    0
  );

  return {
    id: visitor.id,
    siteId: visitor.siteId,
    siteName: site ? site.name : "Unknown",
    siteDomain: site ? site.domain : "Unknown",
    location: displayOrUnknown(visitor.location),
    device: displayOrUnknown(visitor.device),
    browser: displayOrUnknown(visitor.browser),
    os: displayOrUnknown(visitor.os),
    referrer: displayOrUnknown(visitor.referrer),
    firstSeen: earliestVisit ? earliestVisit.startedAt : null,
    lastSeen: latestVisit ? latestVisit.lastActivityAt : null,
    isLive: latestVisit ? latestVisit.isLive : false,
    visitCount: sortedVisits.length,
    isReturning: sortedVisits.length > 1,
    totalActiveSeconds,
    visits: sortedVisits,
  };
}

export function getVisitorsData({
  siteId = "all",
  search = "",
  segment = "all",
} = {}) {
  const selectedSiteId = normalizeSelectedSiteId(siteId);
  const query = search.trim().toLowerCase();

  const allForSite = SAMPLE_VISITORS.filter(
    (visitor) => selectedSiteId === "all" || visitor.siteId === selectedSiteId
  )
    .map(normalizeVisitorRecord)
    .sort((a, b) => Date.parse(b.lastSeen) - Date.parse(a.lastSeen));

  const filtered = allForSite.filter((visitor) => {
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
      visitor.id,
      visitor.location,
      visitor.device,
      visitor.browser,
      visitor.os,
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

  return {
    selectedSiteId,
    selectedSite: getSiteById(selectedSiteId),
    totalForSite: allForSite.length,
    visitors: filtered,
  };
}

export function getVisitorDetail(visitorId, siteId = "all") {
  if (!visitorId) {
    return null;
  }
  const selectedSiteId = normalizeSelectedSiteId(siteId);
  const found = SAMPLE_VISITORS.find(
    (visitor) =>
      visitor.id === visitorId &&
      (selectedSiteId === "all" || visitor.siteId === selectedSiteId)
  );
  return found ? normalizeVisitorRecord(found) : null;
}

export function buildSampleSnippet(siteId) {
  return `<script defer src="https://YOUR-T4L-URL/t4l.js" data-site="${siteId}"></script>`;
}

export function getSitesData() {
  return SAMPLE_SITES.map((site) => {
    const visitsForSite = getAllNormalizedVisits(site.id);
    const todayVisits = visitsForSite.filter(
      (visit) => visit.startedAt.slice(0, 10) === TODAY_DATE
    );
    const liveVisitors = new Set(
      visitsForSite.filter((visit) => visit.isLive).map((v) => v.visitorId)
    ).size;
    const latestVisit = visitsForSite[0] || null;

    return {
      ...site,
      visitsToday: todayVisits.length,
      liveVisitors,
      lastEventAt: latestVisit ? latestVisit.lastActivityAt : null,
      snippet: buildSampleSnippet(site.id),
    };
  });
}
