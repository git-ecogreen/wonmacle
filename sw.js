/* 설치용 서비스워커는 뺐다. 이미 받아 간 휴대폰에서 스스로 지워지도록 남겨 둔 파일(몇 주 뒤 지워도 됨) */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", () => { self.registration.unregister(); });
