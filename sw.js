const prefix = "tempo-languages-" + self.registration.scope + "-",
  version = prefix + "2";
const files = [
  "./",
  "index.html",
  "style.css",
  "app.js",
  "course.js",
  "lex-en.js",
  "lex-de.js",
  "vocabulary.js",
  "lake.webp",
  "icon.svg",
  "icon192.png",
  "icon512.png",
  "app.webmanifest",
  ...["en", "de"].flatMap((l) =>
    Array.from(
      { length: l === "en" ? 60 : 36 },
      (_, i) => "audio/" + l + i + ".mp3",
    ),
  ),
];
self.addEventListener("install", (e) =>
  e.waitUntil(
    caches
      .open(version)
      .then((c) =>
        c.addAll(
          files.map(
            (path) =>
              new Request(new URL(path, self.registration.scope), {
                cache: "reload",
              }),
          ),
        ),
      )
      .then(() => self.skipWaiting()),
  ),
);
self.addEventListener("activate", (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith(prefix) && k !== version)
            .map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  ),
);
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || !req.url.startsWith(self.registration.scope))
    return;
  e.respondWith(
    (async () => {
      const cache = await caches.open(version),
        r = await cache.match(req, { ignoreSearch: true });
      if (!r) return fetch(req);
      const range = req.headers.get("range");
      if (!range) return r;
      const m = /^bytes=(\d+)-(\d*)$/.exec(range);
      if (!m) return r;
      const buf = await r.arrayBuffer(),
        start = +m[1],
        end = Math.min(m[2] ? +m[2] : buf.byteLength - 1, buf.byteLength - 1);
      if (start > end) return new Response(null, { status: 416 });
      return new Response(buf.slice(start, end + 1), {
        status: 206,
        headers: {
          "Content-Type": r.headers.get("Content-Type"),
          "Content-Range": "bytes " + start + "-" + end + "/" + buf.byteLength,
          "Content-Length": end - start + 1,
          "Accept-Ranges": "bytes",
        },
      });
    })(),
  );
});
