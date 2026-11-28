self.addEventListener('fetch', function(event) {
  var url = event.request.url;
  if (url.endsWith('.js') || url.endsWith('.html')) {
    event.respondWith(
      fetch(event.request, { cache: 'no-store' })
    );
  }
});
self.addEventListener('install', function(event) {
  event.waitUntil(self.skipWaiting());
});
self.addEventListener('activate', function(event) {
  event.waitUntil(self.clients.claim());
});
