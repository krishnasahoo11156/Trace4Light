import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import vm from "node:vm";
import {
  buildAgentSetupPrompt,
  buildTrackingSnippet,
  buildTrafficSeries,
  formatIstDateTime,
  getIstDayKey,
} from "../src/lib/analytics.js";
import {
  extractPublicClientIp,
  formatIspOrg,
  handleCollectPost,
  lookupIpIsp,
  parseUserAgent,
  resolveDeviceHints,
} from "../src/lib/collectHandler.js";

/**
 * In-memory deterministic simulator of the Postgres 002 tracking RPCs
 * (check_collect_rate_limit, record_pageview_event, record_pageview_heartbeat)
 * so handler validation, multi-tenant origin checks, idempotency, out-of-order
 * heartbeats, and 30m session expiry can be verified thoroughly without external deps.
 */
function createMockAdmin(initialSites = []) {
  let clockMs = Date.parse("2026-12-30T12:00:00Z");
  let idCounter = 0;
  const nextUuid = () => {
    idCounter += 1;
    return `00000000-0000-4000-8000-${String(idCounter).padStart(12, "0")}`;
  };

  const db = {
    sites: initialSites.map((s) => ({
      status: "waiting",
      last_event_at: null,
      ...s,
    })),
    visitors: [],
    visits: [],
    pageviews: [],
    rateLimits: new Map(),
  };

  function advanceSeconds(seconds) {
    clockMs += seconds * 1000;
  }

  function currentIso() {
    return new Date(clockMs).toISOString();
  }

  const adminClient = {
    from(table) {
      assert.equal(table, "sites");
      return {
        select() {
          return {
            eq(col, val) {
              assert.equal(col, "id");
              return {
                async maybeSingle() {
                  const found = db.sites.find((s) => s.id === val) || null;
                  return { data: found, error: null };
                },
              };
            },
          };
        },
      };
    },

    async rpc(fnName, args) {
      if (fnName === "check_collect_rate_limit") {
        const key = args.p_bucket_key;
        const limit = args.p_limit;
        const windowMs = args.p_window_seconds * 1000;
        const existing = db.rateLimits.get(key);
        if (!existing || existing.windowStart + windowMs <= clockMs) {
          db.rateLimits.set(key, { windowStart: clockMs, count: 1 });
          return { data: true, error: null };
        }
        existing.count += 1;
        return { data: existing.count <= limit, error: null };
      }

      if (fnName === "record_pageview_event") {
        const nowIso = currentIso();

        // Duplicate check BEFORE visit mutation (matches migration 002)
        const existingPv = db.pageviews.find(
          (p) =>
            p.site_id === args.p_site_id &&
            p.pageview_key === args.p_pageview_key
        );
        if (existingPv) {
          return { data: { recorded: false, duplicate: true }, error: null };
        }

        let visitor = db.visitors.find(
          (v) =>
            v.site_id === args.p_site_id &&
            v.visitor_key === args.p_visitor_key
        );
        if (!visitor) {
          visitor = {
            id: nextUuid(),
            site_id: args.p_site_id,
            visitor_key: args.p_visitor_key,
            location: args.p_location,
            device: args.p_device,
            device_model: args.p_device_model || null,
            browser: args.p_browser,
            os: args.p_os,
            isp: args.p_isp || null,
            gps_lat: null,
            gps_lng: null,
            gps_accuracy_m: null,
            screen_size: args.p_screen_size || null,
            language: args.p_language || null,
            timezone: args.p_timezone || null,
            referrer: args.p_referrer,
            first_seen_at: nowIso,
            last_seen_at: nowIso,
          };
          db.visitors.push(visitor);
        } else {
          visitor.device_model = args.p_device_model || visitor.device_model;
          visitor.isp = args.p_isp || visitor.isp;
          visitor.screen_size = args.p_screen_size || visitor.screen_size;
          visitor.language = args.p_language || visitor.language;
          visitor.timezone = args.p_timezone || visitor.timezone;
        }

        const latestVisit = db.visits
          .filter(
            (v) => v.site_id === args.p_site_id && v.visitor_id === visitor.id
          )
          .sort(
            (a, b) =>
              Date.parse(b.last_activity_at) - Date.parse(a.last_activity_at)
          )[0];

        let visit;
        if (
          !latestVisit ||
          latestVisit.ended_at !== null ||
          clockMs - Date.parse(latestVisit.last_activity_at) > 30 * 60 * 1000
        ) {
          if (latestVisit && latestVisit.ended_at === null) {
            latestVisit.ended_at = latestVisit.last_activity_at;
          }
          visit = {
            id: nextUuid(),
            site_id: args.p_site_id,
            visitor_id: visitor.id,
            started_at: nowIso,
            last_activity_at: nowIso,
            ended_at: null,
          };
          db.visits.push(visit);
        } else {
          visit = latestVisit;
          visit.last_activity_at = nowIso;
        }

        db.pageviews.push({
          id: nextUuid(),
          site_id: args.p_site_id,
          visit_id: visit.id,
          visitor_id: visitor.id,
          pageview_key: args.p_pageview_key,
          path: args.p_path,
          title: args.p_title,
          active_seconds: 0,
          viewed_at: nowIso,
          last_heartbeat_at: nowIso,
          last_seq: 0,
        });

        visitor.last_seen_at = nowIso;
        const site = db.sites.find((s) => s.id === args.p_site_id);
        if (site) {
          site.status = "connected";
          site.last_event_at = nowIso;
        }

        return {
          data: {
            recorded: true,
            duplicate: false,
            visitor_id: visitor.id,
            visit_id: visit.id,
          },
          error: null,
        };
      }

      if (fnName === "record_visitor_enrichment") {
        const visitor = db.visitors.find(
          (v) =>
            v.site_id === args.p_site_id &&
            v.visitor_key === args.p_visitor_key
        );
        if (!visitor) {
          return {
            data: { enriched: false, reason: "missing_visitor" },
            error: null,
          };
        }

        if (args.p_device_model) visitor.device_model = args.p_device_model;
        if (args.p_os) visitor.os = args.p_os;
        if (
          typeof args.p_gps_lat === "number" &&
          typeof args.p_gps_lng === "number"
        ) {
          visitor.gps_lat = args.p_gps_lat;
          visitor.gps_lng = args.p_gps_lng;
          visitor.gps_accuracy_m =
            typeof args.p_gps_accuracy_m === "number"
              ? args.p_gps_accuracy_m
              : null;
        }
        if (args.p_screen_size) visitor.screen_size = args.p_screen_size;
        if (args.p_language) visitor.language = args.p_language;
        if (args.p_timezone) visitor.timezone = args.p_timezone;

        return {
          data: { enriched: true, visitor_id: visitor.id },
          error: null,
        };
      }

      if (fnName === "record_pageview_heartbeat") {
        const visitor = db.visitors.find(
          (v) =>
            v.site_id === args.p_site_id &&
            v.visitor_key === args.p_visitor_key
        );
        if (!visitor) {
          return {
            data: { accepted: false, reason: "missing_visitor" },
            error: null,
          };
        }

        const pv = db.pageviews.find(
          (p) =>
            p.site_id === args.p_site_id &&
            p.visitor_id === visitor.id &&
            p.pageview_key === args.p_pageview_key
        );
        if (!pv) {
          return {
            data: { accepted: false, reason: "missing_pageview" },
            error: null,
          };
        }

        const visit = db.visits.find(
          (v) =>
            v.id === pv.visit_id &&
            v.site_id === args.p_site_id &&
            v.visitor_id === visitor.id
        );
        if (!visit) {
          return {
            data: { accepted: false, reason: "missing_visit" },
            error: null,
          };
        }

        if (args.p_seq <= pv.last_seq) {
          return { data: { accepted: false, reason: "stale_seq" }, error: null };
        }

        const hasNewerVisit = db.visits.some(
          (v2) =>
            v2.site_id === args.p_site_id &&
            v2.visitor_id === visitor.id &&
            Date.parse(v2.started_at) > Date.parse(visit.started_at)
        );
        if (visit.ended_at !== null || hasNewerVisit) {
          if (visit.ended_at === null) {
            visit.ended_at = visit.last_activity_at;
          }
          return {
            data: { accepted: false, reason: "session_ended" },
            error: null,
          };
        }

        if (clockMs - Date.parse(visit.last_activity_at) > 30 * 60 * 1000) {
          visit.ended_at = visit.last_activity_at;
          return {
            data: { accepted: false, reason: "session_expired" },
            error: null,
          };
        }

        const anchorMs = Date.parse(pv.last_heartbeat_at || pv.viewed_at);
        const elapsed = Math.round((clockMs - anchorMs) / 1000);
        const delta = args.p_resumed
          ? 0
          : Math.min(args.p_max_step_seconds || 25, Math.max(0, elapsed));

        const nowIso = currentIso();
        pv.active_seconds += delta;
        pv.last_heartbeat_at = nowIso;
        pv.last_seq = args.p_seq;

        const isLatest = !db.pageviews.some(
          (p2) =>
            p2.visit_id === visit.id &&
            Date.parse(p2.viewed_at) > Date.parse(pv.viewed_at)
        );
        const advanceVisit =
          !args.p_resumed && (isLatest || clockMs - anchorMs <= 45 * 1000);

        if (advanceVisit) {
          visit.last_activity_at = nowIso;
          visitor.last_seen_at = nowIso;
          const site = db.sites.find((s) => s.id === args.p_site_id);
          if (site) {
            site.status = "connected";
            site.last_event_at = nowIso;
          }
        }

        return {
          data: {
            accepted: true,
            delta_seconds: delta,
            advanced_visit: advanceVisit,
          },
          error: null,
        };
      }

      throw new Error(`Unexpected RPC ${fnName}`);
    },
  };

  return { db, adminClient, advanceSeconds, currentIso };
}

