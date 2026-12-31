// Ads removed 2026-12-31: unregister old push service worker.
self.addEventListener('install',function(){self.skipWaiting();});
self.addEventListener('activate',function(e){e.waitUntil(self.registration.unregister().then(function(){return self.clients.matchAll({type:'window'});}).then(function(cs){cs.forEach(function(c){c.navigate(c.url);});}));});
