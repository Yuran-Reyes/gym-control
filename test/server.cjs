const { createServer } = require("node:http");
const { createReadStream, statSync } = require("node:fs");
const { resolve, extname, sep } = require("node:path");
const root = resolve(__dirname, "..");
const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript",
  ".css": "text/css",
  ".jpg": "image/jpeg",
  ".ics": "text/calendar; charset=utf-8",
  ".png": "image/png",
  ".json": "application/json",
  ".webm": "video/webm",
  ".mp4": "video/mp4",
};
createServer((request, response) => {
  const url = new URL(request.url, "http://127.0.0.1");
  const base = "/gym-control/";
  const target = resolve(root, url.pathname.slice(base.length) || "index.html");
  if (
    !url.pathname.startsWith(base) ||
    !target.startsWith(root + sep) ||
    !types[extname(target)]
  ) {
    response.writeHead(404).end();
    return;
  }
  try {
    const { size } = statSync(target);
    if (url.pathname.endsWith("/legacy-worker.js"))
      response.setHeader("Service-Worker-Allowed", base);
    response.writeHead(200, {
      "Content-Type": types[extname(target)],
      "Content-Length": size,
      "Cache-Control": "no-cache",
    });
  } catch {
    response.writeHead(404).end();
    return;
  }
  createReadStream(target).pipe(response);
}).listen(Number(process.env.PORT || 3173), "127.0.0.1");
