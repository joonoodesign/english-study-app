const CACHE_NAME = "1min-english-v15";
const ASSETS = [
  "./",
  "./index.html",
  "./style.css?v=15",
  "./data.js?v=15",
  "./speech-dna.js?v=15",
  "./app.js?v=15",
  "./audio/diary-step-1.wav?v=15",
  "./audio/diary-step-2.wav?v=15",
  "./audio/diary-step-3.wav?v=15",
  "./audio/conv-step-1.wav?v=15",
  "./audio/conv-step-2.wav?v=15",
  "./audio/conv-step-3.wav?v=15",
  "./manifest.json",
  "./icon.svg",
  "./icon-192.png",
  "./icon-512.png"
];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

// Network-First: 온라인이면 항상 최신 버전 즉시 반영, 오프라인일 때만 캐시 사용
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  if (
    e.request.url.includes("generativelanguage.googleapis.com") ||
    e.request.url.includes("script.google.com")
  ) {
    return;
  }
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        if (res && res.status === 200) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(e.request, clone));
        }
        return res;
      })
      .catch(() => caches.match(e.request))
  );
});
