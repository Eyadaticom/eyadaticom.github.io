/* عيادتي — يجعل البرنامج يعمل بدون إنترنت. غيّر رقم الإصدار عند كل تحديث كبير */
const C = 'eyadati-1.14.3';
const CORE = ['./', 'index.html', 'manifest.json', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png'];
const CDN = ['cdnjs.cloudflare.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];

/* الصفحة: أحدث نسخة إذا وصلت خلال 3 ثوانٍ، وإلا النسخة المحفوظة فوراً مع إكمال التنزيل في الخلفية للفتح القادم */
function pageRes(e, u) {
  const net = fetch(u.origin + u.pathname + u.search, { cache: u.search ? 'no-store' : 'no-cache' }).then(async r => {
    if (!r.ok) throw r;
    const b = await r.blob(), mk = () => new Response(b, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
    const c = await caches.open(C); await c.put('index.html', mk()); return mk();
  });
  e.waitUntil(net.catch(() => {}));
  if (u.search && e.request.mode !== 'navigate') return net.catch(() => Response.error());
  return caches.match('index.html').then(old => old && !navigator.onLine ? old : old
    ? Promise.race([net.catch(() => old.clone()), new Promise(k => setTimeout(() => k(old.clone()), 3000))])
    : net.catch(r => r instanceof Response ? r : Response.error()));
}
self.addEventListener('install', e => {
  e.waitUntil(caches.open(C).then(c => c.addAll(CORE.map(x => new Request(x, { cache: 'reload' }))).then(() => c.add('xlsx.full.min.js').catch(() => {}))).then(() => self.skipWaiting()));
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
    e.respondWith(pageRes(e, u));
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
