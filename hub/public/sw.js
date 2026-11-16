// Minimal service worker. It exists so phones treat the site as an installable app; it deliberately
// caches nothing, so the app is always the latest deployed version and signed-in data is never stored here.
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()))
// A fetch handler is required for installability; not calling respondWith leaves requests to the network.
self.addEventListener('fetch', () => {})
