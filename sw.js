/* 원마클 서비스워커: 크롬이 '설치' 버튼을 주는 조건을 채우기 위한 것.
   저장(캐시)은 하지 않고 모든 요청을 그대로 인터넷에서 받아 온다 → 엑셀 갱신이 늘 바로 보인다. */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  e.respondWith(fetch(e.request));
});
