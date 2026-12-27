// 오프라인용 서비스 워커: 인터넷이 없어도 앱 화면이 열리게 해 줌
// VERSION 은 tools/build.py 가 파일이 바뀔 때마다 새로 적어 넣음 → 새 버전이 자동으로 깔림
const VERSION = '9493b6cdfe';
// HASH: 파일마다 지문(tools/build.py 가 적음, index.html 의 ?v= 와 같은 값). 새 버전이 깔릴 때 지문이 같은 파일은 다시 받지 않고 옛 저장본에서 옮김
const HASH = {"./js/feat-mathnote.js":"16bb504d","./mathquiz/tfx.js":"bae78af6","./mathquiz/ids.json":"fdb885c0","./mathquiz/katex/katex.min.js":"dc84b296","./mathquiz/katex/katex.min.css":"505d5f82","./mathquiz/katex/fonts/KaTeX_AMS-Regular.woff2":"0cdd387c","./mathquiz/katex/fonts/KaTeX_Caligraphic-Bold.woff2":"de7701e4","./mathquiz/katex/fonts/KaTeX_Caligraphic-Regular.woff2":"5d53e70a","./mathquiz/katex/fonts/KaTeX_Fraktur-Bold.woff2":"74444efd","./mathquiz/katex/fonts/KaTeX_Fraktur-Regular.woff2":"51814d27","./mathquiz/katex/fonts/KaTeX_Main-Bold.woff2":"0f60d1b8","./mathquiz/katex/fonts/KaTeX_Main-BoldItalic.woff2":"99cd42a3","./mathquiz/katex/fonts/KaTeX_Main-Italic.woff2":"97479ca6","./mathquiz/katex/fonts/KaTeX_Main-Regular.woff2":"c2342cd8","./mathquiz/katex/fonts/KaTeX_Math-BoldItalic.woff2":"dc47344d","./mathquiz/katex/fonts/KaTeX_Math-Italic.woff2":"7af58c5e","./mathquiz/katex/fonts/KaTeX_SansSerif-Bold.woff2":"e99ae511","./mathquiz/katex/fonts/KaTeX_SansSerif-Italic.woff2":"00b26ac8","./mathquiz/katex/fonts/KaTeX_SansSerif-Regular.woff2":"68e8c73e","./mathquiz/katex/fonts/KaTeX_Script-Regular.woff2":"036d4e95","./mathquiz/katex/fonts/KaTeX_Size1-Regular.woff2":"6b47c401","./mathquiz/katex/fonts/KaTeX_Size2-Regular.woff2":"d04c5421","./mathquiz/katex/fonts/KaTeX_Size3-Regular.woff2":"73d59127","./mathquiz/katex/fonts/KaTeX_Size4-Regular.woff2":"a4af7d41","./mathquiz/katex/fonts/KaTeX_Typewriter-Regular.woff2":"71d517d6","./manifest.webmanifest":"c1bea3b8","./icon.svg":"0d8ee383","./icon.png":"c030c673","./icons/icon-192.png":"f9c94f17","./icons/icon-512.png":"83c78f6a","./css/tokens.css":"d96abc06","./css/app.css":"20123d73","./css/theme-light.css":"fd3c65e1","./css/premium.css":"6af964ba","./css/feat-now.css":"98a36a90","./css/feat-cards.css":"f09281f1","./css/stats.css":"d28b041e","./css/ui-home.css":"4a20ac9c","./css/feat-hourview.css":"16ea654d","./css/feat-todo-took.css":"c1254edb","./css/feat-planband.css":"94b3f57d","./fonts/pretendard/pretendard.css":"bb69c4c4","./css/feat-tabs5.css":"97ea288c","./css/feat-roadmap.css":"aa267d5e","./css/feat-coach.css":"af5c6b05","./css/feat-quiz.css":"ac44070f","./css/feat-lec.css":"36558516","./css/learn-stats.css":"c59ae8c1","./css/feat-ux5.css":"ab8bb17e","./css/qprint.css":"f86bde00","./css/mobile-fit.css":"fa97a903","./css/feat-auto.css":"deba18ff","./css/feat-timer.css":"d43e0faf","./js/core.js":"f9fda015","./js/format.js":"c8f10b63","./js/render.js":"07051a37","./js/plan.js":"2074727d","./js/timetable.js":"dee1e687","./js/insights.js":"b0472f9a","./js/ypt-api.js":"a82d31d4","./js/cheers.js":"1e24a842","./js/booktoc.js":"4995b4ff","./js/extras.js":"80efb089","./js/feat-books.js":"741bc5ea","./js/today.js":"a7f67d0a","./js/more5.js":"6b8894db","./js/more6.js":"b74e1494","./js/more7.js":"b8e692cb","./js/more8.js":"2c0c848b","./js/more9.js":"da8c0985","./js/feat-now.js":"51fdeaca","./js/feat-cards.js":"1ea0fee0","./js/ui-home.js":"97e0d745","./js/changelog.js":"1d29d65d","./js/stats-10.js":"07a36b8d","./js/stats-11.js":"2fa86a85","./js/stats-12.js":"1fe1171c","./js/stats-13.js":"def95031","./js/feat-idioms.js":"6c257979","./js/feat-roadmap.js":"47f4c745","./js/feat-coach.js":"74bcaf01","./js/feat-home-books.js":"a689a9f3","./js/feat-quiz.js":"beb3853b","./js/feat-autotime.js":"b1847e0b","./js/feat-hourview.js":"2db2e7fb","./js/feat-planband.js":"08b46717","./js/feat-timer.js":"084215b0","./js/feat-tmedit.js":"374b7191","./js/feat-push.js":"d49a98fa","./js/feat-auto.js":"50213c1d","./js/feat-link.js":"306e7071","./js/feat-todo-took.js":"cd364571","./js/auto-err.js":"9e94fbb0","./js/feat-p21.js":"620895f1","./js/lec-data.js":"6082391d","./js/lec-data-en.js":"aa87f361","./js/feat-lec.js":"d9074702","./js/merge9.js":"4b2304cb","./js/feat-rec5.js":"2d06a5a8","./js/feat-tabs5.js":"ba07c91a","./js/mathcard-data.js":"ac11f98c","./js/learn-stats.js":"c8002203","./js/feat-ux5.js":"3de25b40","./js/app.js":"e6950e55","./js/feat-list.js":"1bed85fc","./css/feat-list.css":"2214eb9d","./js/qprint.js":"b84bdc75","./quiz/bank.js":"ce30f073","./quiz/bank2.js":"d94b7564","./quiz/books.js":"b5105b3d","./quiz/boost.js":"31a411ad","./quiz/combo.js":"17f9cde4","./quiz/cube.js":"fcb36066","./quiz/cube2.js":"d43f56f6","./quiz/cube3.js":"3d610b08","./quiz/cube4.js":"993ab004","./quiz/cube5.js":"ada858be","./quiz/examrefs.js":"e9ae62cd","./quiz/idioms.js":"38568fdb","./quiz/starter.js":"d871554a","./quiz/subs.js":"967a722a","./quiz/reading-r9.js":"190328ec","./quiz/v5data.js":"9eb2ed1e","./quiz/whyx.js":"19634f40","./quiz/whyx2.js":"f3523cfb","./quiz/whyx3.js":"e0db0a04","./quiz/whyx4.js":"a33a05ad","./quiz/whyx5.js":"762318ed","./quiz/whyx6.js":"16521dea","./quiz/whyx7.js":"dd5bac84","./quiz/catmap.json":"46f8a76c","./quiz/idiomlist.json":"9f24fd4b","./css/feat-print.css":"b1dc1e34","./js/feat-print.js":"12b39c5c","./css/feat-vocab.css":"5024450b","./fonts/figtree/figtree-latin-400-normal.woff2":"29b016c4","./fonts/figtree/figtree-latin-700-normal.woff2":"51ac6ed4","./js/feat-voice.js":"981c38c2","./js/feat-vocab.js":"8b036ab0","./js/feat-vocabbook.js":"2fbe4d8c","./css/feat-vocabstat.css":"58b5e5e1","./js/feat-vocabstat.js":"fa48bdc9","./css/feat-home-parts.css":"bf3a5c67","./js/feat-home-parts.js":"44b73607","./css/feat-todo-fit.css":"73abc945","./js/feat-todo-fit.js":"3ca8c1b5","./css/feat-progress.css":"6e0740b8","./js/feat-progress.js":"68ca2d44","./js/feat-suggest.js":"ad950f69","./css/feat-fold.css":"718d55c0","./js/feat-fold.js":"8fd5165f","./css/feat-resume.css":"c0ee131c","./js/feat-resume.js":"4ee509c1","./vocab/words.json":"6d773f43","./vocab/etym.json":"61cfd8ac","./vocab/audio/index.json":"aa5fab38","./js/feat-v301q.js":"8e79fc00","./css/feat-v301q.css":"ef4cd8eb"};
const CORE = `ypt-core-${VERSION}`, FONTS = 'ypt-fonts-v1', AUDIO = 'ypt-audio-v1', HASH_KEY = './__hash.json';
const FILES = [
  './js/feat-mathnote.js', './mathquiz/index.html', './mathquiz/tfx.js', './mathquiz/ids.json', './mathquiz/katex/katex.min.js', './mathquiz/katex/katex.min.css', './mathquiz/katex/fonts/KaTeX_AMS-Regular.woff2', './mathquiz/katex/fonts/KaTeX_Caligraphic-Bold.woff2', './mathquiz/katex/fonts/KaTeX_Caligraphic-Regular.woff2', './mathquiz/katex/fonts/KaTeX_Fraktur-Bold.woff2', './mathquiz/katex/fonts/KaTeX_Fraktur-Regular.woff2', './mathquiz/katex/fonts/KaTeX_Main-Bold.woff2', './mathquiz/katex/fonts/KaTeX_Main-BoldItalic.woff2', './mathquiz/katex/fonts/KaTeX_Main-Italic.woff2', './mathquiz/katex/fonts/KaTeX_Main-Regular.woff2', './mathquiz/katex/fonts/KaTeX_Math-BoldItalic.woff2', './mathquiz/katex/fonts/KaTeX_Math-Italic.woff2', './mathquiz/katex/fonts/KaTeX_SansSerif-Bold.woff2', './mathquiz/katex/fonts/KaTeX_SansSerif-Italic.woff2', './mathquiz/katex/fonts/KaTeX_SansSerif-Regular.woff2', './mathquiz/katex/fonts/KaTeX_Script-Regular.woff2', './mathquiz/katex/fonts/KaTeX_Size1-Regular.woff2', './mathquiz/katex/fonts/KaTeX_Size2-Regular.woff2', './mathquiz/katex/fonts/KaTeX_Size3-Regular.woff2', './mathquiz/katex/fonts/KaTeX_Size4-Regular.woff2', './mathquiz/katex/fonts/KaTeX_Typewriter-Regular.woff2',
  './', './index.html', './manifest.webmanifest', './icon.svg', './icon.png', './icons/icon-192.png', './icons/icon-512.png',
  './css/tokens.css', './css/app.css', './css/theme-light.css', './css/premium.css', './css/feat-now.css', './css/feat-cards.css', './css/stats.css', './css/ui-home.css', './css/feat-hourview.css', './css/feat-todo-took.css', './css/feat-planband.css', './fonts/pretendard/pretendard.css', './css/feat-tabs5.css', './css/feat-roadmap.css', './css/feat-coach.css', './css/feat-quiz.css', './css/feat-lec.css', './css/learn-stats.css', './css/feat-ux5.css', './css/qprint.css', './css/mobile-fit.css', './css/feat-auto.css', './css/feat-timer.css',
  './js/core.js', './js/format.js', './js/render.js', './js/plan.js', './js/timetable.js', './js/insights.js', './js/ypt-api.js', './js/cheers.js', './js/booktoc.js', './js/extras.js', './js/feat-books.js', './js/today.js', './js/more5.js', './js/more6.js', './js/more7.js', './js/more8.js', './js/more9.js', './js/feat-now.js', './js/feat-cards.js', './js/ui-home.js', './js/changelog.js', './js/stats-10.js', './js/stats-11.js', './js/stats-12.js', './js/stats-13.js', './js/feat-idioms.js', './js/feat-roadmap.js', './js/feat-coach.js', './js/feat-home-books.js', './js/feat-quiz.js', './js/feat-autotime.js', './js/feat-hourview.js', './js/feat-planband.js', './js/feat-timer.js', './js/feat-tmedit.js', './js/feat-push.js', './js/feat-auto.js', './js/feat-link.js', './js/feat-todo-took.js', './js/auto-err.js', './js/feat-p21.js', './js/lec-data.js', './js/lec-data-en.js', './js/feat-lec.js', './js/merge9.js', './js/feat-rec5.js', './js/feat-tabs5.js', './js/mathcard-data.js', './js/learn-stats.js', './js/feat-ux5.js', './js/app.js', './js/feat-list.js', './css/feat-list.css', './qprint.html', './js/qprint.js',
  './quiz/index.html', './quiz/bank.js', './quiz/bank2.js', './quiz/books.js', './quiz/boost.js', './quiz/combo.js', './quiz/cube.js', './quiz/cube2.js', './quiz/cube3.js', './quiz/cube4.js', './quiz/cube5.js', './quiz/examrefs.js', './quiz/idioms.js', './quiz/starter.js', './quiz/subs.js', './quiz/reading-r9.js', './quiz/v5data.js', './quiz/whyx.js', './quiz/whyx2.js', './quiz/whyx3.js', './quiz/whyx4.js', './quiz/whyx5.js', './quiz/whyx6.js', './quiz/whyx7.js', './quiz/catmap.json', './quiz/idiomlist.json',
  './css/feat-print.css',
  './js/feat-print.js',
  './css/feat-vocab.css', './fonts/figtree/figtree-latin-400-normal.woff2', './fonts/figtree/figtree-latin-700-normal.woff2', './js/feat-voice.js', './js/feat-vocab.js', './js/feat-vocabbook.js', './css/feat-vocabstat.css', './js/feat-vocabstat.js', './css/feat-home-parts.css', './js/feat-home-parts.js', './css/feat-todo-fit.css', './js/feat-todo-fit.js', './css/feat-progress.css', './js/feat-progress.js', './js/feat-suggest.js', './css/feat-fold.css', './js/feat-fold.js', './css/feat-resume.css', './js/feat-resume.js',
  './vocab/words.json', './vocab/etym.json', './vocab/audio/index.json',
  './vocabquiz/index.html', './js/feat-v301q.js', './css/feat-v301q.css',
];

