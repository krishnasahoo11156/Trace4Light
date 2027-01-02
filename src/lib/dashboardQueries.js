import { buildTrafficSeries, getIstDayKey, isTimestampLive } from "@/lib/analytics";

/**
 * Queries the signed-in user's sites via Supabase RLS.
 */
export async function fetchUserSites(supabase) {
  const { data, error } = await supabase
    .from("sites")
    .select("id, name, domain, status, last_event_at, created_at")
    .order("created_at", { ascending: false });

  if (error) {
    return { sites: [], error: error.message };
  }

  return { sites: data || [], error: null };
}

/**
 * Queries real Overview metrics, 30-day visit series, and up to 8 latest pageviews
 * for the authenticated user (scoped optionally by siteId).
 */
export async function fetchOverviewData(supabase, rawSiteId) {
  const nowMs = Date.now();
  const { sites, error: sitesError } = await fetchUserSites(supabase);
  if (sitesError) {
    return { sites: [], overview: null, error: sitesError };
  }

  const selectedSite =
    rawSiteId && rawSiteId !== "all"
      ? sites.find((s) => s.id === rawSiteId) || null
      : null;
  const selectedSiteId = selectedSite ? selectedSite.id : "all";
  const siteById = Object.fromEntries(sites.map((s) => [s.id, s]));

  if (sites.length === 0) {
    return {
      sites,
      overview: {
        selectedSiteId,
        selectedSite: null,
        hasAnyData: false,
        liveVisitors: 0,
        visitsToday: 0,
        avgActiveSeconds: 0,
        traffic: {
          today: buildTrafficSeries([], "today", nowMs),
          "7d": buildTrafficSeries([], "7d", nowMs),
          "30d": buildTrafficSeries([], "30d", nowMs),
        },
        recentActivity: [],
      },
      error: null,
    };
  }

  const thirtyDaysAgoIso = new Date(nowMs - 31 * 86400 * 1000).toISOString();

  let visitsQuery = supabase
    .from("visits")
    .select("id, site_id, visitor_id, started_at, last_activity_at")
    .gte("started_at", thirtyDaysAgoIso)
    .order("last_activity_at", { ascending: false });

  let recentPvQuery = supabase
    .from("pageviews")
    .select("id, site_id, visit_id, visitor_id, path, title, active_seconds, viewed_at")
    .order("viewed_at", { ascending: false })
    .limit(8);

  if (selectedSiteId !== "all") {
    visitsQuery = visitsQuery.eq("site_id", selectedSiteId);
    recentPvQuery = recentPvQuery.eq("site_id", selectedSiteId);
  }

  const [visitsRes, recentPvRes] = await Promise.all([
    visitsQuery,
    recentPvQuery,
  ]);

  if (visitsRes.error || recentPvRes.error) {
    return {
      sites,
      overview: null,
      error:
        visitsRes.error?.message ||
        recentPvRes.error?.message ||
        "Could not load analytics.",
    };
  }

  const visits = (visitsRes.data || []).map((row) => ({
    id: row.id,
    siteId: row.site_id,
    visitorId: row.visitor_id,
    startedAt: row.started_at,
    lastActivityAt: row.last_activity_at,
  }));

  const todayKey = getIstDayKey(nowMs);
  const todayVisits = visits.filter(
    (visit) => visit.startedAt && getIstDayKey(visit.startedAt) === todayKey
  );
  const todayVisitIds = todayVisits.map((visit) => visit.id);

  let totalTodayActiveSeconds = 0;
  if (todayVisitIds.length > 0) {
    const todayPvRes = await supabase
      .from("pageviews")
      .select("active_seconds")
      .in("visit_id", todayVisitIds);

    if (todayPvRes.error) {
      return {
        sites,
        overview: null,
        error: todayPvRes.error.message,
      };
    }

    totalTodayActiveSeconds = (todayPvRes.data || []).reduce(
      (sum, pv) => sum + (pv.active_seconds || 0),
      0
    );
  }

  const liveVisitorIds = new Set(
    visits
      .filter((visit) => isTimestampLive(visit.lastActivityAt, nowMs))
      .map((visit) => visit.visitorId)
  );

  const avgActiveSeconds =
    todayVisits.length > 0
      ? Math.round(totalTodayActiveSeconds / todayVisits.length)
      : 0;

  const recentRows = recentPvRes.data || [];
  const recentVisitorIds = [...new Set(recentRows.map((row) => row.visitor_id))];
  let visitorKeyById = {};
  if (recentVisitorIds.length > 0) {
    const visitorsRes = await supabase
      .from("visitors")
      .select("id, visitor_key")
      .in("id", recentVisitorIds);
    if (!visitorsRes.error && visitorsRes.data) {
      visitorKeyById = Object.fromEntries(
        visitorsRes.data.map((v) => [v.id, v.visitor_key])
      );
    }
  }

  const recentActivity = recentRows.map((row) => {
    const site = siteById[row.site_id];
    return {
      id: row.id,
      visitorId: row.visitor_id,
      visitorLabel: visitorKeyById[row.visitor_id] || row.visitor_id,
      siteId: row.site_id,
      siteDomain: site ? site.domain : "Unknown",
      path: row.path,
      title: row.title || "Untitled",
      activeSeconds: row.active_seconds || 0,
      viewedAt: row.viewed_at,
      isLive: isTimestampLive(row.viewed_at, nowMs),
    };
  });

  return {
    sites,
    overview: {
      selectedSiteId,
      selectedSite,
      hasAnyData: visits.length > 0 || recentActivity.length > 0,
      liveVisitors: liveVisitorIds.size,
      visitsToday: todayVisits.length,
      avgActiveSeconds,
      traffic: {
        today: buildTrafficSeries(visits, "today", nowMs),
        "7d": buildTrafficSeries(visits, "7d", nowMs),
        "30d": buildTrafficSeries(visits, "30d", nowMs),
      },
      recentActivity,
    },
    error: null,
  };
}

