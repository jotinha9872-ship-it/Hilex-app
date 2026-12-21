self.addEventListener('fetch',function(e){if(e.request.mode!=='navigate'||new URL(e.request.url).pathname!=='/')return;
e.respondWith(fetch(e.request).then(function(r){var c=r.clone();if(r.ok)caches.open('h1').then(function(k){k.put('/',c)});return r}).catch(function(){return caches.match('/')}))});
