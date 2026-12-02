// Exercises upgrading an open tab controlled by an older service worker.
self.addEventListener("install",event => event.waitUntil(caches.open("gym-duo-test-legacy")));
self.addEventListener("activate",event => event.waitUntil(self.clients.claim()));
self.addEventListener("fetch",() => {});
