const MAX_BODY_BYTES = 4096;
const MAX_STEP_SECONDS = 25;
const VISITOR_RATE_LIMIT = 60;
const SITE_RATE_LIMIT = 1200;
const RATE_WINDOW_SECONDS = 60;

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const TOKEN_ID_REGEX = /^[a-zA-Z0-9_-]{8,64}$/;
const BOT_REGEX =
  /bot|crawl|spider|slurp|mediapartners|headless|lighthouse|pingdom|uptime|monitoring|curl|wget|python-requests|go-http-client|node-fetch|axios|scrapy|facebookexternalhit|twitterbot|slackbot|discordbot|whatsapp|linkedinbot/i;

export function buildCorsHeaders(originHeader) {
  const headers = {
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };

  if (originHeader) {
    try {
      const parsed = new URL(originHeader);
      if (parsed.protocol === "http:" || parsed.protocol === "https:") {
        headers["Access-Control-Allow-Origin"] = parsed.origin;
      }
    } catch {
      // Omit Allow-Origin for invalid Origin headers
    }
  }

  return headers;
}

export function extractRequestOrigin(headers) {
  const rawOrigin = headers.get("origin");
  if (rawOrigin && rawOrigin !== "null") {
    try {
      const parsed = new URL(rawOrigin);
      if (parsed.protocol === "http:" || parsed.protocol === "https:") {
        return parsed;
      }
    } catch {
      return null;
    }
  }

  const rawReferer = headers.get("referer");
  if (rawReferer) {
    try {
      const parsed = new URL(rawReferer);
      if (parsed.protocol === "http:" || parsed.protocol === "https:") {
        return parsed;
      }
    } catch {
      return null;
    }
  }

  return null;
}

export function parseGeoLocation(headers) {
  const country = (headers.get("x-vercel-ip-country") || "").trim();
  const rawCity = (headers.get("x-vercel-ip-city") || "").trim();

  let city = "";
  if (rawCity) {
    try {
      city = decodeURIComponent(rawCity).trim();
    } catch {
      city = rawCity;
    }
  }

  if (city && country) {
    return `${city}, ${country}`.slice(0, 120);
  }
  if (country) {
    return country.slice(0, 120);
  }
  return null;
}

const ispCache = new Map();
const ISP_CACHE_TTL_MS = 15 * 60 * 1000;
const ISP_CACHE_MAX = 500;
const ISP_TIMEOUT_MS = 1500;

function isPrivateOrInvalidIp(rawIp) {
  const ip = String(rawIp || "").trim().replace(/^::ffff:/i, "");
  if (!ip || ip.length > 64 || !/^[0-9a-fA-F:.]+$/.test(ip)) {
    return true;
  }
  if (ip === "::1" || ip === "::" || ip.startsWith("fe80:") || ip.startsWith("fc") || ip.startsWith("fd")) {
    return true;
  }
  const v4Match = ip.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (v4Match) {
    const a = Number(v4Match[1]);
    const b = Number(v4Match[2]);
    if (a === 127 || a === 10 || a === 0) return true;
    if (a === 192 && b === 168) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
  }
  return false;
}

export function extractPublicClientIp(headers) {
  const candidates = [];
  const xff = headers.get("x-forwarded-for");
  if (xff) {
    for (const part of xff.split(",")) {
      candidates.push(part.trim());
    }
  }
  const vercelFwd = headers.get("x-vercel-forwarded-for");
  if (vercelFwd) {
    for (const part of vercelFwd.split(",")) {
      candidates.push(part.trim());
    }
  }
  const realIp = headers.get("x-real-ip");
  if (realIp) {
    candidates.push(realIp.trim());
  }

  for (const raw of candidates) {
    const cleaned = raw.replace(/^::ffff:/i, "");
    if (!isPrivateOrInvalidIp(cleaned)) {
      return cleaned;
    }
  }
  return null;
}

export function formatIspOrg(rawOrg) {
  if (typeof rawOrg !== "string") {
    return null;
  }
  const trimmed = rawOrg.trim().replace(/\s+/g, " ");
  if (!trimmed) {
    return null;
  }
  const asnMatch = trimmed.match(/^(AS\d+)\s+(.+)$/i);
  if (asnMatch) {
    return `${asnMatch[2].trim()} (${asnMatch[1].toUpperCase()})`.slice(0, 120);
  }
  return trimmed.slice(0, 120);
}

