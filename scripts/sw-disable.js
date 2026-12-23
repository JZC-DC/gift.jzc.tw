/**
 * 離線功能「關閉版」：出問題時，用本檔內容取代 public/sw.js 後部署。
 * 裝置下次連網打開網站時會換成這一版：清掉存在手機裡的頁面並移除離線程式。
 * 不會動到卡片資料 (卡片在 localStorage 與 Google Drive)。
 * 注意：不可以加入 fetch 事件，也不可以改 /sw.js 這個網址，否則舊的離線程式不會被取代。
 */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    await Promise.all((await caches.keys()).map((n) => caches.delete(n)));
    await self.registration.unregister();
  })());
});
