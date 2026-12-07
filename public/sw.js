/* 그레이스교회 서비스 워커
 * - 홈 화면 앱으로 설치할 수 있게 해 주고, 인터넷이 끊겼을 때 안내 화면을 보여 줌
 * - 페이지(HTML)는 항상 서버에서 새로 받음 (로그인·묵상 같은 개인 정보는 저장하지 않음)
 * - 바뀌지 않는 파일(/_next/static, 아이콘, 로고)만 저장해서 빠르게 엶
 * 내용을 바꾸면 VERSION 을 올려 주세요. 옛 저장본은 자동으로 지워집니다.
 */
const VERSION = "v1";
const STATIC_CACHE = `grace-static-${VERSION}`;
const OFFLINE_URL = "/offline.html";
const PRECACHE = [OFFLINE_URL, "/logo.jpg", "/icons/icon-192.png", "/icons/icon-512.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("grace-") && k !== STATIC_CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

const isStaticAsset = (url) =>
  url.pathname.startsWith("/_next/static/") ||
  url.pathname.startsWith("/icons/") ||
  url.pathname === "/logo.jpg";

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // Supabase·유튜브 등 외부는 그대로
  if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/auth/")) return;

  // 페이지 이동: 항상 네트워크 → 끊겼으면 안내 화면
  if (req.mode === "navigate") {
    event.respondWith(fetch(req).catch(() => caches.match(OFFLINE_URL)));
    return;
  }

  // 바뀌지 않는 파일: 저장본 먼저, 없으면 받아서 저장
  if (isStaticAsset(url)) {
    event.respondWith(
      caches.open(STATIC_CACHE).then(async (cache) => {
        const hit = await cache.match(req);
        if (hit) return hit;
        const res = await fetch(req);
        if (res.ok) cache.put(req, res.clone());
        return res;
      }),
    );
  }
  // 그 밖의 요청(데이터·이미지 최적화 등)은 브라우저 기본 동작
});
