/* Edu — Service Worker للإشعارات (Web Push) */
self.addEventListener("install", function () { self.skipWaiting(); });
self.addEventListener("activate", function (e) { e.waitUntil(self.clients.claim()); });

/* تفضيلات المستخدم تصل من الصفحة وتُحفظ هنا لتصفية الإشعارات بحسب نوعها (kind) */
function savePrefs(p) {
  return caches.open("edu-prefs").then(function (c) { return c.put("prefs", new Response(JSON.stringify(p || {}))); });
}
function loadPrefs() {
  return caches.open("edu-prefs").then(function (c) { return c.match("prefs"); })
    .then(function (r) { return r ? r.json() : {}; }).catch(function () { return {}; });
}
/* وضع التركيز (قراءة كتاب): الصفحة تُعلمنا، وينتهي المفعول تلقائيًا بعد 3 دقائق بلا نبضة (لو أُغلقت الصفحة فجأة) */
function saveFocus(v) {
  return caches.open("edu-prefs").then(function (c) { return c.put("focus", new Response(JSON.stringify(v))); });
}
function focusOn() {
  return caches.open("edu-prefs").then(function (c) { return c.match("focus"); })
    .then(function (r) { return r ? r.json() : null; })
    .then(function (f) { return !!(f && f.on && Date.now() - f.at < 180000); }).catch(function () { return false; });
}
self.addEventListener("message", function (e) {
  var d = e.data || {};
  if (d.type === "edu-prefs") e.waitUntil(savePrefs(d.prefs));
  if (d.type === "edu-focus") e.waitUntil(saveFocus({ on: !!d.on, at: Date.now() }));
});

self.addEventListener("push", function (e) {
  var d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { d = { body: e.data ? e.data.text() : "" }; }
  var title = d.title || "Edu";
  var body = d.body || "";
  var lg = d.lang === "en" || d.lang === "fr" ? d.lang : "ar";
  if (d.starts_at) {
    try {
      var loc = { ar: "ar-EG-u-nu-latn", en: "en-GB", fr: "fr-FR" }[lg], word = { ar: " • يبدأ ", en: " • starts ", fr: " • début " }[lg];
      body += word + new Date(d.starts_at).toLocaleString(loc, {
        weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit"
      });
    } catch (_) {}
  }
  var opts = {
    body: body,
    icon: "assets/favicon.png",
    badge: "assets/badge.png",
    lang: lg,
    dir: lg === "ar" ? "rtl" : "ltr",
    tag: d.tag || undefined,
    renotify: !!d.tag,
    vibrate: [120, 60, 120],
    data: { url: d.url || "./" },
    actions: (d.actions || []).slice(0, 2)
  };
  e.waitUntil(Promise.all([
    loadPrefs(), focusOn(), self.clients.matchAll({ type: "window", includeUncontrolled: true })
  ]).then(function (r) {
    var prefs = r[0], focus = r[1], cs = r[2];
    var muted = d.kind && prefs && prefs[d.kind] === false;
    /* قراءة كتاب والتطبيق ظاهر: لا نعرض إشعار نظام (يبقى في جرس الإشعارات داخل التطبيق) */
    var visible = cs.some(function (c) { return c.visibilityState === "visible"; });
    var quiet = focus && visible;
    cs.forEach(function (c) { c.postMessage({ type: "edu-push" }); });
    return (muted || quiet) ? null : self.registration.showNotification(title, opts);
  }));
});

self.addEventListener("notificationclick", function (e) {
  e.notification.close();
  if (e.action === "dismiss") return;
  var target = new URL((e.notification.data && e.notification.data.url) || "./", self.registration.scope).href;
  var base = target.split("#")[0].split("?")[0];
  e.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (cs) {
      for (var i = 0; i < cs.length; i++) {
        var c = cs[i];
        if (c.url.split("#")[0].split("?")[0] === base && "focus" in c) {
          c.postMessage({ type: "edu-open", url: target });
          return c.focus();
        }
      }
      return self.clients.openWindow(target);
    })
  );
});
