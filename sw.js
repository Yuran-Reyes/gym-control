importScripts("./media.js");
const CACHE = "gym-duo-v32-tecnica-pierna";
const SHELL = [
  "./",
  "./index.html",
  "./style.css",
  "./core.js",
  "./data.js",
  "./nutrition.js",
  "./app.js",
  "./sync.js",
  "./start.js",
  "./classes.js",
  "./media.js",
  "./manifest.json",
  ...["avena", "pinto", "pollo", "carne", "ensalada", "atun"].map(
    (id) => `./assets/food/${id}.jpg`,
  ),
  "./assets/ali-dashboard.jpg",
  "./assets/icons/192.png",
  "./assets/icons/512.png",
  ...Object.keys(MEDIA).flatMap((id) => [
    `./assets/demo/${id}.jpg`,
    `./assets/demo/${id}.webm`,
    `./assets/demo/${id}.mp4`,
  ]),
];
const urls = new Set(
  SHELL.map((path) => new URL(path, self.registration.scope).href),
);
const videoContent = async (request, response) => {
  const bytes = await response.arrayBuffer();
  const size = bytes.byteLength;
  const match = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get("range"));
  const start = match?.[1]
    ? Number(match[1])
    : Math.max(0, size - Number(match?.[2]));
  const end =
    match?.[1] && match[2] ? Math.min(size - 1, Number(match[2])) : size - 1;
  if (!match || (!match[1] && !match[2]) || !(start <= end && start < size)) {
    return new Response(null, {
      status: 416,
      headers: { "Content-Range": `bytes */${size}` },
    });
  }
  return new Response(bytes.slice(start, end + 1), {
    status: 206,
    headers: {
      "Content-Type": request.url.endsWith(".mp4") ? "video/mp4" : "video/webm",
      "Content-Range": `bytes ${start}-${end}/${size}`,
      "Content-Length": String(end - start + 1),
      "Accept-Ranges": "bytes",
    },
  });
};
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) =>
        cache.addAll(
          SHELL.map(
            (path) =>
              new Request(new URL(path, self.registration.scope), {
                cache: "reload",
              }),
          ),
        ),
      )
      .then(() => self.skipWaiting()),
  );
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith("gym-duo-") && key !== CACHE)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});
self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET" || !urls.has(request.url)) return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      const cached = await cache.match(request.url);
      if (!cached) return fetch(request);
      if (/\.(webm|mp4)$/.test(request.url) && request.headers.has("range"))
        return videoContent(request, cached);
      return cached;
    })(),
  );
});
