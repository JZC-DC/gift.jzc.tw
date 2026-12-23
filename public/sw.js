/**
 * ZJ Card 離線程式 (Service Worker, v2.41.0)
 *
 * - 頁面：一律先向網路要最新版，連不上、太久沒回應或伺服器故障時，才用手機裡存的那份。
 * - 程式檔 (/_next/static)：檔名含版本雜湊，內容不會變，先用手機裡的。
 * - 登入、Google Drive 等其他請求完全不經手。存下來的頁面不含任何卡片或帳號資料。
 *
 * 要停用離線功能：用 scripts/sw-disable.js 的內容取代本檔 (網址必須維持 /sw.js)。
 */
const PAGES_CACHE = "zj-pages-v1";
const STATIC_CACHE = "zj-static-v1";
const PAGES = ["/dashboard", "/settings", "/scan"];
const EXTRAS = ["/logo.png"];
const TIMEOUT_MS = 3000;

self.addEventListener("install", (event) => {
  self.skipWaiting();
  // 失敗也沒關係，下次連網打開頁面時會再存
  event.waitUntil(refreshAll().catch(() => {}));
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    // 清掉早期離線套件留下的快取
    const names = await caches.keys();
    await Promise.all(names.filter((n) => n !== PAGES_CACHE && n !== STATIC_CACHE).map((n) => caches.delete(n)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    if (PAGES.includes(url.pathname) || url.pathname === "/") event.respondWith(handlePage(event, url.pathname));
    return;
  }
  if (url.pathname.startsWith("/_next/static/") || EXTRAS.includes(url.pathname)) {
    event.respondWith(handleStatic(request));
  }
});

async function handlePage(event, path) {
  const saved = path === "/" ? null : await caches.match(path, { cacheName: PAGES_CACHE });
  const network = fetch(event.request);
  let timer;
  try {
    const response = await (saved
      ? Promise.race([network, new Promise((_, reject) => { timer = setTimeout(() => reject(new Error("timeout")), TIMEOUT_MS); })])
      : network);
    if (response.status >= 500 && saved) return saved;
    if (response.ok && path !== "/") event.waitUntil(refreshIfChanged(path, response.clone()).catch(() => {}));
    return response;
  } catch {
    network.catch(() => {});
    return saved ?? offlineNotice(!!(await caches.match("/dashboard", { cacheName: PAGES_CACHE })));
  } finally {
    clearTimeout(timer);
  }
}

async function handleStatic(request) {
  const saved = await caches.match(request, { cacheName: STATIC_CACHE, ignoreSearch: true });
  if (saved) return saved;
  const response = await fetch(request);
  if (response.ok) {
    const cache = await caches.open(STATIC_CACHE);
    await cache.put(request, response.clone()).catch(() => {});
  }
  return response;
}

/** 頁面用到的程式檔清單，也用來判斷是不是新版本 */
function assetsOf(html) {
  const found = html.match(/\/_next\/static\/[^"'\\\s<>()?]+\.(?:js|css|woff2)/g) || [];
  return [...new Set(found)].sort();
}

async function refreshIfChanged(path, response) {
  const saved = await caches.match(path, { cacheName: PAGES_CACHE });
  const latest = assetsOf(await response.text());
  if (saved && assetsOf(await saved.text()).join() === latest.join()) return;
  await refreshAll();
}

let refreshing = null;
function refreshAll() {
  refreshing ??= doRefresh().finally(() => { refreshing = null; });
  return refreshing;
}

/** 三個頁面和程式檔全部下載成功才一起換新，途中斷線就保留原本能用的那一份 */
async function doRefresh() {
  const pages = await Promise.all(PAGES.map(async (path) => {
    const response = await fetch(path, { cache: "no-store", credentials: "same-origin" });
    // 未登入時會被轉到首頁，不能存
    if (!response.ok || response.redirected) throw new Error(`page ${path}`);
    return { path, response, assets: assetsOf(await response.clone().text()) };
  }));

  const wanted = new Set([...pages.flatMap((p) => p.assets), ...EXTRAS]);
  const statics = await caches.open(STATIC_CACHE);
  await Promise.all([...wanted].map(async (asset) => {
    if (await statics.match(asset, { ignoreSearch: true })) return;
    const response = await fetch(asset);
    if (!response.ok) throw new Error(`asset ${asset}`);
    await statics.put(asset, response);
  }));

  const cache = await caches.open(PAGES_CACHE);
  const isUpdate = (await cache.keys()).length > 0;
  await Promise.all(pages.map((p) => cache.put(p.path, p.response)));

  // 換版後移除舊版程式檔
  if (isUpdate) {
    const keys = await statics.keys();
    await Promise.all(keys.filter((k) => !wanted.has(new URL(k.url).pathname)).map((k) => statics.delete(k)));
  }
}

function offlineNotice(canOpen) {
  const body = canOpen
    ? `<p style="margin:0;color:#64748b">這台裝置登入過，可以直接打開卡包。</p>
<a href="/dashboard" style="background:#0f172a;color:#34DA4F;padding:14px 28px;border-radius:999px;text-decoration:none;font-weight:800">打開卡包</a>`
    : `<p style="margin:0;color:#64748b">請連上網路後再登入。</p>`;
  return new Response(
    `<!doctype html><html lang="zh-TW"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>目前沒有網路｜ZJ Card</title>
<body style="margin:0;min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;font-family:system-ui,sans-serif;background:#f8fafc;color:#0f172a;text-align:center">
<h1 style="font-size:22px;margin:0">目前沒有網路</h1>${body}</body></html>`,
    { status: 503, headers: { "Content-Type": "text/html; charset=utf-8" } },
  );
}
