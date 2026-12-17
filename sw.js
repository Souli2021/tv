// Serves saved media from the TV itself, and the page when the internet is down.
const MEDIA = 'falcon-media', PAGE = 'falcon-page';

self.addEventListener('install', e => {
  self.skipWaiting();
  // Save the page on the very first visit, which this worker did not see load.
  e.waitUntil(caches.open(PAGE).then(c => fetch('./').then(res => res.ok && c.put('page', res))).catch(() => {}));
});
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return;
  if (url.pathname.indexOf('/media/') >= 0) e.respondWith(media(e.request));
  // Only the TV page is kept for offline use, never the admin page.
  else if (e.request.mode === 'navigate' && url.pathname.indexOf('admin') < 0) e.respondWith(page(e.request));
});

function page(req) {
  return fetch(req).then(res => {
    if (!res.ok) return res;
    const copy = res.clone();
    return caches.open(PAGE).then(c => c.put('page', copy)).then(() => res, () => res);
  }).catch(() => caches.open(PAGE).then(c => c.match('page')).then(hit => hit || Response.error()));
}

function media(req) {
  return caches.open(MEDIA).then(c => c.match(req.url)).then(hit => {
    if (!hit) return fetch(req);
    const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.get('range') || '');
    if (!range) return hit;
    return hit.blob().then(blob => {
      const start = +range[1];
      const end = range[2] ? Math.min(+range[2], blob.size - 1) : blob.size - 1;
      if (start > end) return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + blob.size } });
      const type = hit.headers.get('content-type') || 'video/mp4';
      return new Response(blob.slice(start, end + 1, type), {
        status: 206,
        headers: {
          'Content-Type': type,
          'Content-Length': String(end - start + 1),
          'Content-Range': 'bytes ' + start + '-' + end + '/' + blob.size,
          'Accept-Ranges': 'bytes'
        }
      });
    });
  }).catch(() => fetch(req));
}
