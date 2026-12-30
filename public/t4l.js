(function () {
  "use strict";

  try {
    var dnt =
      navigator.doNotTrack ||
      window.doNotTrack ||
      navigator.msDoNotTrack;
    if (dnt === "1" || dnt === "yes") {
      return;
    }

    var scriptEl =
      document.currentScript ||
      document.querySelector('script[data-site][src*="t4l.js"]');
    if (!scriptEl) {
      return;
    }

    var siteId = (scriptEl.getAttribute("data-site") || "").trim();
    if (!siteId) {
      return;
    }

    var endpoint = new URL(scriptEl.src, window.location.href).origin + "/api/collect";
    var STORAGE_KEY = "t4l_vid";
    var HEARTBEAT_MS = 15000;

    function randomId() {
      try {
        if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
          return crypto.randomUUID();
        }
        if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
          var bytes = new Uint8Array(16);
          crypto.getRandomValues(bytes);
          var hex = "";
          for (var i = 0; i < bytes.length; i += 1) {
            hex += bytes[i].toString(16).padStart(2, "0");
          }
          return hex;
        }
      } catch (_err) {
        // Fallback below if crypto is unavailable
      }
      return (
        "v" +
        Math.random().toString(36).slice(2) +
        Math.random().toString(36).slice(2)
      ).slice(0, 32);
    }

    function getVisitorId() {
      try {
        var existing = window.localStorage.getItem(STORAGE_KEY);
        if (existing && /^[a-zA-Z0-9_-]{8,64}$/.test(existing)) {
          return existing;
        }
        var created = randomId();
        window.localStorage.setItem(STORAGE_KEY, created);
        return created;
      } catch (_err) {
        return randomId();
      }
    }

    function getCurrentPath() {
      var pathname = window.location.pathname || "/";
      var hash = window.location.hash || "";
      return pathname + hash;
    }

    function getReferrerHost() {
      try {
        if (!document.referrer) {
          return "";
        }
        var refUrl = new URL(document.referrer);
        if (refUrl.hostname && refUrl.hostname !== window.location.hostname) {
          return refUrl.hostname;
        }
      } catch (_err) {
        // Ignore invalid referrer URLs
      }
      return "";
    }

    function sendFetch(payload) {
      try {
        if (typeof fetch !== "function") {
          return;
        }
        fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "text/plain;charset=UTF-8" },
          body: payload,
          keepalive: true,
          mode: "cors",
          credentials: "omit",
        }).catch(function () {});
      } catch (_err) {
        // Never break host site
      }
    }

    function sendFlush(payload) {
      try {
        if (typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
          var blob = new Blob([payload], { type: "text/plain;charset=UTF-8" });
          if (navigator.sendBeacon(endpoint, blob)) {
            return;
          }
        }
      } catch (_err) {
        // Fall through to fetch keepalive fallback
      }
      sendFetch(payload);
    }

    var visitorId = getVisitorId();
    var currentPath = "";
    var pageviewId = "";
    var seq = 0;
    var heartbeatTimer = null;
    var initialTracked = false;
    var wasHidden = false;
    var flushedForHide = false;

    function stopTimer() {
      if (heartbeatTimer !== null) {
        clearInterval(heartbeatTimer);
        heartbeatTimer = null;
      }
    }

    function sendHeartbeat(options) {
      if (!initialTracked || !pageviewId) {
        return;
      }
      var opts = options || {};
      seq += 1;
      var payload = JSON.stringify({
        type: "heartbeat",
        siteId: siteId,
        visitorId: visitorId,
        pageviewId: pageviewId,
        seq: seq,
        path: currentPath,
        resumed: Boolean(opts.resumed),
      });
      if (opts.beacon) {
        sendFlush(payload);
      } else {
        sendFetch(payload);
      }
    }

    function startTimer() {
      stopTimer();
      if (document.visibilityState !== "visible") {
        return;
      }
      heartbeatTimer = setInterval(function () {
        if (document.visibilityState === "visible") {
          sendHeartbeat({ beacon: false, resumed: false });
        }
      }, HEARTBEAT_MS);
    }

    function recordPageView(nextPath) {
      currentPath = nextPath;
      pageviewId = randomId();
      seq = 0;
      initialTracked = true;
      flushedForHide = false;

      var payload = JSON.stringify({
        type: "pageview",
        siteId: siteId,
        visitorId: visitorId,
        pageviewId: pageviewId,
        seq: 0,
        path: currentPath,
        title: (document.title || "").slice(0, 200),
        referrer: getReferrerHost(),
      });
      sendFetch(payload);
      startTimer();
    }

    function handleRouteChange() {
      try {
        var nextPath = getCurrentPath();
        if (!initialTracked) {
          if (document.visibilityState === "visible") {
            recordPageView(nextPath);
          }
          return;
        }
        if (nextPath === currentPath) {
          return;
        }
        if (document.visibilityState === "visible") {
          sendHeartbeat({ beacon: true, resumed: false });
        }
        recordPageView(nextPath);
      } catch (_err) {
        // Never break host site
      }
    }

    document.addEventListener("visibilitychange", function () {
      try {
        if (document.visibilityState === "hidden") {
          stopTimer();
          wasHidden = true;
          if (initialTracked && !flushedForHide) {
            flushedForHide = true;
            sendHeartbeat({ beacon: true, resumed: false });
          }
        } else if (document.visibilityState === "visible") {
          if (!initialTracked) {
            wasHidden = false;
            recordPageView(getCurrentPath());
            return;
          }
          if (wasHidden) {
            wasHidden = false;
            flushedForHide = false;
            sendHeartbeat({ beacon: false, resumed: true });
            startTimer();
          }
        }
      } catch (_err) {
        // Never break host site
      }
    });

    window.addEventListener("pagehide", function () {
      try {
        stopTimer();
        if (initialTracked && !flushedForHide) {
          flushedForHide = true;
          sendHeartbeat({ beacon: true, resumed: false });
        }
      } catch (_err) {
        // Never break host site
      }
    });

    try {
      var origPushState = window.history.pushState;
      if (typeof origPushState === "function") {
        window.history.pushState = function () {
          var result = origPushState.apply(this, arguments);
          handleRouteChange();
          return result;
        };
      }
      var origReplaceState = window.history.replaceState;
      if (typeof origReplaceState === "function") {
        window.history.replaceState = function () {
          var result = origReplaceState.apply(this, arguments);
          handleRouteChange();
          return result;
        };
      }
    } catch (_err) {
      // Ignore if history methods are read-only
    }

    window.addEventListener("popstate", handleRouteChange);
    window.addEventListener("hashchange", handleRouteChange);

    if (document.visibilityState !== "hidden") {
      recordPageView(getCurrentPath());
    }
  } catch (_err) {
    // Never break host site
  }
})();
