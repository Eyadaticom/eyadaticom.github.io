/* عيادتي — يجعل البرنامج يعمل بدون إنترنت. غيّر رقم الإصدار عند كل تحديث كبير */
const C = 'eyadati-1.13.0-b';
const CORE = ['./', 'index.html', 'manifest.json', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png'];
const CDN = ['cdnjs.cloudflare.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(C).then(c => c.addAll(CORE).then(() => c.add('xlsx.full.min.js').catch(() => {}))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  // الصفحة نفسها: من الإنترنت أولاً (لتصل التحديثات)، ومن الذاكرة عند انقطاع الإنترنت
  const page = /\/(index\.html)?$/.test(u.pathname);
  // صفحة التنزيل وملفات التثبيت ليست صفحة البرنامج، فلا تُحفظ مكانها
  if (u.origin === location.origin && !page && (r.mode === 'navigate' || /\.(apk|exe)$/.test(u.pathname))) return;
  if (u.origin === location.origin && page) {
    e.respondWith(fetch(r).then(res => {
      if (res.ok && !u.search) { const cp = res.clone(); caches.open(C).then(c => c.put('index.html', cp)); }
      return res;
    }).catch(() => caches.match('index.html').then(x => x || caches.match('./'))));
    return;
  }
  // ملفات البرنامج الأخرى والمكتبات والخطوط: من الذاكرة، وتُحدَّث في الخلفية
  if (u.origin === location.origin || CDN.includes(u.hostname)) {
    e.respondWith(caches.match(r).then(hit => {
      const net = fetch(r).then(res => {
        if (res && (res.ok || res.type === 'opaque')) { const cp = res.clone(); caches.open(C).then(c => c.put(r, cp)); }
        return res;
      }).catch(() => hit);
      return hit || net;
    }));
  }
  // كل ما عدا ذلك (كوكل درايف، تسجيل الدخول، سيرفر التفعيل) يمر مباشرة
});
