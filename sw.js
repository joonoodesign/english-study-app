const CACHE_NAME = "1min-english-v18";
const ASSETS = [
  "./",
  "./index.html",
  "./style.css?v=18",
  "./data.js?v=18",
  "./speech-dna.js?v=18",
  "./app.js?v=18",
  "./audio/diary-step-1.wav?v=16",
  "./audio/diary-step-2.wav?v=16",
  "./audio/diary-step-3.wav?v=16",
  "./audio/conv-step-1.wav?v=16",
  "./audio/conv-step-2.wav?v=16",
  "./audio/conv-step-3.wav?v=16",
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

self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  const url = e.request.url;
  if (
    url.includes("generativelanguage.googleapis.com") ||
    url.includes("script.google.com") ||
    url.includes("googleusercontent.com")
  ) {
    return;
  }

  // 내장 오디오: Cache-First (버전 쿼리로 갱신). Range 요청은 브라우저 기본 처리에 맡김(iOS 206 호환)
  if (url.includes("/audio/")) {
    if (e.request.headers.has("range")) return;
    e.respondWith(
      caches.match(e.request).then((hit) =>
        hit ||
        fetch(e.request).then((res) => {
          if (res && res.status === 200) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(e.request, clone));
          }
          return res;
        })
      )
    );
    return;
  }

  // 앱 자산: Network-First (온라인이면 최신 버전 즉시 반영, 오프라인일 때만 캐시)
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
