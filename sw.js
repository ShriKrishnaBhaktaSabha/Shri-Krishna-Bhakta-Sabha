/* Shri Krishna Bhakta Sabha: keeps the page and pictures on the phone so repeat visits open fast.
   The page itself is always fetched fresh when there is internet (so updates appear), and the saved copy is used only when it is slow or offline. */
var V = 'skbs-v3';
var SHELL = ['./', 'index.html', 'manifest.webmanifest', 'images/logo.jpg', 'icon-192.png'];

self.addEventListener('install', function(e){
  e.waitUntil(caches.open(V).then(function(c){ return c.addAll(SHELL); }).then(function(){ return self.skipWaiting(); }));
});
self.addEventListener('activate', function(e){
  e.waitUntil(caches.keys().then(function(ks){ return Promise.all(ks.filter(function(k){ return k !== V; }).map(function(k){ return caches.delete(k); })); }).then(function(){ return self.clients.claim(); }));
});
self.addEventListener('fetch', function(e){
  var r = e.request, u = new URL(r.url);
  if(r.method !== 'GET' || u.origin !== location.origin) return;           /* never touch logins, Google or Firebase calls */
  var isPage = /(^|\/)(index\.html)?$/.test(u.pathname);                /* only the home page; admin.html, privacy.html and others are left alone */
  if(isPage){
    e.respondWith(new Promise(function(resolve){
      var done = false;
      var timer = setTimeout(function(){ caches.match('index.html').then(function(c){ if(c && !done){ done = true; resolve(c); } }); }, 2500);
      fetch(r).then(function(res){
        clearTimeout(timer);
        var copy = res.clone(); caches.open(V).then(function(c){ c.put('index.html', copy); });
        if(!done){ done = true; resolve(res); }
      }).catch(function(){
        clearTimeout(timer);
        caches.match('index.html').then(function(c){ if(!done){ done = true; resolve(c || Response.error()); } });
      });
    }));
    return;
  }
  if(/\.(jpg|png|webmanifest)$/.test(u.pathname)){                          /* pictures: saved copy first */
    e.respondWith(caches.match(r).then(function(c){
      return c || fetch(r).then(function(res){ if(res && res.ok){ var copy = res.clone(); caches.open(V).then(function(k){ k.put(r, copy); }); } return res; });   /* only good pictures are saved, never a missing one */
    }));
  }
});
