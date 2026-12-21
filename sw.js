// 오프라인용 서비스 워커: 인터넷이 없어도 앱 화면이 열리게 해 줌
// VERSION 은 tools/build.py 가 파일이 바뀔 때마다 새로 적어 넣음 → 새 버전이 자동으로 깔림
const VERSION = 'bdb6254023';
const CORE = `ypt-core-${VERSION}`, FONTS = 'ypt-fonts-v1';
const FILES = [
  './js/feat-mathnote.js', './mathquiz/index.html', './mathquiz/tfx.js', './mathquiz/katex/katex.min.js', './mathquiz/katex/katex.min.css', './mathquiz/katex/fonts/KaTeX_AMS-Regular.woff2', './mathquiz/katex/fonts/KaTeX_Caligraphic-Bold.woff2', './mathquiz/katex/fonts/KaTeX_Caligraphic-Regular.woff2', './mathquiz/katex/fonts/KaTeX_Fraktur-Bold.woff2', './mathquiz/katex/fonts/KaTeX_Fraktur-Regular.woff2', './mathquiz/katex/fonts/KaTeX_Main-Bold.woff2', './mathquiz/katex/fonts/KaTeX_Main-BoldItalic.woff2', './mathquiz/katex/fonts/KaTeX_Main-Italic.woff2', './mathquiz/katex/fonts/KaTeX_Main-Regular.woff2', './mathquiz/katex/fonts/KaTeX_Math-BoldItalic.woff2', './mathquiz/katex/fonts/KaTeX_Math-Italic.woff2', './mathquiz/katex/fonts/KaTeX_SansSerif-Bold.woff2', './mathquiz/katex/fonts/KaTeX_SansSerif-Italic.woff2', './mathquiz/katex/fonts/KaTeX_SansSerif-Regular.woff2', './mathquiz/katex/fonts/KaTeX_Script-Regular.woff2', './mathquiz/katex/fonts/KaTeX_Size1-Regular.woff2', './mathquiz/katex/fonts/KaTeX_Size2-Regular.woff2', './mathquiz/katex/fonts/KaTeX_Size3-Regular.woff2', './mathquiz/katex/fonts/KaTeX_Size4-Regular.woff2', './mathquiz/katex/fonts/KaTeX_Typewriter-Regular.woff2',
  './', './index.html', './manifest.webmanifest', './icon.svg', './icon.png', './icons/icon-192.png', './icons/icon-512.png',
  './css/tokens.css', './css/app.css', './css/theme-light.css', './css/premium.css', './css/feat-now.css', './css/feat-cards.css', './css/stats.css', './css/ui-home.css', './fonts/pretendard/pretendard.css', './css/feat-tabs5.css', './css/feat-roadmap.css', './css/feat-coach.css', './css/feat-quiz.css', './css/feat-lec.css', './css/learn-stats.css', './css/feat-mathcard.css', './css/feat-ux5.css', './css/qprint.css', './css/mobile-fit.css', './css/feat-auto.css', './css/feat-timer.css',
  './js/core.js', './js/format.js', './js/render.js', './js/plan.js', './js/timetable.js', './js/insights.js', './js/ypt-api.js', './js/cheers.js', './js/booktoc.js', './js/extras.js', './js/feat-books.js', './js/today.js', './js/more5.js', './js/more6.js', './js/more7.js', './js/more8.js', './js/more9.js', './js/feat-now.js', './js/feat-cards.js', './js/ui-home.js', './js/changelog.js', './js/stats-10.js', './js/stats-11.js', './js/stats-12.js', './js/stats-13.js', './js/feat-idioms.js', './js/feat-roadmap.js', './js/feat-coach.js', './js/feat-home-books.js', './js/feat-quiz.js', './js/feat-autotime.js', './js/feat-timer.js', './js/feat-push.js', './js/feat-auto.js', './js/auto-err.js', './js/feat-todayen.js', './js/feat-p21.js', './js/lec-data.js', './js/lec-data-en.js', './js/feat-lec.js', './js/merge9.js', './js/feat-rec5.js', './js/feat-tabs5.js', './js/mathcard-data.js', './js/feat-mathcard.js', './js/learn-stats.js', './js/feat-ux5.js', './js/app.js', './qprint.html', './js/qprint.js',
  './quiz/index.html', './quiz/bank.js', './quiz/bank2.js', './quiz/books.js', './quiz/boost.js', './quiz/examrefs.js', './quiz/idioms.js', './quiz/starter.js', './quiz/subs.js', './quiz/v5data.js', './quiz/whyx.js', './quiz/whyx2.js', './quiz/catmap.json', './quiz/idiomlist.json',
];

