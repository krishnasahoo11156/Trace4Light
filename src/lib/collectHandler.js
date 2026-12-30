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

export function parseUserAgent(rawUa) {
  const ua = String(rawUa || "");
  if (!ua) {
    return { device: null, browser: null, os: null };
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
  if (/iphone|ipad|ipod/i.test(ua)) {
    os = /ipad/i.test(ua) ? "iPadOS" : "iOS";
  } else if (/android/i.test(ua)) {
    os = "Android";
  } else if (/windows/i.test(ua)) {
    os = "Windows";
  } else if (/mac os x|macintosh/i.test(ua)) {
    os = "macOS";
  } else if (/linux/i.test(ua)) {
    os = "Linux";
  }

  return { device, browser, os };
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

export function validateCollectPayload(payload) {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return { valid: false, error: "Invalid payload." };
  }

  const type = payload.type;
  if (type !== "pageview" && type !== "heartbeat") {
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

  const seq = payload.seq;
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
    },
  };
}

/**
 * Processes a POST /api/collect request with origin checks, bot/DNT filtering,
 * cross-instance rate limiting, and atomic Postgres tracking RPCs.
 */
export async function handleCollectPost(
  request,
  {
    adminClient,
    isDev = process.env.NODE_ENV === "development",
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

    const { data, error } = await adminClient.rpc("record_pageview_event", {
      p_site_id: site.id,
      p_visitor_key: event.visitorId,
      p_pageview_key: event.pageviewId,
      p_path: event.path,
      p_title: event.title,
      p_location: location,
      p_device: uaInfo.device,
      p_browser: uaInfo.browser,
      p_os: uaInfo.os,
      p_referrer: event.referrer,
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