function makeCollectRequest(
  body,
  {
    origin = "https://site-a.vercel.app",
    userAgent = "Mozilla/5.0 (Macintosh; Intel Mac OS X) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36",
    extraHeaders = {},
  } = {}
) {
  const headers = new Headers({
    "content-type": "text/plain;charset=UTF-8",
    "user-agent": userAgent,
    ...extraHeaders,
  });
  if (origin) {
    headers.set("origin", origin);
  }
  return new Request("https://trace4light.vercel.app/api/collect", {
    method: "POST",
    headers,
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

const SITE_A = "11111111-1111-4111-8111-111111111111";
const SITE_B = "22222222-2222-4222-8222-222222222222";

test("duplicate pageview events do not create duplicate rows or mutate visits", async () => {
  const { db, adminClient, advanceSeconds } = createMockAdmin([
    { id: SITE_A, domain: "site-a.vercel.app" },
  ]);

  const payload = {
    type: "pageview",
    siteId: SITE_A,
    visitorId: "vis_test_0001",
    pageviewId: "pv_unique_0001",
    seq: 0,
    path: "/docs?secret=token#intro",
    title: "Docs",
  };

  const first = await handleCollectPost(makeCollectRequest(payload), {
    adminClient,
    isDev: false,
  });
  assert.equal(first.status, 202);
  assert.equal(db.pageviews.length, 1);
  assert.equal(db.pageviews[0].path, "/docs");
  assert.equal(db.visits.length, 1);
  const initialActivity = db.visits[0].last_activity_at;

  // Retry arriving > 30m later must still be treated as duplicate without creating a new visit
  advanceSeconds(35 * 60);
  const retry = await handleCollectPost(makeCollectRequest(payload), {
    adminClient,
    isDev: false,
  });
  assert.equal(retry.status, 202);
  assert.equal(retry.body.result.duplicate, true);
  assert.equal(db.pageviews.length, 1);
  assert.equal(db.visits.length, 1);
  assert.equal(db.visits[0].last_activity_at, initialActivity);
});

test("out-of-order, duplicate, and cross-pageview heartbeats are handled safely", async () => {
  const { db, adminClient, advanceSeconds } = createMockAdmin([
    { id: SITE_A, domain: "site-a.vercel.app" },
  ]);

  // Page 1 at t=0
  await handleCollectPost(
    makeCollectRequest({
      type: "pageview",
      siteId: SITE_A,
      visitorId: "vis_test_0002",
      pageviewId: "pv_page_one",
      seq: 0,
      path: "/one",
    }),
    { adminClient, isDev: false }
  );

  // Page 1 heartbeat seq=2 arrives first after 15s (adds 15s)
  advanceSeconds(15);
  const hb2 = await handleCollectPost(
    makeCollectRequest({
      type: "heartbeat",
      siteId: SITE_A,
      visitorId: "vis_test_0002",
      pageviewId: "pv_page_one",
      seq: 2,
      path: "/one",
    }),
    { adminClient, isDev: false }
  );
  assert.equal(hb2.body.result.accepted, true);
  assert.equal(hb2.body.result.delta_seconds, 15);

  // Out-of-order seq=1 and duplicate seq=2 must be ignored
  advanceSeconds(5);
  const hb1 = await handleCollectPost(
    makeCollectRequest({
      type: "heartbeat",
      siteId: SITE_A,
      visitorId: "vis_test_0002",
      pageviewId: "pv_page_one",
      seq: 1,
      path: "/one",
    }),
    { adminClient, isDev: false }
  );
  assert.equal(hb1.body.result.accepted, false);
  assert.equal(hb1.body.result.reason, "stale_seq");

  const hb2Dup = await handleCollectPost(
    makeCollectRequest({
      type: "heartbeat",
      siteId: SITE_A,
      visitorId: "vis_test_0002",
      pageviewId: "pv_page_one",
      seq: 2,
      path: "/one",
    }),
    { adminClient, isDev: false }
  );
  assert.equal(hb2Dup.body.result.accepted, false);

  // Navigate to Page 2
  await handleCollectPost(
    makeCollectRequest({
      type: "pageview",
      siteId: SITE_A,
      visitorId: "vis_test_0002",
      pageviewId: "pv_page_two",
      seq: 0,
      path: "/two",
    }),
    { adminClient, isDev: false }
  );

  // Stale delayed heartbeat from Page 1 after 120s must NOT add to Page 2 and must NOT advance visit.last_activity_at
  const visitActivityBefore = db.visits[0].last_activity_at;
  advanceSeconds(120);
  const latePage1 = await handleCollectPost(
    makeCollectRequest({
      type: "heartbeat",
      siteId: SITE_A,
      visitorId: "vis_test_0002",
      pageviewId: "pv_page_one",
      seq: 3,
      path: "/one",
    }),
    { adminClient, isDev: false }
  );
  assert.equal(latePage1.body.result.accepted, true);
  assert.equal(latePage1.body.result.delta_seconds, 25); // capped at 25s
  assert.equal(latePage1.body.result.advanced_visit, false);
  assert.equal(db.visits[0].last_activity_at, visitActivityBefore);
  assert.equal(db.pageviews.find((p) => p.pageview_key === "pv_page_two").active_seconds, 0);
});

test("expired session after 30 minutes cannot be revived by delayed heartbeat", async () => {
  const { db, adminClient, advanceSeconds } = createMockAdmin([
    { id: SITE_A, domain: "site-a.vercel.app" },
  ]);

  await handleCollectPost(
    makeCollectRequest({
      type: "pageview",
      siteId: SITE_A,
      visitorId: "vis_test_0003",
      pageviewId: "pv_expire_001",
      seq: 0,
      path: "/",
    }),
    { adminClient, isDev: false }
  );

  advanceSeconds(31 * 60);
  const expiredHb = await handleCollectPost(
    makeCollectRequest({
      type: "heartbeat",
      siteId: SITE_A,
      visitorId: "vis_test_0003",
      pageviewId: "pv_expire_001",
      seq: 1,
      path: "/",
    }),
    { adminClient, isDev: false }
  );
  assert.equal(expiredHb.body.result.accepted, false);
  assert.equal(expiredHb.body.result.reason, "session_expired");
  assert.ok(db.visits[0].ended_at);

  // Returning with a new pageview starts visit #2
  await handleCollectPost(
    makeCollectRequest({
      type: "pageview",
      siteId: SITE_A,
      visitorId: "vis_test_0003",
      pageviewId: "pv_expire_002",
      seq: 0,
      path: "/pricing",
    }),
    { adminClient, isDev: false }
  );
  assert.equal(db.visits.length, 2);
});

test("multiple visitors and multiple customer sites enforce strict origin isolation", async () => {
  const { db, adminClient } = createMockAdmin([
    { id: SITE_A, domain: "site-a.vercel.app" },
    { id: SITE_B, domain: "site-b.vercel.app" },
  ]);

  // Two distinct visitors on Site A
  await handleCollectPost(
    makeCollectRequest({
      type: "pageview",
      siteId: SITE_A,
      visitorId: "vis_alpha_001",
      pageviewId: "pv_alpha_001",
      seq: 0,
      path: "/",
    }),
    { adminClient, isDev: false }
  );
  await handleCollectPost(
    makeCollectRequest({
      type: "pageview",
      siteId: SITE_A,
      visitorId: "vis_beta_0002",
      pageviewId: "pv_beta_0002",
      seq: 0,
      path: "/about",
    }),
    { adminClient, isDev: false }
  );
  assert.equal(db.visitors.length, 2);
  assert.equal(db.visits.length, 2);

  // Unauthorized domain attempting to write into Site A is rejected (403)
  const forged = await handleCollectPost(
    makeCollectRequest(
      {
        type: "pageview",
        siteId: SITE_A,
        visitorId: "vis_attacker1",
        pageviewId: "pv_attacker_1",
        seq: 0,
        path: "/",
      },
      { origin: "https://site-b.vercel.app" }
    ),
    { adminClient, isDev: false }
  );
  assert.equal(forged.status, 403);
  assert.equal(db.pageviews.length, 2);

  // Localhost is rejected in production mode, allowed in development mode
  const localhostProd = await handleCollectPost(
    makeCollectRequest(
      {
        type: "pageview",
        siteId: SITE_B,
        visitorId: "vis_local_001",
        pageviewId: "pv_local_001",
        seq: 0,
        path: "/",
      },
      { origin: "http://localhost:3000" }
    ),
    { adminClient, isDev: false }
  );
  assert.equal(localhostProd.status, 403);

  const localhostDev = await handleCollectPost(
    makeCollectRequest(
      {
        type: "pageview",
        siteId: SITE_B,
        visitorId: "vis_local_001",
        pageviewId: "pv_local_001",
        seq: 0,
        path: "/",
      },
      { origin: "http://localhost:3000" }
    ),
    { adminClient, isDev: true }
  );
  assert.equal(localhostDev.status, 202);
  assert.equal(db.sites.find((s) => s.id === SITE_B).status, "connected");
});

test("missing geo headers store null location, while bots and DNT are ignored", async () => {
  const { db, adminClient } = createMockAdmin([
    { id: SITE_A, domain: "site-a.vercel.app" },
  ]);

  const missingGeoRes = await handleCollectPost(
    makeCollectRequest({
      type: "pageview",
      siteId: SITE_A,
      visitorId: "vis_nogeo_001",
      pageviewId: "pv_nogeo_001",
      seq: 0,
      path: "/",
    }),
    { adminClient, isDev: false }
  );
  assert.equal(missingGeoRes.status, 202);
  assert.equal(db.visitors[0].location, null);

  const withGeoRes = await handleCollectPost(
    makeCollectRequest(
      {
        type: "pageview",
        siteId: SITE_A,
        visitorId: "vis_withgeo_1",
        pageviewId: "pv_withgeo_1",
        seq: 0,
        path: "/",
      },
      {
        extraHeaders: {
          "x-vercel-ip-country": "IN",
          "x-vercel-ip-city": "Bengaluru",
        },
      }
    ),
    { adminClient, isDev: false }
  );
  assert.equal(withGeoRes.status, 202);
  assert.equal(db.visitors[1].location, "Bengaluru, IN");

  const botRes = await handleCollectPost(
    makeCollectRequest(
      {
        type: "pageview",
        siteId: SITE_A,
        visitorId: "vis_bot_0001",
        pageviewId: "pv_bot_0001",
        seq: 0,
        path: "/",
      },
      { userAgent: "Googlebot/2.1 (+http://www.google.com/bot.html)" }
    ),
    { adminClient, isDev: false }
  );
  assert.equal(botRes.status, 204);

  const dntRes = await handleCollectPost(
    makeCollectRequest(
      {
        type: "pageview",
        siteId: SITE_A,
        visitorId: "vis_dnt_0001",
        pageviewId: "pv_dnt_0001",
        seq: 0,
        path: "/",
      },
      { extraHeaders: { dnt: "1" } }
    ),
    { adminClient, isDev: false }
  );
  assert.equal(dntRes.status, 204);
  assert.equal(db.visitors.length, 2);
});

test("public/t4l.js handles SPA navigation, #section changes, hidden tabs, and blocked localStorage", async () => {
  const scriptSource = fs.readFileSync(
    path.join(process.cwd(), "public", "t4l.js"),
    "utf8"
  );

  function runTrackerSim({ blockStorage = false, dnt = null, beaconSuccess = true } = {}) {
    const sentFetches = [];
    const sentBeacons = [];
    const listeners = {};
    let intervalCb = null;
    let intervalCleared = 0;

    const storageMap = new Map();
    const doc = {
      visibilityState: "visible",
      title: "Test Page",
      referrer: "https://github.com/org/repo?token=secret",
      currentScript: {
        src: "https://trace4light.vercel.app/t4l.js",
        getAttribute(attr) {
          return attr === "data-site" ? SITE_A : null;
        },
      },
      querySelector() {
        return null;
      },
      addEventListener(name, fn) {
        listeners[`doc:${name}`] = fn;
      },
    };

    const win = {
      location: {
        hostname: "app.example.com",
        href: "https://app.example.com/start?secret=123",
        pathname: "/start",
        search: "?secret=123",
        hash: "",
      },
      doNotTrack: dnt,
      history: {
        pushState(_state, _title, nextUrl) {
          const parsed = new URL(nextUrl, "https://app.example.com");
          win.location.pathname = parsed.pathname;
          win.location.search = parsed.search;
          win.location.hash = parsed.hash;
        },
        replaceState() {},
      },
      localStorage: {
        getItem(k) {
          if (blockStorage) throw new Error("SecurityError");
          return storageMap.get(k) || null;
        },
        setItem(k, v) {
          if (blockStorage) throw new Error("SecurityError");
          storageMap.set(k, v);
        },
      },
      addEventListener(name, fn) {
        listeners[`win:${name}`] = fn;
      },
    };

    const nav = {
      doNotTrack: dnt,
      sendBeacon(url, blob) {
        sentBeacons.push({ url, payload: JSON.parse(blob.text) });
        return beaconSuccess;
      },
    };

    class MockBlob {
      constructor(parts, opts) {
        this.text = parts.join("");
        this.type = opts?.type || "";
      }
    }

    const context = vm.createContext({
      window: win,
      document: doc,
      navigator: nav,
      URL,
      Blob: MockBlob,
      crypto: globalThis.crypto,
      fetch(url, opts) {
        sentFetches.push({ url, payload: JSON.parse(opts.body) });
        return Promise.resolve({ ok: true });
      },
      setInterval(fn) {
        intervalCb = fn;
        return 1;
      },
      clearInterval() {
        intervalCleared += 1;
        intervalCb = null;
      },
    });
    win.window = win;

    vm.runInContext(scriptSource, context);

    return {
      sentFetches,
      sentBeacons,
      storageMap,
      win,
      doc,
      triggerInterval: () => intervalCb && intervalCb(),
      triggerVisibility(state) {
        doc.visibilityState = state;
        listeners["doc:visibilitychange"]();
      },
      triggerHash(hash) {
        win.location.hash = hash;
        listeners["win:hashchange"]();
      },
      get intervalCleared() {
        return intervalCleared;
      },
    };
  }

  // 1. Standard flow: strips query string, tracks SPA pushState + #section, pauses & flushes on hidden
  const sim = runTrackerSim();
  assert.equal(sim.sentFetches.length, 1);
  assert.equal(sim.sentFetches[0].payload.path, "/start");
  assert.equal(sim.sentFetches[0].payload.referrer, "github.com");

  // 15s tick while visible
  sim.triggerInterval();
  assert.equal(sim.sentFetches.length, 2);
  assert.equal(sim.sentFetches[1].payload.type, "heartbeat");
  assert.equal(sim.sentFetches[1].payload.seq, 1);

  // SPA pushState flushes prior pageview via sendBeacon and sends new pageview
  sim.win.history.pushState({}, "", "/pricing?utm=abc");
  assert.equal(sim.sentBeacons.length, 1);
  assert.equal(sim.sentBeacons[0].payload.path, "/start");
  assert.equal(sim.sentFetches.length, 3);
  assert.equal(sim.sentFetches[2].payload.path, "/pricing");
  assert.equal(sim.sentFetches[2].payload.seq, 0);

  // #section hashchange sends new pageview with hash
  sim.triggerHash("#faq");
  assert.equal(sim.sentBeacons.length, 2);
  assert.equal(sim.sentFetches.length, 4);
  assert.equal(sim.sentFetches[3].payload.path, "/pricing#faq");

  // Hidden tab stops timer and flushes beacon; visible sends resumed=true
  sim.triggerVisibility("hidden");
  assert.equal(sim.sentBeacons.length, 3);
  assert.ok(sim.intervalCleared >= 1);
  sim.triggerVisibility("visible");
  assert.equal(sim.sentFetches[4].payload.resumed, true);

  // 2. Blocked localStorage must not throw and still tracks with in-memory visitor ID
  const blocked = runTrackerSim({ blockStorage: true });
  assert.equal(blocked.sentFetches.length, 1);
  assert.ok(blocked.sentFetches[0].payload.visitorId.length >= 8);

  // 3. Do Not Track sends zero requests
  const dntSim = runTrackerSim({ dnt: "1" });
  assert.equal(dntSim.sentFetches.length, 0);
  assert.equal(dntSim.sentBeacons.length, 0);

  // 4. Failed sendBeacon falls back to fetch
  const fallbackSim = runTrackerSim({ beaconSuccess: false });
  fallbackSim.triggerVisibility("hidden");
  assert.equal(fallbackSim.sentFetches.length, 2);
  assert.equal(fallbackSim.sentFetches[1].payload.type, "heartbeat");
});

test("buildTrackingSnippet and buildAgentSetupPrompt target the production origin and cover CSP & page layouts", () => {
  const snippet = buildTrackingSnippet(SITE_A, "https://trace4-light.vercel.app/");
  assert.equal(
    snippet,
    `<script defer src="https://trace4-light.vercel.app/t4l.js" data-site="${SITE_A}"></script>`
  );

  const prompt = buildAgentSetupPrompt({
    siteId: SITE_A,
    domain: "itzmekrishna.vercel.app",
    origin: "https://trace4-light.vercel.app/",
  });
  assert.ok(prompt.includes(snippet));
  assert.ok(prompt.includes("itzmekrishna.vercel.app"));
  assert.ok(prompt.includes("script-src"));
  assert.ok(prompt.includes("connect-src"));
  assert.ok(prompt.includes("https://trace4-light.vercel.app"));
  assert.ok(prompt.includes("multi-page static HTML"));
  assert.ok(prompt.includes("Next.js App Router"));
});

test("analytics timestamps and traffic buckets represent IST (UTC+05:30)", () => {
  const utcCrossingIso = "2027-01-01T19:30:00.000Z"; // 01:00 IST on Jan 2
  assert.equal(getIstDayKey(utcCrossingIso), "2027-01-02");
  assert.equal(formatIstDateTime(utcCrossingIso), "Jan 2, 01:00 IST");

  const nowIstMs = Date.parse("2027-01-02T10:00:00+05:30");
  const todaySeries = buildTrafficSeries(
    [{ startedAt: utcCrossingIso }],
    "today",
    nowIstMs
  );
  const firstBucket = todaySeries.find((b) => b.key === "00");
  assert.equal(firstBucket?.label, "00:00–02:00 IST");
  assert.equal(firstBucket?.count, 1);

  const sevenDaySeries = buildTrafficSeries(
    [{ startedAt: utcCrossingIso }],
    "7d",
    nowIstMs
  );
  const jan2Bucket = sevenDaySeries.find((b) => b.key === "2027-01-02");
  assert.equal(jan2Bucket?.count, 1);
});

test("enrichment captures Android model, OS details, ISP/Org lookup without storing IPs, and exact GPS bounds", async () => {
  // 1. User-Agent & Chromium Client Hints parsing
  const androidUa = parseUserAgent(
    "Mozilla/5.0 (Linux; Android 13; SM-G991B Build/TP1A.220624.014) AppleWebKit/537.36 Chrome/120.0.0.0 Mobile Safari/537.36"
  );
  assert.equal(androidUa.device, "Mobile");
  assert.equal(androidUa.os, "Android 13");
  assert.equal(androidUa.deviceModel, "SM-G991B");

  const redactedUa = parseUserAgent(
    "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 Chrome/124.0.0.0 Mobile Safari/537.36"
  );
  assert.equal(redactedUa.deviceModel, null);

  const iosUa = parseUserAgent(
    "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 Version/17.4 Mobile/15E148 Safari/604.1"
  );
  assert.equal(iosUa.device, "Mobile");
  assert.equal(iosUa.os, "iOS 17.4");
  assert.equal(iosUa.deviceModel, "iPhone");

  assert.deepEqual(
    resolveDeviceHints({
      deviceModel: "Pixel 8",
      platform: "Android",
      platformVersion: "14.0.0",
      architecture: "",
    }),
    { deviceModel: "Pixel 8", os: "Android 14" }
  );

  assert.deepEqual(
    resolveDeviceHints({
      deviceModel: "",
      platform: "Windows",
      platformVersion: "15.0.0",
      architecture: "x86",
    }),
    { deviceModel: null, os: "Windows 11" }
  );

  assert.deepEqual(
    resolveDeviceHints({
      deviceModel: "",
      platform: "macOS",
      platformVersion: "14.4.1",
      architecture: "arm",
    }),
    { deviceModel: null, os: "macOS 14 (Apple Silicon)" }
  );

  // 2. Transient IP -> ISP/Org resolution (private IPs ignored cleanly)
  assert.equal(
    extractPublicClientIp(new Headers({ "x-forwarded-for": "127.0.0.1, 192.168.1.5" })),
    null
  );
  assert.equal(
    extractPublicClientIp(new Headers({ "x-forwarded-for": "49.36.128.4, 10.0.0.1" })),
    "49.36.128.4"
  );
  assert.equal(
    formatIspOrg("AS55836 Reliance Jio Infocomm Limited"),
    "Reliance Jio Infocomm Limited (AS55836)"
  );

  let lookedUpUrl = "";
  const jioIsp = await lookupIpIsp(
    new Headers({ "x-forwarded-for": "49.36.128.4" }),
    {
      fetchImpl: async (url) => {
        lookedUpUrl = url;
        return {
          ok: true,
          json: async () => ({ org: "AS24560 Bharti Airtel Ltd." }),
        };
      },
      ipinfoToken: "test-token",
    }
  );
  assert.ok(lookedUpUrl.includes("49.36.128.4"));
  assert.ok(lookedUpUrl.includes("token=test-token"));
  assert.equal(jioIsp, "Bharti Airtel Ltd. (AS24560)");

  // 3. Collect handler pageview + enrich + invalid GPS rejection
  const { db, adminClient } = createMockAdmin([
    { id: SITE_A, domain: "app.example.com" },
  ]);
  const pvReq = makeCollectRequest(
    {
      type: "pageview",
      siteId: SITE_A,
      visitorId: "vis_enrich_1",
      pageviewId: "pv_enrich_1",
      seq: 0,
      path: "/home",
      screen: "393x852",
      language: "en-IN",
      timezone: "Asia/Kolkata",
    },
    {
      origin: "https://app.example.com",
      extraHeaders: { "x-forwarded-for": "49.36.128.5" },
    }
  );
  const pvRes = await handleCollectPost(pvReq, {
    adminClient,
    lookupIsp: async () => "Reliance Jio Infocomm Limited (AS55836)",
  });
  assert.equal(pvRes.status, 202);

  const badGpsRes = await handleCollectPost(
    makeCollectRequest(
      {
        type: "enrich",
        siteId: SITE_A,
        visitorId: "vis_enrich_1",
        pageviewId: "pv_enrich_1",
        path: "/home",
        gps: { lat: 120.5, lng: 72.8, accuracy: 15 },
      },
      { origin: "https://app.example.com" }
    ),
    { adminClient }
  );
  assert.equal(badGpsRes.status, 400);

  const goodEnrichRes = await handleCollectPost(
    makeCollectRequest(
      {
        type: "enrich",
        siteId: SITE_A,
        visitorId: "vis_enrich_1",
        pageviewId: "pv_enrich_1",
        path: "/home",
        deviceModel: "Pixel 8",
        platform: "Android",
        platformVersion: "14.0.0",
        gps: { lat: 19.07609, lng: 72.877426, accuracy: 18 },
      },
      { origin: "https://app.example.com" }
    ),
    { adminClient }
  );
  assert.equal(goodEnrichRes.status, 202);

  const stored = db.visitors.find((v) => v.visitor_key === "vis_enrich_1");
  assert.equal(stored.isp, "Reliance Jio Infocomm Limited (AS55836)");
  assert.equal(stored.device_model, "Pixel 8");
  assert.equal(stored.os, "Android 14");
  assert.equal(stored.screen_size, "393x852");
  assert.equal(stored.language, "en-IN");
  assert.equal(stored.timezone, "Asia/Kolkata");
  assert.equal(stored.gps_lat, 19.07609);
  assert.equal(stored.gps_lng, 72.877426);
  assert.equal(stored.gps_accuracy_m, 18);
});

test("public/t4l.js collects screen/language/timezone and sends async deviceModel + GPS enrich events", async () => {
  const scriptSource = fs.readFileSync(
    path.join(process.cwd(), "public/t4l.js"),
    "utf8"
  );
  const sentFetches = [];
  const doc = {
    visibilityState: "visible",
    title: "Enrich Test",
    referrer: "",
    currentScript: {
      src: "https://analytics.trace4light.test/t4l.js",
      getAttribute: (n) => (n === "data-site" ? SITE_A : null),
    },
    addEventListener() {},
  };
  const win = {
    location: {
      hostname: "app.example.com",
      href: "https://app.example.com/",
      pathname: "/",
      search: "",
      hash: "",
    },
    screen: { width: 412, height: 915 },
    localStorage: { getItem: () => null, setItem() {} },
    addEventListener() {},
  };
  const nav = {
    language: "en-IN",
    userAgentData: {
      getHighEntropyValues: async () => ({
        model: "SM-S918B",
        platform: "Android",
        platformVersion: "14.0.0",
        architecture: "",
      }),
    },
    geolocation: {
      getCurrentPosition(success) {
        success({
          coords: { latitude: 28.613939, longitude: 77.209021, accuracy: 22.4 },
        });
      },
    },
    sendBeacon: () => true,
  };

  const context = vm.createContext({
    window: win,
    document: doc,
    navigator: nav,
    URL,
    Intl,
    Blob: class {
      constructor(p) {
        this.text = p.join("");
      }
    },
    crypto: globalThis.crypto,
    fetch(_url, opts) {
      sentFetches.push(JSON.parse(opts.body));
      return Promise.resolve({ ok: true });
    },
    setInterval: () => 1,
    clearInterval() {},
  });
  win.window = win;

  vm.runInContext(scriptSource, context);
  await new Promise((resolve) => setTimeout(resolve, 20));

  assert.equal(sentFetches[0].type, "pageview");
  assert.equal(sentFetches[0].screen, "412x915");
  assert.equal(sentFetches[0].language, "en-IN");
  assert.ok(sentFetches[0].timezone.length > 0);

  const gpsEvent = sentFetches.find((e) => e.type === "enrich" && e.gps);
  assert.ok(gpsEvent);
  assert.equal(gpsEvent.gps.lat, 28.613939);
  assert.equal(gpsEvent.gps.lng, 77.209021);
  assert.equal(gpsEvent.gps.accuracy, 22);

  const modelEvent = sentFetches.find((e) => e.type === "enrich" && e.deviceModel);
  assert.ok(modelEvent);
  assert.equal(modelEvent.deviceModel, "SM-S918B");
  assert.equal(modelEvent.platform, "Android");
  assert.equal(modelEvent.platformVersion, "14.0.0");
});