self.addEventListener('install', e => {
  // 새 파일을 캐시를 거치지 않고 받아 저장 (하나가 없어도 나머지는 저장)
  e.waitUntil(caches.open(CORE).then(c => Promise.all(FILES.map(u =>
    fetch(u, { cache: 'reload' }).then(r => r.ok && c.put(u, r)).catch(() => {})))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CORE && k !== FONTS).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const bare = url => { const u = new URL(url); u.search = ''; u.hash = ''; return u.href; };

// 🔔 잠금 화면 알림 (worker/push-worker.js 가 보냄) — 알림과 함께 앱 아이콘 숫자도 바꿈
self.addEventListener('push', e => {
  let m = {};
  try { m = e.data ? e.data.json() : {}; } catch { m = { body: e.data ? e.data.text() : '' }; }
  const jobs = [self.registration.showNotification(m.title || '공부통계', { body: m.body || '', tag: m.tag || 'ypt', icon: './icons/icon-192.png', data: { tag: m.tag } })];
  if (m.badge != null && self.navigator && 'setAppBadge' in self.navigator) jobs.push((m.badge ? self.navigator.setAppBadge(m.badge) : self.navigator.clearAppBadge()).catch(() => {}));
  e.waitUntil(Promise.all(jobs));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    const c = cs.find(x => x.url.startsWith(self.registration.scope));
    return c ? c.focus() : self.clients.openWindow('./');
  }));
});

self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;   // 열품타 기록 요청(POST)은 건드리지 않음

  // 문법 퀴즈(앱 안 틀): 인터넷 먼저, 안 되면 저장본 — 앱 화면 저장본(index.html)을 덮어쓰지 않게 따로
  if (req.mode === 'navigate' && url.pathname.includes('/quiz/')) {
    e.respondWith(fetch(req).then(r => { const c = r.clone(); if (r.ok) caches.open(CORE).then(x => x.put('./quiz/index.html', c)); return r; })
      .catch(() => caches.match('./quiz/index.html', { cacheName: CORE })));
    return;
  }
  // 📗 수학 공식 노트(앱 안 틀): 문법 퀴즈와 같은 방식, 저장본은 mathquiz/index.html
  if (req.mode === 'navigate' && url.pathname.includes('/mathquiz/')) {
    e.respondWith(fetch(req).then(r => { const c = r.clone(); if (r.ok) caches.open(CORE).then(x => x.put('./mathquiz/index.html', c)); return r; })
      .catch(() => caches.match('./mathquiz/index.html', { cacheName: CORE })));
    return;
  }
  // 🖨️ 영어 문제지 인쇄 화면: 앱 화면 저장본(index.html)을 덮어쓰지 않게 따로
  if (req.mode === 'navigate' && url.pathname.endsWith('/qprint.html')) {
    e.respondWith(fetch(req).then(r => { const c = r.clone(); if (r.ok) caches.open(CORE).then(x => x.put('./qprint.html', c)); return r; })
      .catch(() => caches.match('./qprint.html', { cacheName: CORE })));
    return;
  }
  // 앱 화면: 인터넷 먼저, 안 되면 저장해 둔 화면
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(r => { const c = r.clone(); caches.open(CORE).then(x => x.put('./index.html', c)); return r; })
      .catch(() => caches.match('./index.html', { cacheName: CORE })));
    return;
  }
  // 예시 데이터: 인터넷 먼저
  if (url.pathname.endsWith('/demo.json')) {
    e.respondWith(fetch(req).then(r => { const c = r.clone(); if (r.ok) caches.open(CORE).then(x => x.put(bare(req.url), c)); return r; })
      .catch(() => caches.match(bare(req.url))));
    return;
  }
  // 글꼴: 한 번 받으면 계속 씀
  if (url.pathname.includes('/fonts/') && url.pathname.endsWith('.woff2')) {
    e.respondWith(caches.open(FONTS).then(c => c.match(req).then(hit => hit || fetch(req).then(r => { if (r.ok) c.put(req, r.clone()); return r; }))));
    return;
  }
  // 나머지(CSS·JS·아이콘): 저장본을 바로 쓰고, 뒤에서 새 파일을 받아 다음번을 위해 바꿔 둠
  e.respondWith(caches.open(CORE).then(c => c.match(bare(req.url)).then(hit => {
    const net = fetch(req).then(r => { if (r.ok) c.put(bare(req.url), r.clone()); return r; });
    if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
    return net;
  })));
});
