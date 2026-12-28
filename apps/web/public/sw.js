/*
 * WITHKIDS 오프라인 캐시 (서비스 워커)
 *
 * - 화면 코드(_next/static, 파일 이름에 해시가 있어 내용이 바뀌면 이름도 바뀜): 캐시 먼저 → 빠르게 뜬다
 * - 화면(HTML)과 데이터(data/*.json): 네트워크 먼저, 4초 안에 답이 없거나 오프라인이면 마지막으로 받은 것
 * - 다른 사이트(구글 로그인, Firestore, 이미지 CDN 등)는 건드리지 않는다
 *
 * 내용을 크게 바꾸면 VERSION을 올린다. 예전 캐시는 activate 때 지운다.
 */
const VERSION = 'v1';
const STATIC_CACHE = `withkids-static-${VERSION}`;
const PAGE_CACHE = `withkids-pages-${VERSION}`;
const NETWORK_TIMEOUT_MS = 4000;

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keep = new Set([STATIC_CACHE, PAGE_CACHE]);
      for (const key of await caches.keys()) {
        if (key.startsWith('withkids-') && !keep.has(key)) await caches.delete(key);
      }
      await self.clients.claim();
    })()
  );
});

async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) (await caches.open(STATIC_CACHE)).put(request, response.clone());
  return response;
}

async function networkFirst(request) {
  const cache = await caches.open(PAGE_CACHE);
  const network = fetch(request).then((response) => {
    // 404 페이지(앱 주소를 살리는 404.html)도 저장해 두면 오프라인에서 상세 화면이 열린다
    if (response.ok || response.status === 404) cache.put(request, response.clone());
    return response;
  });
  const timeout = new Promise((resolve) => setTimeout(resolve, NETWORK_TIMEOUT_MS, null));
  try {
    const first = await Promise.race([network, timeout]);
    if (first) return first;
    // 느리면 저장해 둔 것을 먼저 보여 주고, 네트워크 응답은 다음을 위해 저장만 한다
    const cached = await cache.match(request);
    return cached || (await network);
  } catch (error) {
    const cached = await cache.match(request);
    if (cached) return cached;
    throw error;
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  // 서비스 워커가 있는 폴더(/withkids/) 밖은 건드리지 않는다
  const scope = new URL(self.registration.scope).pathname;
  if (!url.pathname.startsWith(scope)) return;

  if (url.pathname.includes('/_next/static/')) {
    event.respondWith(cacheFirst(request));
  } else if (request.mode === 'navigate' || url.pathname.includes('/data/')) {
    event.respondWith(networkFirst(request));
  }
});
