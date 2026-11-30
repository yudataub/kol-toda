// מסך בית הספר (30.11.2026): הדף עצמו נפתח גם בלי אינטרנט.
// הסטרימר בבית הספר מתנתק לפעמים מה-Wi-Fi, ואם הוא טוען את הדף באותו רגע הוא מציג "הדף לא נמצא".
// רשת קודם (עד 6 שניות), ואם אין – העותק האחרון ששמור במכשיר. Scope /screen/.
// ההגדרות, התמונות והסרטונים (מהשרת school-screen) לא עוברים כאן: הדף שומר אותם בעצמו
// (localStorage + Cache Storage "kol-screen-media-v1").
var C = "kol-screen-page-v1";
var PAGE = "/screen/";
var FONTS = /^https:\/\/fonts\.(googleapis|gstatic)\.com\//;

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(C).then(function (c) { return c.add(PAGE); }).catch(function () {}));
  self.skipWaiting();
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.map(function (k) {
      return k.indexOf("kol-screen-page-") === 0 && k !== C ? caches.delete(k) : null;
    }));
  }).then(function () { return self.clients.claim(); }));
});

function withTimeout(p, ms) {
  return new Promise(function (ok, bad) {
    var t = setTimeout(function () { bad(new Error("timeout")); }, ms);
    p.then(function (v) { clearTimeout(t); ok(v); }, function (er) { clearTimeout(t); bad(er); });
  });
}

self.addEventListener("fetch", function (e) {
  var r = e.request;
  if (r.method !== "GET") return;
  var u = new URL(r.url);

  // גופנים של גוגל: מהזיכרון אם יש, ובמקביל מתעדכנים
  if (FONTS.test(r.url)) {
    e.respondWith(caches.open(C).then(function (c) {
      return c.match(r).then(function (m) {
        var net = fetch(r).then(function (res) {
          if (res.ok || res.type === "opaque") c.put(r, res.clone());
          return res;
        });
        return m || net;
      });
    }));
    return;
  }

  if (u.origin !== location.origin || u.pathname.indexOf("/screen/") !== 0) return;

  // הדף עצמו: רשת קודם, ואם אין או שזה לוקח יותר מדי – העותק השמור
  var key = r.mode === "navigate" ? PAGE : r;
  e.respondWith(withTimeout(fetch(r, { cache: "no-store" }), 6000).then(function (res) {
    if (res.ok) { var cp = res.clone(); caches.open(C).then(function (c) { c.put(key, cp); }); }
    return res;
  }).catch(function () {
    return caches.match(key, { ignoreSearch: true }).then(function (m) {
      return m || caches.match(PAGE).then(function (h) { return h || Response.error(); });
    });
  }));
});
