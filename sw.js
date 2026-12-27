// 圍棋小教室的離線快取。
// 改了 kata.js、圖示或這支檔案的快取規則時，把 V 的數字加一，舊快取會自動清掉。
// V 後面的 -mNN 是節日圖示的月份，由 tools/set_icon.mjs 自動改（換圖示時舊快取跟著清掉）。
// 只是「不快取某種檔案」（例如 .apk）不用改 V，因為舊快取裡本來就沒有它。
// index.html 每次都先上網拿新的（3 秒內沒回應或離線才用快取），所以只改 index.html 不用動 V。
const V = 'weiqi-v3-m12'; // v3（1.46.0）：加入開場動畫圖層；v2（1.31.0）：manifest 改成可橫放
const CORE = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-180.png', './icons/splash-under.svg', './icons/splash-over.svg'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== V).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function put(req, res) {
  if (res && (res.ok || res.type === 'opaque')) {
    const copy = res.clone();
    caches.open(V).then(c => c.put(req, copy));
  }
  return res;
}

// 跳過瀏覽器自己的 10 分鐘暫存，直接問伺服器有沒有新的
function fresh(req) { try { return fetch(req, { cache: 'no-cache' }); } catch (e) { return fetch(req); } }

// 網頁本身：先上網，太慢或離線就用快取
function networkFirst(req) {
  return new Promise(resolve => {
    let done = false;
    const fallback = () => caches.match(req).then(r => r || caches.match('./index.html'));
    const timer = setTimeout(() => { if (!done) { done = true; resolve(fallback()); } }, 3000);
    fresh(req).then(res => {
      put(req, res);
      if (!done) { done = true; clearTimeout(timer); resolve(res); }
    }).catch(() => {
      if (!done) { done = true; clearTimeout(timer); resolve(fallback()); }
    });
  });
}

// 其他檔案（kata.js、圖示、字型）：有快取就用，沒有才下載並存起來
function cacheFirst(req) {
  return caches.match(req).then(hit => hit || fetch(req).then(res => put(req, res)));
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const sameOrigin = url.origin === self.location.origin;
  const isFont = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  if (!sameOrigin && !isFont) return;
  if (/\.apk$/.test(url.pathname)) return; // 安卓安裝檔每次都上網拿最新的，不放快取
  if (url.searchParams.has('ver')) return; // App 檢查新版本用的請求，直接上網、不存快取
  if (/competitions\.json$/.test(url.pathname)) return; // 比賽資料每天更新，直接上網拿；離線時 App 用上次存在手機裡的那份
  if (req.mode === 'navigate' || (sameOrigin && /\/(index\.html)?$/.test(url.pathname))) {
    e.respondWith(networkFirst(req));
  } else {
    e.respondWith(cacheFirst(req));
  }
});