export async function lookupIpIsp(
  headers,
  { fetchImpl = globalThis.fetch, ipinfoToken = process.env.IPINFO_TOKEN } = {}
) {
  const ip = extractPublicClientIp(headers);
  if (!ip || typeof fetchImpl !== "function") {
    return null;
  }

  const now = Date.now();
  const cached = ispCache.get(ip);
  if (cached && now - cached.at < ISP_CACHE_TTL_MS) {
    return cached.org;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ISP_TIMEOUT_MS);

  try {
    const cleanToken = typeof ipinfoToken === "string" ? ipinfoToken.trim() : "";
    const url = cleanToken
      ? `https://ipinfo.io/${encodeURIComponent(ip)}/json?token=${encodeURIComponent(cleanToken)}`
      : `https://ipinfo.io/${encodeURIComponent(ip)}/json`;

    const res = await fetchImpl(url, {
      method: "GET",
      headers: { Accept: "application/json" },
      signal: controller.signal,
    });
    if (!res || !res.ok) {
      return null;
    }
    const data = await res.json();
    const org = formatIspOrg(data?.org || data?.asn?.name || "");
    if (ispCache.size >= ISP_CACHE_MAX) {
      const oldestKey = ispCache.keys().next().value;
      if (oldestKey) {
        ispCache.delete(oldestKey);
      }
    }
    ispCache.set(ip, { org, at: now });
    return org;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export function parseUserAgent(rawUa) {
  const ua = String(rawUa || "");
  if (!ua) {
    return { device: null, browser: null, os: null, deviceModel: null };
  }

  let device = "Desktop";
  if (/ipad|tablet|playbook|silk|(android(?!.*mobi))/i.test(ua)) {
    device = "Tablet";
  } else if (/mobi|iphone|ipod|android|blackberry|opera mini|iemobile/i.test(ua)) {
    device = "Mobile";
  }

  let browser = "Other";
  if (/edg\//i.test(ua)) {
    browser = "Edge";
  } else if (/opr\//i.test(ua) || /opera/i.test(ua)) {
    browser = "Opera";
  } else if (/firefox|fxios/i.test(ua)) {
    browser = "Firefox";
  } else if (/chrome|crios/i.test(ua) && !/edg\//i.test(ua)) {
    browser = "Chrome";
  } else if (/safari/i.test(ua) && !/chrome|crios|android/i.test(ua)) {
    browser = "Safari";
  }

  let os = "Other";
  let deviceModel = null;

  if (/iphone|ipad|ipod/i.test(ua)) {
    const isIpad = /ipad/i.test(ua);
    deviceModel = isIpad ? "iPad" : "iPhone";
    const iosMatch = ua.match(/OS (\d+)[_.](\d+)/i);
    const prefix = isIpad ? "iPadOS" : "iOS";
    os = iosMatch ? `${prefix} ${iosMatch[1]}.${iosMatch[2]}` : prefix;
  } else if (/android/i.test(ua)) {
    const androidVer = ua.match(/Android\s+(\d+(?:\.\d+)?)/i);
    os = androidVer ? `Android ${androidVer[1]}` : "Android";
    const buildModel = ua.match(/Android[^;)]*;\s*([^;)]+?)\s+Build\//i);
    if (buildModel) {
      const candidate = buildModel[1].trim();
      if (candidate && candidate !== "K" && !/^wv$/i.test(candidate)) {
        deviceModel = candidate.slice(0, 80);
      }
    }
  } else if (/windows/i.test(ua)) {
    os = "Windows";
  } else if (/mac os x|macintosh/i.test(ua)) {
    os = "macOS";
  } else if (/linux/i.test(ua)) {
    os = "Linux";
  }

  return { device, browser, os, deviceModel };
}

export function resolveDeviceHints({
  deviceModel,
  platform,
  platformVersion,
  architecture,
}) {
  let cleanModel = null;
  if (typeof deviceModel === "string") {
    const trimmed = deviceModel.trim().replace(/\s+/g, " ");
    if (trimmed && trimmed !== "K" && trimmed.length <= 80) {
      cleanModel = trimmed;
    }
  }

  let refinedOs = null;
  const plat = typeof platform === "string" ? platform.trim().toLowerCase() : "";
  const verStr = typeof platformVersion === "string" ? platformVersion.trim() : "";
  const arch = typeof architecture === "string" ? architecture.trim().toLowerCase() : "";
  const major = verStr ? Number.parseInt(verStr.split(".")[0], 10) : NaN;

  if (plat === "windows" && Number.isFinite(major)) {
    refinedOs = major >= 13 ? "Windows 11" : major >= 1 ? "Windows 10" : "Windows";
  } else if (plat === "macos") {
    const chipLabel =
      arch === "arm" ? " (Apple Silicon)" : arch === "x86" ? " (Intel)" : "";
    refinedOs =
      Number.isFinite(major) && major > 0
        ? `macOS ${major}${chipLabel}`
        : `macOS${chipLabel}`;
  } else if (plat === "android" && Number.isFinite(major) && major > 0) {
    refinedOs = `Android ${major}`;
  }

  return { deviceModel: cleanModel, os: refinedOs };
}

export function sanitizePath(rawPath) {
  if (typeof rawPath !== "string") {
    return null;
  }
  const withoutQuery = rawPath.split("?")[0].trim();
  if (!withoutQuery.startsWith("/") || withoutQuery.length > 500) {
    return null;
  }
  return withoutQuery;
}

export function sanitizeReferrer(rawReferrer) {
  if (typeof rawReferrer !== "string") {
    return null;
  }
  const trimmed = rawReferrer.trim();
  if (!trimmed) {
    return null;
  }
  try {
    const host = trimmed.includes("://")
      ? new URL(trimmed).hostname
      : trimmed.split("/")[0].split("?")[0];
    const clean = host.toLowerCase().trim();
    if (!clean || clean.length > 253 || /\s/.test(clean)) {
      return null;
    }
    return clean;
  } catch {
    return null;
  }
}

function sanitizeScreenSize(raw) {
  if (typeof raw !== "string") {
    return null;
  }
  const trimmed = raw.trim();
  return /^\d{2,5}x\d{2,5}$/.test(trimmed) ? trimmed.slice(0, 16) : null;
}

function sanitizeLanguage(raw) {
  if (typeof raw !== "string") {
    return null;
  }
  const trimmed = raw.trim();
  return /^[a-zA-Z0-9_-]{2,32}$/.test(trimmed) ? trimmed : null;
}

function sanitizeTimezone(raw) {
  if (typeof raw !== "string") {
    return null;
  }
  const trimmed = raw.trim();
  return /^[a-zA-Z0-9_\/+\- ]{2,64}$/.test(trimmed) ? trimmed : null;
}

function sanitizeGps(rawGps) {
  if (!rawGps || typeof rawGps !== "object" || Array.isArray(rawGps)) {
    return null;
  }
  const lat = rawGps.lat;
  const lng = rawGps.lng;
  if (
    typeof lat !== "number" ||
    typeof lng !== "number" ||
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    lat < -90 ||
    lat > 90 ||
    lng < -180 ||
    lng > 180
  ) {
    return null;
  }

  let accuracy = null;
  if (rawGps.accuracy !== undefined && rawGps.accuracy !== null) {
    if (
      typeof rawGps.accuracy === "number" &&
      Number.isFinite(rawGps.accuracy) &&
      rawGps.accuracy >= 0 &&
      rawGps.accuracy <= 500000
    ) {
      accuracy = Math.round(rawGps.accuracy);
    } else {
      return null;
    }
  }

  return {
    lat: Number(lat.toFixed(6)),
    lng: Number(lng.toFixed(6)),
    accuracy,
  };
}

export function validateCollectPayload(payload) {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return { valid: false, error: "Invalid payload." };
  }

  const type = payload.type;
  if (type !== "pageview" && type !== "heartbeat" && type !== "enrich") {
    return { valid: false, error: "Unsupported event type." };
  }

  const siteId = typeof payload.siteId === "string" ? payload.siteId.trim() : "";
  if (!UUID_REGEX.test(siteId)) {
    return { valid: false, error: "Invalid siteId." };
  }

  const visitorId =
    typeof payload.visitorId === "string" ? payload.visitorId.trim() : "";
  if (!TOKEN_ID_REGEX.test(visitorId)) {
    return { valid: false, error: "Invalid visitorId." };
  }

  const pageviewId =
    typeof payload.pageviewId === "string" ? payload.pageviewId.trim() : "";
  if (!TOKEN_ID_REGEX.test(pageviewId)) {
    return { valid: false, error: "Invalid pageviewId." };
  }

  const seq = payload.seq === undefined && type === "enrich" ? 0 : payload.seq;
  if (
    typeof seq !== "number" ||
    !Number.isInteger(seq) ||
    seq < 0 ||
    seq > 100000
  ) {
    return { valid: false, error: "Invalid seq." };
  }
  if (type === "heartbeat" && seq < 1) {
    return { valid: false, error: "Heartbeat seq must be >= 1." };
  }

  const path = sanitizePath(payload.path);
  if (!path) {
    return { valid: false, error: "Invalid path." };
  }

  const title =
    typeof payload.title === "string" && payload.title.trim()
      ? payload.title.trim().slice(0, 200)
      : null;

  const referrer = sanitizeReferrer(payload.referrer);
  const resumed = Boolean(payload.resumed);
  const screenSize = sanitizeScreenSize(payload.screen);
  const language = sanitizeLanguage(payload.language);
  const timezone = sanitizeTimezone(payload.timezone);

  const hints = resolveDeviceHints({
    deviceModel: payload.deviceModel,
    platform: payload.platform,
    platformVersion: payload.platformVersion,
    architecture: payload.architecture,
  });

  if (payload.gps !== undefined && payload.gps !== null) {
    const cleanGps = sanitizeGps(payload.gps);
    if (!cleanGps) {
      return { valid: false, error: "Invalid gps coordinates." };
    }
    return {
      valid: true,
      data: {
        type,
        siteId,
        visitorId,
        pageviewId,
        seq,
        path,
        title,
        referrer,
        resumed,
        screenSize,
        language,
        timezone,
        deviceModel: hints.deviceModel,
        refinedOs: hints.os,
        gps: cleanGps,
      },
    };
  }

  return {
    valid: true,
    data: {
      type,
      siteId,
      visitorId,
      pageviewId,
      seq,
      path,
      title,
      referrer,
      resumed,
      screenSize,
      language,
      timezone,
      deviceModel: hints.deviceModel,
      refinedOs: hints.os,
      gps: null,
    },
  };
}