/**
 * Queries real visitors, their visits, and pageviews for the authenticated user.
 */
export async function fetchVisitorsData(supabase, rawSiteId) {
  const nowMs = Date.now();
  const { sites, error: sitesError } = await fetchUserSites(supabase);
  if (sitesError) {
    return { sites: [], selectedSiteId: "all", selectedSite: null, visitors: [], error: sitesError };
  }

  const selectedSite =
    rawSiteId && rawSiteId !== "all"
      ? sites.find((s) => s.id === rawSiteId) || null
      : null;
  const selectedSiteId = selectedSite ? selectedSite.id : "all";
  const siteById = Object.fromEntries(sites.map((s) => [s.id, s]));

  if (sites.length === 0) {
    return {
      sites,
      selectedSiteId,
      selectedSite: null,
      visitors: [],
      error: null,
    };
  }

  let visitorsQuery = supabase
    .from("visitors")
    .select(
      "id, site_id, visitor_key, location, device, device_model, browser, os, isp, gps_lat, gps_lng, gps_accuracy_m, screen_size, language, timezone, referrer, first_seen_at, last_seen_at"
    )
    .order("last_seen_at", { ascending: false })
    .limit(100);

  if (selectedSiteId !== "all") {
    visitorsQuery = visitorsQuery.eq("site_id", selectedSiteId);
  }

  const visitorsRes = await visitorsQuery;
  if (visitorsRes.error) {
    return {
      sites,
      selectedSiteId,
      selectedSite,
      visitors: [],
      error: visitorsRes.error.message,
    };
  }

  const visitorRows = visitorsRes.data || [];
  if (visitorRows.length === 0) {
    return {
      sites,
      selectedSiteId,
      selectedSite,
      visitors: [],
      error: null,
    };
  }

  const visitorIds = visitorRows.map((v) => v.id);

  const [visitsRes, pageviewsRes] = await Promise.all([
    supabase
      .from("visits")
      .select("id, site_id, visitor_id, started_at, last_activity_at")
      .in("visitor_id", visitorIds)
      .order("last_activity_at", { ascending: false }),
    supabase
      .from("pageviews")
      .select("id, visit_id, visitor_id, path, title, active_seconds, viewed_at")
      .in("visitor_id", visitorIds)
      .order("viewed_at", { ascending: true }),
  ]);

  if (visitsRes.error || pageviewsRes.error) {
    return {
      sites,
      selectedSiteId,
      selectedSite,
      visitors: [],
      error:
        visitsRes.error?.message ||
        pageviewsRes.error?.message ||
        "Could not load visitor trails.",
    };
  }

  const pagesByVisitId = {};
  for (const pv of pageviewsRes.data || []) {
    if (!pagesByVisitId[pv.visit_id]) {
      pagesByVisitId[pv.visit_id] = [];
    }
    pagesByVisitId[pv.visit_id].push({
      id: pv.id,
      path: pv.path,
      title: pv.title || "Untitled",
      activeSeconds: pv.active_seconds || 0,
      viewedAt: pv.viewed_at,
    });
  }

  const visitsByVisitorId = {};
  for (const visit of visitsRes.data || []) {
    if (!visitsByVisitorId[visit.visitor_id]) {
      visitsByVisitorId[visit.visitor_id] = [];
    }
    const pages = pagesByVisitId[visit.id] || [];
    const activeSeconds = pages.reduce((sum, p) => sum + p.activeSeconds, 0);
    const site = siteById[visit.site_id];
    visitsByVisitorId[visit.visitor_id].push({
      id: visit.id,
      siteId: visit.site_id,
      siteName: site ? site.name : "Unknown",
      siteDomain: site ? site.domain : "Unknown",
      startedAt: visit.started_at,
      lastActivityAt: visit.last_activity_at,
      activeSeconds,
      isLive: isTimestampLive(visit.last_activity_at, nowMs),
      pages,
    });
  }

  const visitors = visitorRows.map((row) => {
    const site = siteById[row.site_id];
    const visits = visitsByVisitorId[row.id] || [];
    const totalActiveSeconds = visits.reduce(
      (sum, v) => sum + v.activeSeconds,
      0
    );

    return {
      id: row.id,
      visitorKey: row.visitor_key,
      siteId: row.site_id,
      siteName: site ? site.name : "Unknown",
      siteDomain: site ? site.domain : "Unknown",
      location: row.location || "Unknown",
      device: row.device || "Unknown",
      deviceModel: row.device_model || "Unknown",
      browser: row.browser || "Unknown",
      os: row.os || "Unknown",
      isp: row.isp || "Unknown",
      gpsLat: typeof row.gps_lat === "number" ? row.gps_lat : null,
      gpsLng: typeof row.gps_lng === "number" ? row.gps_lng : null,
      gpsAccuracyM:
        typeof row.gps_accuracy_m === "number" ? row.gps_accuracy_m : null,
      screenSize: row.screen_size || "Unknown",
      language: row.language || "Unknown",
      timezone: row.timezone || "Unknown",
      referrer: row.referrer || "Unknown",
      firstSeen: row.first_seen_at,
      lastSeen: row.last_seen_at,
      isLive: isTimestampLive(row.last_seen_at, nowMs),
      visitCount: visits.length,
      isReturning: visits.length > 1,
      totalActiveSeconds,
      visits,
    };
  });

  return {
    sites,
    selectedSiteId,
    selectedSite,
    visitors,
    error: null,
  };
}
