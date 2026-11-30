// פניני הפרשה - האפליקציה: הדפים נטענים קודם מהרשת (תמיד הגרסה החדשה), ובלי רשת - מהעותק האחרון שנשמר.
var V = 'pninei-app-v1';
var OFFLINE = '<!doctype html><html lang="he" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
  '<title>אין חיבור</title><body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#123A66;color:#fff;font-family:system-ui,sans-serif;text-align:center">' +
  '<div style="padding:24px"><div style="font-size:64px">📡</div><h1 style="font-size:26px">אין חיבור לאינטרנט</h1>' +
  '<p style="font-size:18px;opacity:.85">בודקים את החיבור ומנסים שוב.</p>' +
  '<button onclick="location.reload()" style="font:700 20px system-ui;padding:14px 34px;border:0;border-radius:14px;background:#F2C14E;color:#12283D">לנסות שוב</button></div></body></html>';
self.addEventListener('install', function(e){
  self.skipWaiting();
  e.waitUntil(caches.open(V).then(function(c){ return c.addAll(['app/', 'app/manifest.json']).catch(function(){}); }));
});
self.addEventListener('activate', function(e){
  e.waitUntil(caches.keys().then(function(ks){
    return Promise.all(ks.filter(function(k){ return k.indexOf('pninei-app-') === 0 && k !== V; }).map(function(k){ return caches.delete(k); }));
  }).then(function(){ return self.clients.claim(); }));
});
self.addEventListener('fetch', function(e){
  var r = e.request;
  if (r.method !== 'GET') return;
  var u = new URL(r.url);
  var mine = u.origin === location.origin && u.pathname.indexOf('/pninei/') === 0 && !/\.apk$/.test(u.pathname);
  var font = u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com';
  if (!mine && !font) return;
  e.respondWith(new Promise(function(done){
    var settled = false, timer = null;
    function fromCache(orElse){
      return caches.match(r, {ignoreSearch: r.mode === 'navigate'}).then(function(hit){ return hit || orElse(); });
    }
    function offline(){
      return r.mode === 'navigate' ? new Response(OFFLINE, {headers: {'Content-Type': 'text/html; charset=utf-8'}}) : Response.error();
    }
    // רשת איטית מאוד: אחרי 6 שניות מציגים את העותק השמור (אם יש), והרשת ממשיכה ברקע ומעדכנת אותו
    timer = setTimeout(function(){
      caches.match(r, {ignoreSearch: r.mode === 'navigate'}).then(function(hit){ if (hit && !settled) { settled = true; done(hit); } });
    }, 6000);
    fetch(r).then(function(res){
      clearTimeout(timer);
      if (res && res.ok) {
        var copy = res.clone();
        caches.open(V).then(function(c){ c.put(r, copy); });
      }
      if (!settled) { settled = true; done(res); }
    }).catch(function(){
      clearTimeout(timer);
      if (settled) return;
      fromCache(offline).then(function(x){ settled = true; done(x); });
    });
  }));
});
