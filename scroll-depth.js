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

/* what every bot goal says about itself (30.12.2026): article, phone or computer, system, and own=1 for our
   own checks (an automated browser, or a phone that once opened any article with ?gf_own=1; ?gf_own=0 ends it).
   Reports leave a visit with the parameter own out. */
(function () {
  if (typeof window === "undefined" || !window.document || window.__gfBot) return;
  var nav = window.navigator || {};
  var ua = nav.userAgent || "";
  var phone = /iPhone|iPod|Android.*Mobile/i.test(ua);
  var inApp = /; wv\)|YaApp|YaSearch|YandexSearch|FBAN|FBAV|Instagram|VKAndroidApp|VKClient|OKApp|MAX\//i.test(ua);
  var own = nav.webdriver === true;
  try {
    var q = /[?&]gf_own=([01])/.exec(location.search);
    if (q && q[1] === "1") localStorage.setItem("gfOwn", "1");
    if (q && q[1] === "0") localStorage.removeItem("gfOwn");
    if (localStorage.getItem("gfOwn")) own = true;
  } catch (e) {}
  var tag = document.currentScript || document.querySelector('script[src*="scroll-depth.js"][data-ym]');
  var ym = Number((tag && tag.getAttribute && tag.getAttribute("data-ym")) || 0);
  if (own && ym && typeof window.ym === "function") {
    try { window.ym(ym, "params", { own: 1 }); } catch (e) {}
  }
  window.__gfBot = {
    phone: phone,
    inApp: inApp,
    place: function (a) {
      return a.getAttribute("data-gf-place") || (/m-banner/.test(a.className) ? "bar" : "text");
    },
    params: function (more) {
      var m = /\/guides\/([^\/.]+)/.exec(location.pathname);
      var o = {
        article: m ? m[1] : location.pathname,
        device: phone ? "phone" : /iPad|Android/i.test(ua) ? "tablet" : "computer",
        os: /Android/i.test(ua) ? "Android" : /iPhone|iPad|iPod/i.test(ua) ? "iOS" : /Windows/i.test(ua) ? "Windows" : /Mac OS/i.test(ua) ? "macOS" : "other"
      };
      if (inApp) o.browser = "in-app";
      if (own) o.own = 1;
      for (var k in more) if (more[k]) o[k] = more[k];
      return o;
    }
  };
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
    if (/t\.me\/izhmukov777_bot/i.test(href)) return "blog_bot_click";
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
          var bot = window.__gfBot;
          if (goal === "blog_bot_click" && bot)
            window.ym(YM, "reachGoal", goal, bot.params({ place: bot.place(a), way: bot.phone && !bot.inApp ? "app" : "t.me" }));
          else if (place) window.ym(YM, "reachGoal", goal, { place: place });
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

  // null = every article (23.12.2026, after the pilot); a list of slugs limits it.
  var PILOT = null;
  var WAIT_MS = 1500;
  var ua = (window.navigator || {}).userAgent || "";
  if (!/iPhone|iPod|Android.*Mobile/i.test(ua)) return;
  if (/; wv\)|YaApp|YaSearch|YandexSearch|FBAN|FBAV|Instagram|VKAndroidApp|VKClient|OKApp|MAX\//i.test(ua)) return;

  var tag = document.currentScript || document.querySelector('script[src*="scroll-depth.js"][data-ym]');
  var YM = Number((tag && tag.getAttribute && tag.getAttribute("data-ym")) || 0);
  var attempt = null; // the tap that is still waiting for the app

  function goal(name) {
    try {
      if (YM && typeof window.ym === "function")
        window.ym(YM, "reachGoal", name, window.__gfBot ? window.__gfBot.params({ place: attempt && attempt.place }) : undefined);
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
    attempt.place = window.__gfBot && window.__gfBot.place(a);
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
      goal("blog_bot_app");
      stop();
    }
    function fallback() {
      if (document.hidden) return; // visibilitychange is on its way
      goal("blog_bot_fallback");
      stop();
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

/* goal blog_bot_seen (30.12.2026): a bot button stood on the screen by at least half for a second.
   Once per visit for each place (bar | top | mid | end | text) of each article. */
(function () {
  if (typeof window === "undefined" || !window.document || !window.IntersectionObserver) return;
  if (window.__gfBotSeenBound) return;
  window.__gfBotSeenBound = true;
  var tag = document.currentScript || document.querySelector('script[src*="scroll-depth.js"][data-ym]');
  var YM = Number((tag && tag.getAttribute && tag.getAttribute("data-ym")) || 0);
  var bot = window.__gfBot;
  if (!YM || !bot) return;
  var sent = {};
  function seen(a) {
    var place = bot.place(a);
    var key = "gfSeen:" + bot.params({}).article + ":" + place;
    try { if (sessionStorage.getItem(key)) return; } catch (e) {}
    // the desktop page of a phone answers with an empty ym while the browser goes to /m/: not a real counter
    if (sent[key] || typeof window.ym !== "function" || /^function\s*\(\)\s*\{\s*\}$/.test(String(window.ym))) return;
    sent[key] = 1;
    try { sessionStorage.setItem(key, "1"); } catch (e) {}
    try { window.ym(YM, "reachGoal", "blog_bot_seen", bot.params({ place: place })); } catch (e) {}
  }
  var io = new IntersectionObserver(function (list) {
    list.forEach(function (x) {
      var a = x.target;
      clearTimeout(a.__gfSeenT);
      if (x.intersectionRatio >= 0.5) arm(a);
      a.__gfSeenIn = x.intersectionRatio >= 0.5;
    });
  }, { threshold: [0, 0.5] });
  function arm(a) {
    clearTimeout(a.__gfSeenT);
    a.__gfSeenT = setTimeout(function () { if (!document.hidden) seen(a); }, 1000);
  }
  document.addEventListener("visibilitychange", function () {
    document.querySelectorAll('a[href*="t.me/izhmukov777_bot"]').forEach(function (a) {
      if (document.hidden) clearTimeout(a.__gfSeenT);
      else if (a.__gfSeenIn) arm(a);
    });
  });
  function scan() {
    document.querySelectorAll('a[href*="t.me/izhmukov777_bot"]').forEach(function (a) {
      if (!a.__gfSeenOn) { a.__gfSeenOn = 1; io.observe(a); }
    });
  }
  // the page of the catalogue draws its links after load
  scan();
  document.addEventListener("DOMContentLoaded", scan);
  [1500, 4000].forEach(function (t) { setTimeout(scan, t); });
})();