/**
 * Processes a POST /api/collect request with origin checks, bot/DNT filtering,
 * cross-instance rate limiting, transient ISP lookup, and atomic Postgres RPCs.
 */
export async function handleCollectPost(
  request,
  {
    adminClient,
    isDev = process.env.NODE_ENV === "development",
    lookupIsp,
    fetchImpl = globalThis.fetch,
    ipinfoToken = process.env.IPINFO_TOKEN,
  }
) {
  const corsHeaders = buildCorsHeaders(request.headers.get("origin"));

  if (request.headers.get("dnt") === "1") {
    return { status: 204, headers: corsHeaders, body: null };
  }

  const userAgent = request.headers.get("user-agent") || "";
  if (!userAgent || BOT_REGEX.test(userAgent)) {
    return { status: 204, headers: corsHeaders, body: null };
  }

  const contentLength = Number(request.headers.get("content-length") || 0);
  if (contentLength > MAX_BODY_BYTES) {
    return {
      status: 413,
      headers: corsHeaders,
      body: { error: "Payload too large." },
    };
  }

  let rawBody = "";
  try {
    rawBody = await request.text();
  } catch {
    return {
      status: 400,
      headers: corsHeaders,
      body: { error: "Could not read body." },
    };
  }

  if (!rawBody || Buffer.byteLength(rawBody, "utf8") > MAX_BODY_BYTES) {
    return {
      status: rawBody ? 413 : 400,
      headers: corsHeaders,
      body: { error: rawBody ? "Payload too large." : "Empty body." },
    };
  }

  let parsedBody;
  try {
    parsedBody = JSON.parse(rawBody);
  } catch {
    return {
      status: 400,
      headers: corsHeaders,
      body: { error: "Invalid JSON." },
    };
  }

  const validation = validateCollectPayload(parsedBody);
  if (!validation.valid) {
    return {
      status: 400,
      headers: corsHeaders,
      body: { error: validation.error },
    };
  }

  const originUrl = extractRequestOrigin(request.headers);
  if (!originUrl) {
    return {
      status: 403,
      headers: corsHeaders,
      body: { error: "Missing or invalid Origin." },
    };
  }

  const event = validation.data;

  const { data: site, error: siteError } = await adminClient
    .from("sites")
    .select("id, domain")
    .eq("id", event.siteId)
    .maybeSingle();

  if (siteError) {
    return {
      status: 500,
      headers: corsHeaders,
      body: { error: "Could not verify site." },
    };
  }

  if (!site) {
    return {
      status: 404,
      headers: corsHeaders,
      body: { error: "Site not found." },
    };
  }

  const originHost = originUrl.hostname.toLowerCase();
  const isLocalDevOrigin =
    isDev && (originHost === "localhost" || originHost === "127.0.0.1");

  if (!isLocalDevOrigin && originHost !== site.domain.toLowerCase()) {
    return {
      status: 403,
      headers: corsHeaders,
      body: { error: "Origin does not match site domain." },
    };
  }

  // Distributed rate limit across Vercel serverless instances via Postgres RPC
  const [visitorRateRes, siteRateRes] = await Promise.all([
    adminClient.rpc("check_collect_rate_limit", {
      p_bucket_key: `v:${site.id}:${event.visitorId}`,
      p_limit: VISITOR_RATE_LIMIT,
      p_window_seconds: RATE_WINDOW_SECONDS,
    }),
    adminClient.rpc("check_collect_rate_limit", {
      p_bucket_key: `s:${site.id}`,
      p_limit: SITE_RATE_LIMIT,
      p_window_seconds: RATE_WINDOW_SECONDS,
    }),
  ]);

  if (visitorRateRes.error || siteRateRes.error) {
    return {
      status: 500,
      headers: corsHeaders,
      body: { error: "Rate limit check failed." },
    };
  }

  if (visitorRateRes.data === false || siteRateRes.data === false) {
    return {
      status: 429,
      headers: corsHeaders,
      body: { error: "Rate limit exceeded." },
    };
  }

  if (event.type === "pageview") {
    const location = parseGeoLocation(request.headers);
    const uaInfo = parseUserAgent(userAgent);
    const isp =
      typeof lookupIsp === "function"
        ? await lookupIsp(request.headers)
        : await lookupIpIsp(request.headers, { fetchImpl, ipinfoToken });

    const { data, error } = await adminClient.rpc("record_pageview_event", {
      p_site_id: site.id,
      p_visitor_key: event.visitorId,
      p_pageview_key: event.pageviewId,
      p_path: event.path,
      p_title: event.title,
      p_location: location,
      p_device: uaInfo.device,
      p_browser: uaInfo.browser,
      p_os: event.refinedOs || uaInfo.os,
      p_referrer: event.referrer,
      p_device_model: event.deviceModel || uaInfo.deviceModel,
      p_isp: isp,
      p_screen_size: event.screenSize,
      p_language: event.language,
      p_timezone: event.timezone,
    });

    if (error) {
      return {
        status: 500,
        headers: corsHeaders,
        body: { error: "Could not record pageview." },
      };
    }

    return {
      status: 202,
      headers: corsHeaders,
      body: { ok: true, result: data },
    };
  }

  if (event.type === "enrich") {
    const { data, error } = await adminClient.rpc("record_visitor_enrichment", {
      p_site_id: site.id,
      p_visitor_key: event.visitorId,
      p_device_model: event.deviceModel,
      p_os: event.refinedOs,
      p_gps_lat: event.gps ? event.gps.lat : null,
      p_gps_lng: event.gps ? event.gps.lng : null,
      p_gps_accuracy_m: event.gps ? event.gps.accuracy : null,
      p_screen_size: event.screenSize,
      p_language: event.language,
      p_timezone: event.timezone,
    });

    if (error) {
      return {
        status: 500,
        headers: corsHeaders,
        body: { error: "Could not enrich visitor." },
      };
    }

    return {
      status: 202,
      headers: corsHeaders,
      body: { ok: true, result: data },
    };
  }

  const { data, error } = await adminClient.rpc("record_pageview_heartbeat", {
    p_site_id: site.id,
    p_visitor_key: event.visitorId,
    p_pageview_key: event.pageviewId,
    p_seq: event.seq,
    p_resumed: event.resumed,
    p_max_step_seconds: MAX_STEP_SECONDS,
  });

  if (error) {
    return {
      status: 500,
      headers: corsHeaders,
      body: { error: "Could not record heartbeat." },
    };
  }

  return {
    status: 202,
    headers: corsHeaders,
    body: { ok: true, result: data },
  };
}
