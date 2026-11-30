// Minimal service worker so browsers offer "Install app" / "Add to Home Screen".
// It does not cache anything: the app always talks to the live server.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', () => {});
