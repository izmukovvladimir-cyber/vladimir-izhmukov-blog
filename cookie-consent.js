/* Cookie consent banner: Yandex.Metrika runs only after an explicit "yes".
   Metrika scripts are shipped inert (type="text/plain" data-cookie-consent) by apply.py. */
(function () {
  'use strict';
  if (window.__cookieConsent) return;
  window.__cookieConsent = true;

  var KEY = 'cookie-consent';
  var TEXT_VERSION = '1';                       // bump when the consent text changes
  var TTL = 365 * 24 * 3600 * 1000;             // "one year or until withdrawn"
  var INERT = 'script[type="text/plain"][data-cookie-consent]';
  var activated = false, box = null, timer = null, opener = null, buffer = [];

  function read() {
    try {
      var c = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (c && c.version === TEXT_VERSION && (c.choice === 'yes' || c.choice === 'no') &&
          Date.now() - Date.parse(c.date) < TTL) return c.choice;
    } catch (e) {}
    return null;
  }
  function save(v) {
    state = v;
    try { localStorage.setItem(KEY, JSON.stringify({ choice: v, date: new Date().toISOString(), version: TEXT_VERSION })); } catch (e) {}
  }
  var state = read();

  // Stub so that goal calls never throw. Calls are kept only if consent is already given.
  function stub() { if (state === 'yes' && !activated) buffer.push(arguments); }
  stub.__cc = true;
  if (typeof window.ym !== 'function') window.ym = stub;

  // The mobile redirect passes the original referrer with a 120 s freshness window;
  // the visitor may answer later than that, so remember freshness as of page load.
  var freshRef = false;
  try {
    var o = JSON.parse(sessionStorage.getItem('gfmr_ref') || 'null');
    freshRef = !!o && o.u === location.pathname && Date.now() - o.t >= 0 && Date.now() - o.t < 120000;
  } catch (e) {}

  function purge() {
    var names = document.cookie.split(';').map(function (s) { return s.split('=')[0].trim(); })
      .filter(function (n) { return n.indexOf('_ym') === 0; });
    var parts = location.hostname.split('.'), domains = [''];
    for (var i = 0; i < parts.length - 1; i++) {
      var d = parts.slice(i).join('.');
      domains.push(d, '.' + d);
    }
    names.forEach(function (n) {
      domains.forEach(function (d) {
        document.cookie = n + '=; Max-Age=0; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/' + (d ? '; domain=' + d : '');
      });
    });
    ['localStorage', 'sessionStorage'].forEach(function (s) {
      try {
        var st = window[s];
        Object.keys(st).forEach(function (k) { if (k.indexOf('_ym') === 0) st.removeItem(k); });
      } catch (e) {}
    });
  }

  function activate() {
    if (activated) return;
    activated = true;
    if (window.ym && window.ym.__cc) window.ym = undefined;
    if (freshRef) {
      try {
        var o = JSON.parse(sessionStorage.getItem('gfmr_ref') || 'null');
        if (o) { o.t = Date.now(); sessionStorage.setItem('gfmr_ref', JSON.stringify(o)); }
      } catch (e) {}
    }
    Array.prototype.forEach.call(document.querySelectorAll(INERT), function (old) {
      var s = document.createElement('script');
      Array.prototype.forEach.call(old.attributes, function (a) {
        if (a.name !== 'type' && a.name !== 'data-cookie-consent') s.setAttribute(a.name, a.value);
      });
      s.text = old.textContent;
      s.setAttribute('data-cookie-consent-run', '');
      old.parentNode.replaceChild(s, old);
    });
    if (typeof window.ym !== 'function') window.ym = stub;
    else buffer.splice(0).forEach(function (a) { window.ym.apply(window, a); });
  }

  function revoke() {
    var ids = {};
    Array.prototype.forEach.call(document.querySelectorAll('script[data-cookie-consent-run]'), function (s) {
      var m = s.textContent.match(/ym\(\s*(\d+)/);
      if (m) ids[m[1]] = 1;
    });
    Object.keys(ids).forEach(function (id) {
      try { window.ym(Number(id), 'destruct'); } catch (e) {}
    });
    window.ym = stub;
    purge();
    location.reload();
  }

  function choose(v) {
    save(v);
    close();
    if (v === 'yes') activate();
    else if (activated) revoke();
    else purge();
  }

  var CSS = '#cc-box{position:fixed;left:8px;bottom:8px;z-index:2147483000;box-sizing:border-box;width:420px;max-width:calc(100vw - 16px);' +
    'background:#16180f;color:#f5f5f0;border:1px solid rgba(255,255,255,.22);border-radius:14px;padding:12px 14px;' +
    'box-shadow:0 8px 28px rgba(0,0,0,.35);font:400 13px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;text-align:left}' +
    '#cc-box p{margin:0 0 10px;padding:0;font:inherit;color:inherit}' +
    '#cc-box a{color:#bff03a;text-decoration:underline}' +
    '#cc-box .cc-btns{display:grid;grid-template-columns:1fr 1fr;gap:8px}' +
    '#cc-box button{box-sizing:border-box;width:100%;min-height:42px;margin:0;padding:8px 10px;cursor:pointer;border-radius:999px;' +
    'border:1.5px solid #f5f5f0;background:transparent;color:#f5f5f0;font:600 14px/1.2 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}' +
    '#cc-box button:hover{background:rgba(255,255,255,.12)}' +
    '#cc-box a:focus-visible,#cc-box button:focus-visible,[data-cookie-settings]:focus-visible{outline:3px solid #bff03a;outline-offset:2px}' +
    '.cc-foot{text-align:center;padding:14px 12px;font-size:13px;line-height:1.5}' +
    '[data-cookie-settings]{color:inherit;text-decoration:underline;cursor:pointer}';

  // Bot, payment and main call-to-action buttons the banner must not cover.
  var CTA = '[data-prodamus],[data-izh-cta],a.hd-btn,a.cta-btn,a.cta,.cta a,a.btn,a.t-btn,.sticky a,#izh-sticky a';

  function isTarget(a) {
    return a.matches(CTA) || /t\.me\/\w*bot\b/i.test(a.getAttribute('href') || '');
  }

  // The part of the page the visitor really sees: differs from the layout viewport
  // when a page is wider than the phone screen or is pinch-zoomed.
  function screenArea() {
    var v = window.visualViewport;
    return v ? { x: v.offsetLeft, y: v.offsetTop, w: v.width, h: v.height } : { x: 0, y: 0, w: innerWidth, h: innerHeight };
  }

  function targets() {
    return Array.prototype.filter.call(document.querySelectorAll('a[href],[data-prodamus]'), isTarget)
      .map(function (a) { return getComputedStyle(a).visibility === 'hidden' ? null : a.getBoundingClientRect(); })
      .filter(function (r) { return r && r.width > 0 && r.height > 0; });
  }

  // Keep the banner off the buttons: bottom of the screen, above a button, or top.
  function place() {
    if (!box) return;
    var area = screenArea();
    // Desktop: narrow enough to stay inside the left column and off the article title.
    box.style.width = Math.min(area.w >= 1000 ? 312 : 420, area.w - 16) + 'px';
    box.style.left = (area.x + 8) + 'px';
    box.style.bottom = 'auto';
    var rects = targets(), h = box.offsetHeight, left = area.x + 8, right = left + box.offsetWidth;
    var low = area.y + area.h - h - 8, high = area.y + 8;
    function overlap(top) {
      return rects.reduce(function (sum, r) {
        var w = Math.min(right, r.right) - Math.max(left, r.left);
        var v = Math.min(top + h, r.bottom) - Math.max(top, r.top);
        return sum + (w > 0 && v > 0 ? w * v : 0);
      }, 0);
    }
    var tops = [low];
    rects.forEach(function (r) {
      [r.top - h - 8, r.bottom + 8].forEach(function (t) { if (t >= high && t <= low) tops.push(t); });
    });
    tops.sort(function (a, b) { return b - a; });      // prefer the lowest free spot
    tops.push(high);
    var best = tops[0], score = overlap(tops[0]);
    for (var i = 1; i < tops.length && score > 0; i++) {
      var s = overlap(tops[i]);
      if (s < score) { best = tops[i]; score = s; }
    }
    box.style.top = best + 'px';
  }

  function open(fromLink) {
    if (box) { box.focus(); return; }
    box = document.createElement('div');
    box.id = 'cc-box';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'false');
    box.setAttribute('aria-label', 'Согласие на файлы cookie');
    box.setAttribute('aria-describedby', 'cc-text');
    box.tabIndex = -1;
    box.innerHTML = '<p id="cc-text">Сайт считает посещения через Яндекс.Метрику и использует файлы cookie. Подробнее в ' +
      '<a href="/cookie-consent/">согласии</a> и <a href="/policy/">политике</a>.</p>' +
      '<div class="cc-btns"><button type="button" data-cc="yes">Хорошо</button><button type="button" data-cc="no">Не считать</button></div>';
    box.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-cc]');
      if (b) { e.stopPropagation(); choose(b.getAttribute('data-cc')); }
    });
    box.addEventListener('keydown', function (e) { if (e.key === 'Escape' && state) close(); });
    document.body.insertBefore(box, document.body.firstChild);
    place();
    timer = setInterval(place, 300);
    addEventListener('scroll', place, { passive: true });
    addEventListener('resize', place);
    if (window.visualViewport) {
      visualViewport.addEventListener('resize', place);
      visualViewport.addEventListener('scroll', place);
    }
    if (fromLink) box.focus();
  }

  function close() {
    if (!box) return;
    clearInterval(timer);
    removeEventListener('scroll', place);
    removeEventListener('resize', place);
    if (window.visualViewport) {
      visualViewport.removeEventListener('resize', place);
      visualViewport.removeEventListener('scroll', place);
    }
    box.remove();
    box = null;
    if (opener && opener.isConnected) opener.focus({ preventScroll: true });
    opener = null;
  }

  // React pages re-render the footer and drop the static link; put it back.
  function ensureLink() {
    var footers = document.querySelectorAll('footer,.m-footer');
    var footer = footers[footers.length - 1];
    var link = document.querySelector('[data-cookie-settings]');
    var loose = link && link.parentNode.classList.contains('cc-foot') && link.parentNode.parentNode === document.body;
    if (link && !(loose && footer)) return;
    if (loose) link.parentNode.remove();
    var wrap = document.createElement('div');
    wrap.className = 'cc-foot';
    wrap.innerHTML = '<a href="#cookie-settings" data-cookie-settings>Настройки cookie</a>';
    (footer || document.body).appendChild(wrap);
  }

  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('[data-cookie-settings]');
    if (!a) return;
    e.preventDefault();
    opener = a;
    open(true);
  }, true);

  addEventListener('storage', function (e) {
    if (e.key !== KEY) return;
    state = read();
    if (state === 'no' && activated) revoke();
    else if (state) { close(); if (state === 'yes') activate(); }
  });

  // A page restored by the Back button keeps its old state: re-read the choice made elsewhere.
  addEventListener('pageshow', function (e) {
    if (!e.persisted) return;
    state = read();
    if (activated && state !== 'yes') revoke();
    else if (state) { close(); if (state === 'yes') activate(); }
  });

  function ready() {
    var style = document.createElement('style');
    style.textContent = CSS;
    document.head.appendChild(style);
    if (state === 'yes') activate();
    else if (state === 'no') purge();
    else open(false);
    var pending = null;
    function later() { if (!pending) pending = setTimeout(function () { pending = null; ensureLink(); }, 200); }
    new MutationObserver(later).observe(document.documentElement, { childList: true, subtree: true });
    later();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready);
  else ready();
})();
