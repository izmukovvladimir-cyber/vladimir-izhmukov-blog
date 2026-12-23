/* read-through tracker — guide/article pages only.
   Fires scroll-depth milestones (25/50/75/100%) ONCE per page load into:
     • Yandex.Metrika: reachGoal scroll_N, plus at 75% reachGoal read75 («дочитал»)
       and notBounce — the pair that fixes the single-page «время на странице = 0»
       / bounce problem.
     • GA4 (only when the brand configures a GA4 stream): scroll_depth event with
       percent_scrolled + content_group.
   The Metrika counter id is NOT hardcoded: it rides in on the injecting tag as
   data-ym (build-seo.mjs writes brand.analytics.metrika there). A hardcoded id
   silently misses when the brand's counter changes — calls to a counter that was
   never init'ed on the page are swallowed by Metrika, so the whole read-through
   measurement dies without a single error. No id → the Metrika branch is a no-op.
   content_group (article|guide) comes from <body data-content-group>.
   No bundler — plain browser JS. Guarded so it is a no-op during prerender
   (Playwright snapshot has no ym/gtag and this script is injected post-snapshot). */
(function () {
  if (typeof window === "undefined" || !window.document) return;
  if (window.__gfScrollBound) return; // survive a React re-mount on the same doc
  window.__gfScrollBound = true;

  // currentScript is the tag being executed (valid for a classic defer script);
  // the querySelector fallback covers a dynamically inserted/async copy, where
  // currentScript is null.
  function counterId() {
    var tag = document.currentScript;
    var raw = tag && tag.getAttribute ? tag.getAttribute("data-ym") : null;
    if (!raw) {
      var found = document.querySelector("script[data-ym]");
      raw = found ? found.getAttribute("data-ym") : null;
    }
    if (!raw || !/^\d+$/.test(raw)) return 0;
    return parseInt(raw, 10);
  }

  var YM = counterId();
  var marks = [25, 50, 75, 100];
  var fired = {};
  var cg =
    (document.body && document.body.dataset && document.body.dataset.contentGroup) || "";

  // tell GA4 the content group (article vs guide) for events on this page
  try {
    if (typeof window.gtag === "function" && cg) window.gtag("set", { content_group: cg });
  } catch (e) {}

  function pct() {
    var d = document.documentElement;
    var b = document.body || {};
    var top = window.pageYOffset || d.scrollTop || b.scrollTop || 0;
    var docH = Math.max(d.scrollHeight, b.scrollHeight || 0, d.offsetHeight, b.offsetHeight || 0);
    var winH = window.innerHeight || d.clientHeight || 0;
    // read DEPTH = how far down the page the BOTTOM of the viewport has reached
    // (GA4-style, not scrollbar progress). Short page (docH<=winH) → 100%.
    if (docH <= winH) return 100;
    return Math.min(100, Math.round(((top + winH) / docH) * 100));
  }

  function check() {
    var p = pct();
    for (var i = 0; i < marks.length; i++) {
      var m = marks[i];
      if (p >= m && !fired[m]) {
        fired[m] = true;
        try {
          if (YM && typeof window.ym === "function") {
            window.ym(YM, "reachGoal", "scroll_" + m);
            if (m === 75) {
              window.ym(YM, "reachGoal", "read75");
              window.ym(YM, "notBounce");
            }
          }
        } catch (e) {}
        try {
          if (typeof window.gtag === "function") {
            window.gtag("event", "scroll_depth", {
              percent_scrolled: m,
              page_path: location.pathname,
              content_group: cg || undefined,
            });
          }
        } catch (e) {}
      }
    }
  }

  var t = null;
  function onScroll() {
    if (t) return;
    t = setTimeout(function () {
      t = null;
      check();
    }, 150);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  // initial pass: short pages may already be at 100% on load
  if (document.readyState === "interactive" || document.readyState === "complete") check();
  else document.addEventListener("DOMContentLoaded", check);
})();

/* outbound-click tracker — same pages, same counter (read from data-ym).
   Fires ONCE per click into Yandex.Metrika:
     • blog_bot_click    — a link into the Telegram bot (t.me/izhmukov777_bot)
     • blog_tarify_click — a link to the pricing page or to any funnel landing
   Goals 612273915 / 612273916 on counter 110633946, created 2026-09-12.
   Delegated on document so it also covers links rendered after load. */
(function () {
  if (typeof window === "undefined" || !window.document) return;
  if (window.__gfOutboundBound) return;
  window.__gfOutboundBound = true;

  function counterId() {
    var tag =
      document.currentScript ||
      document.querySelector('script[src*="scroll-depth.js"][data-ym]');
    var id = tag && tag.getAttribute ? tag.getAttribute("data-ym") : null;
    return id ? Number(id) : 0;
  }
  var YM = counterId();

  function goalFor(href) {
    if (!href) return null;
    if (/izhmukov777_bot|t\.me\//i.test(href)) return "blog_bot_click";
    if (/\/tarify\/|\/reels-chatgpt\/|\/nabor-start\/|\/guide-/i.test(href))
      return "blog_tarify_click";
    return null;
  }

  document.addEventListener(
    "click",
    function (e) {
      try {
        var el = e.target;
        if (!el || !el.closest) return;
        var a = el.closest("a[href]");
        if (!a) return;
        var goal = goalFor(a.getAttribute("href") || a.href || "");
        if (!goal) return;
        // Bot CTAs placed by gf-app.jsx (#1803) carry data-gf-place=top|mid|end.
        var place = a.getAttribute("data-gf-place");
        if (typeof window.ym === "function" && YM) {
          if (place) window.ym(YM, "reachGoal", goal, { place: place });
          else window.ym(YM, "reachGoal", goal);
        }
        if (typeof window.gtag === "function")
          window.gtag("event", goal, { page_path: location.pathname });
      } catch (err) {}
    },
    true
  );
})();

/* phones: open the bot in the Telegram app on the first tap (jarvis 23.12.2026).
   A t.me page that does not load leaves the person without the bot although the
   app works, so the tap goes to tg://resolve and, if nothing opened in 1.5 s,
   to the same t.me link as before. The href is never changed: crawlers, the
   counter and blog-funnel-daily read it.
   Goals: blog_bot_app (the page was left for the app), blog_bot_fallback.
   In-app browsers (Yandex app, VK, Instagram: a WebView may replace the page
   with an error on tg://, and then no fallback can run) keep the plain link
   until it is checked on a real phone. */
(function () {
  if (typeof window === "undefined" || !window.document) return;
  if (window.__gfBotAppBound) return;
  window.__gfBotAppBound = true;

  // The pilot. null = every article.
  var PILOT = ["chto-takoe-rils", "promty-dlya-neyrosetey", "karusel-v-telegram"];
  var WAIT_MS = 1500;
  var ua = navigator.userAgent || "";
  if (!/iPhone|iPod|Android.*Mobile/i.test(ua)) return;
  if (/; wv\)|YaApp|YaSearch|YandexSearch|FBAN|FBAV|Instagram|VKAndroidApp|VKClient|OKApp|MAX\//i.test(ua)) return;

  var tag = document.currentScript || document.querySelector('script[src*="scroll-depth.js"][data-ym]');
  var YM = Number((tag && tag.getAttribute && tag.getAttribute("data-ym")) || 0);
  var attempt = null; // the tap that is still waiting for the app

  function goal(name) {
    try {
      if (YM && typeof window.ym === "function") window.ym(YM, "reachGoal", name);
    } catch (e) {}
  }

  // window, bubble phase: after gf-app.jsx has put the final ?start= into the href
  window.addEventListener("click", function (e) {
    var a = e.target && e.target.closest && e.target.closest("a[href]");
    if (!a || e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    var m = /\/guides\/([^\/.]+)/.exec(location.pathname);
    if (!m || (PILOT && PILOT.indexOf(m[1]) < 0)) return;
    var web = a.href;
    var link = /^https:\/\/t\.me\/(izhmukov777_bot)\?start=([A-Za-z0-9_-]{1,64})$/.exec(web);
    if (!link) return;
    e.preventDefault();
    if (attempt) {
      if (attempt.web === web && !attempt.blurred) return; // double tap
      attempt.stop(); // another link, or a new tap after a dialog: the last tap wins
    }
    attempt = open(web, "tg://resolve?domain=" + link[1] + "&start=" + link[2]);
  });

  function open(web, app) {
    var self = { web: web, blurred: false, stop: stop };
    var timer = setTimeout(fallback, WAIT_MS);
    function stop() {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", gone);
      window.removeEventListener("pagehide", gone);
      window.removeEventListener("blur", blur);
      window.removeEventListener("focus", focus);
      if (attempt === self) attempt = null;
    }
    function gone(ev) {
      if (ev.type === "visibilitychange" && !document.hidden) return;
      stop();
      goal("blog_bot_app");
    }
    function fallback() {
      if (document.hidden) return; // visibilitychange is on its way
      stop();
      goal("blog_bot_fallback");
      location.href = web;
    }
    // the system asks which app to open: wait for the answer, count nothing yet
    function blur() { self.blurred = true; clearTimeout(timer); }
    function focus() { if (self.blurred) { clearTimeout(timer); timer = setTimeout(fallback, 500); } }
    document.addEventListener("visibilitychange", gone);
    window.addEventListener("pagehide", gone);
    window.addEventListener("blur", blur);
    window.addEventListener("focus", focus);
    location.href = app;
    return self;
  }
})();