self.addEventListener('install', e => {
  // (12-21 속도) 바뀐 파일만 새로 받음: 옛 저장본의 지문 표(__hash.json)와 지문이 같은 파일은 옛 저장본에서 옮겨 담음
  //   html·지문 없는 파일은 늘 새로 받음. 하나가 없어도 나머지는 저장
  e.waitUntil((async () => {
    const c = await caches.open(CORE);
    let old = null, oldMap = {};
    for (const k of await caches.keys()) {
      if (k === CORE || !k.startsWith('ypt-core-')) continue;
      const oc = await caches.open(k), r = await oc.match(HASH_KEY);
      if (r) { try { oldMap = await r.json(); old = oc; break; } catch (x) {} }
    }
    const done = {};
    await Promise.all(FILES.map(async u => {
      const h = HASH[u];
      if (h && old && oldMap[u] === h) { const hit = await old.match(u); if (hit) { await c.put(u, hit); done[u] = h; return; } }
      try { const r = await fetch(u, { cache: 'reload' }); if (r.ok) { await c.put(u, r); if (h) done[u] = h; } } catch (x) {}
    }));
    await c.put(HASH_KEY, new Response(JSON.stringify(done), { headers: { 'content-type': 'application/json' } }));
  })().then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CORE && k !== FONTS && k !== AUDIO).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const bare = url => { const u = new URL(url); u.search = ''; u.hash = ''; return u.href; };

// 🔔 잠금 화면 알림 (worker/push-worker.js 가 보냄) — 알림과 함께 앱 아이콘 숫자도 바꿈
self.addEventListener('push', e => {
  let m = {};
  try { m = e.data ? e.data.json() : {}; } catch { m = { body: e.data ? e.data.text() : '' }; }
  // 같은 tag 로 교체되지 않고 쌓이는 폰(iOS)이 있어서, 새 알림을 띄우기 전에 같은 tag 의 옛 알림을 직접 닫음
  const tag = m.tag || 'ypt';
  const closeOld = tag === 'live' ? self.registration.getNotifications({ tag }).then(L => L.forEach(n => n.close())).catch(() => {}) : Promise.resolve();
  const jobs = [closeOld.then(() => self.registration.showNotification(m.title || '공부통계', { body: m.body || '', tag: m.tag || 'ypt', icon: './icons/icon-192.png', data: { tag: m.tag }, silent: !!m.silent, renotify: false }))];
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
  // 🔤 V301 반의어·동의어 퀴즈(앱 안 틀): 문법 퀴즈와 같은 방식, 저장본은 vocabquiz/index.html
  if (req.mode === 'navigate' && url.pathname.includes('/vocabquiz/')) {
    e.respondWith(fetch(req).then(r => { const c = r.clone(); if (r.ok) caches.open(CORE).then(x => x.put('./vocabquiz/index.html', c)); return r; })
      .catch(() => caches.match('./vocabquiz/index.html', { cacheName: CORE })));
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
  // 🔊 어휘 음성 묶음: 한 번 받으면 계속 씀. 주소의 ?h= 가 바뀌면 새로 받고 옛것은 지움
  if (url.pathname.includes('/vocab/audio/') && url.pathname.endsWith('.bin')) {
    e.respondWith(caches.open(AUDIO).then(c => c.match(req).then(hit => hit || fetch(req).then(async r => {
      if (r.ok) { const copy = r.clone(); await c.delete(req, { ignoreSearch: true }); await c.put(req, copy); }
      return r;
    }))));
    return;
  }
  // 글꼴: 한 번 받으면 계속 씀
  if (url.pathname.includes('/fonts/') && url.pathname.endsWith('.woff2')) {
    e.respondWith(caches.open(FONTS).then(c => c.match(req).then(hit => hit || fetch(req).then(r => { if (r.ok) c.put(req, r.clone()); return r; }))));
    return;
  }
  // 나머지(CSS·JS·아이콘·학습기 파일)
  //   (12-21 속도) 지문 표(HASH)에 있는 파일: 저장본을 바로 씀(뒤에서 다시 받지 않음 — 새 버전이면 sw.js 가 바뀌어 새로 깔림)
  //   단, 주소의 ?v= 가 이 sw 의 지문과 다르면(새 화면 + 아직 옛 sw) 인터넷에서 새 파일을 받음 → 새 화면에 옛 JS 가 섞이지 않음
  //   지문 표에 없는 파일: 예전처럼 저장본을 바로 쓰고 뒤에서 새 파일로 바꿔 둠
  const rel = './' + url.pathname.slice(new URL(self.registration.scope).pathname.length), v = url.searchParams.get('v');
  if (HASH[rel] && v && v !== HASH[rel]) {
    e.respondWith(fetch(req).catch(() => caches.match(bare(req.url))));
    return;
  }
  e.respondWith(caches.open(CORE).then(c => c.match(bare(req.url)).then(hit => {
    if (hit && HASH[rel]) return hit;
    const net = fetch(req).then(r => { if (r.ok) c.put(bare(req.url), r.clone()); return r; });
    if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
    return net;
  })));
});
