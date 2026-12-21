// 오프라인용 서비스 워커: 인터넷이 없어도 앱 화면이 열리게 해 줌
// VERSION 은 tools/build.py 가 파일이 바뀔 때마다 새로 적어 넣음 → 새 버전이 자동으로 깔림
const VERSION = 'af7cb9abc3';
const VERSION = '365bf01e62';
const VERSION = '579e57890a';
// HASH: 파일마다 지문(tools/build.py 가 적음, index.html 의 ?v= 와 같은 값). 새 버전이 깔릴 때 지문이 같은 파일은 다시 받지 않고 옛 저장본에서 옮김
const HASH = {"./js/feat-mathnote.js":"5e2e33ab","./mathquiz/ids.json":"cc86726e","./mathquiz/tfx.js":"f77b58be","./mathquiz/katex/katex.min.js":"dc84b296","./mathquiz/katex/katex.min.css":"505d5f82","./mathquiz/katex/fonts/KaTeX_AMS-Regular.woff2":"0cdd387c","./mathquiz/katex/fonts/KaTeX_Caligraphic-Bold.woff2":"de7701e4","./mathquiz/katex/fonts/KaTeX_Caligraphic-Regular.woff2":"5d53e70a","./mathquiz/katex/fonts/KaTeX_Fraktur-Bold.woff2":"74444efd","./mathquiz/katex/fonts/KaTeX_Fraktur-Regular.woff2":"51814d27","./mathquiz/katex/fonts/KaTeX_Main-Bold.woff2":"0f60d1b8","./mathquiz/katex/fonts/KaTeX_Main-BoldItalic.woff2":"99cd42a3","./mathquiz/katex/fonts/KaTeX_Main-Italic.woff2":"97479ca6","./mathquiz/katex/fonts/KaTeX_Main-Regular.woff2":"c2342cd8","./mathquiz/katex/fonts/KaTeX_Math-BoldItalic.woff2":"dc47344d","./mathquiz/katex/fonts/KaTeX_Math-Italic.woff2":"7af58c5e","./mathquiz/katex/fonts/KaTeX_SansSerif-Bold.woff2":"e99ae511","./mathquiz/katex/fonts/KaTeX_SansSerif-Italic.woff2":"00b26ac8","./mathquiz/katex/fonts/KaTeX_SansSerif-Regular.woff2":"68e8c73e","./mathquiz/katex/fonts/KaTeX_Script-Regular.woff2":"036d4e95","./mathquiz/katex/fonts/KaTeX_Size1-Regular.woff2":"6b47c401","./mathquiz/katex/fonts/KaTeX_Size2-Regular.woff2":"d04c5421","./mathquiz/katex/fonts/KaTeX_Size3-Regular.woff2":"73d59127","./mathquiz/katex/fonts/KaTeX_Size4-Regular.woff2":"a4af7d41","./mathquiz/katex/fonts/KaTeX_Typewriter-Regular.woff2":"71d517d6","./manifest.webmanifest":"c1bea3b8","./icon.svg":"0d8ee383","./icon.png":"c030c673","./icons/icon-192.png":"f9c94f17","./icons/icon-512.png":"83c78f6a","./css/tokens.css":"d96abc06","./css/app.css":"bc497fc6","./css/theme-light.css":"fd3c65e1","./css/premium.css":"6af964ba","./css/feat-now.css":"98a36a90","./css/feat-cards.css":"f09281f1","./css/stats.css":"d28b041e","./css/ui-home.css":"4a20ac9c","./fonts/pretendard/pretendard.css":"bb69c4c4","./css/feat-tabs5.css":"3ece3568","./css/feat-roadmap.css":"9816bb51","./css/feat-coach.css":"af5c6b05","./css/feat-quiz.css":"9e8ebe44","./css/feat-lec.css":"ee67731e","./css/learn-stats.css":"c59ae8c1","./css/feat-mathcard.css":"28496eb3","./css/feat-ux5.css":"ab8bb17e","./css/qprint.css":"e0aa52b9","./css/mobile-fit.css":"fa97a903","./css/feat-auto.css":"8541c2db","./css/feat-timer.css":"472d1971","./js/core.js":"f9fda015","./js/format.js":"c8f10b63","./js/render.js":"dc5529e8","./js/plan.js":"98042636","./js/timetable.js":"19fd3d04","./js/insights.js":"862bbe83","./js/ypt-api.js":"5c753cf2","./js/cheers.js":"1e24a842","./js/booktoc.js":"4995b4ff","./js/extras.js":"3f6bd435","./js/feat-books.js":"1db1e1ad","./js/today.js":"e450d995","./js/more5.js":"d901368e","./js/more6.js":"6857da17","./js/more7.js":"b8e692cb","./js/more8.js":"2bd39b35","./js/more9.js":"da8c0985","./js/feat-now.js":"3f7fc4b5","./js/feat-cards.js":"1ea0fee0","./js/ui-home.js":"af2487f7","./js/changelog.js":"904fa7c8","./js/stats-10.js":"07a36b8d","./js/stats-11.js":"2fa86a85","./js/stats-12.js":"1fe1171c","./js/stats-13.js":"def95031","./js/feat-idioms.js":"6c257979","./js/feat-roadmap.js":"3166b053","./js/feat-coach.js":"4bd02c24","./js/feat-home-books.js":"a689a9f3","./js/feat-quiz.js":"31e9c7e5","./js/feat-autotime.js":"5a50b12a","./js/feat-timer.js":"590f6270","./js/feat-push.js":"d49a98fa","./js/feat-auto.js":"95ab5663","./js/auto-err.js":"9e94fbb0","./js/feat-todayen.js":"c0edb2ef","./js/feat-p21.js":"dda4face","./js/lec-data.js":"6082391d","./js/lec-data-en.js":"aa87f361","./js/feat-lec.js":"45c27701","./js/merge9.js":"4b2304cb","./js/feat-rec5.js":"3222ef78","./js/feat-tabs5.js":"0de76fd3","./js/mathcard-data.js":"ac11f98c","./js/feat-mathcard.js":"46773372","./js/learn-stats.js":"39fb6c72","./js/feat-ux5.js":"197ed300","./js/app.js":"640a7bf4","./js/qprint.js":"8df6fd96","./quiz/bank.js":"ce30f073","./quiz/bank2.js":"d94b7564","./quiz/books.js":"b5105b3d","./quiz/boost.js":"a859437f","./quiz/examrefs.js":"e9ae62cd","./quiz/idioms.js":"38568fdb","./quiz/starter.js":"d871554a","./quiz/subs.js":"967a722a","./quiz/v5data.js":"9eb2ed1e","./quiz/whyx.js":"19634f40","./quiz/whyx2.js":"f3523cfb","./quiz/catmap.json":"46f8a76c","./quiz/idiomlist.json":"9f24fd4b"};
const HASH = {"./js/feat-mathnote.js":"5e2e33ab","./mathquiz/ids.json":"cc86726e","./mathquiz/tfx.js":"f77b58be","./mathquiz/katex/katex.min.js":"dc84b296","./mathquiz/katex/katex.min.css":"505d5f82","./mathquiz/katex/fonts/KaTeX_AMS-Regular.woff2":"0cdd387c","./mathquiz/katex/fonts/KaTeX_Caligraphic-Bold.woff2":"de7701e4","./mathquiz/katex/fonts/KaTeX_Caligraphic-Regular.woff2":"5d53e70a","./mathquiz/katex/fonts/KaTeX_Fraktur-Bold.woff2":"74444efd","./mathquiz/katex/fonts/KaTeX_Fraktur-Regular.woff2":"51814d27","./mathquiz/katex/fonts/KaTeX_Main-Bold.woff2":"0f60d1b8","./mathquiz/katex/fonts/KaTeX_Main-BoldItalic.woff2":"99cd42a3","./mathquiz/katex/fonts/KaTeX_Main-Italic.woff2":"97479ca6","./mathquiz/katex/fonts/KaTeX_Main-Regular.woff2":"c2342cd8","./mathquiz/katex/fonts/KaTeX_Math-BoldItalic.woff2":"dc47344d","./mathquiz/katex/fonts/KaTeX_Math-Italic.woff2":"7af58c5e","./mathquiz/katex/fonts/KaTeX_SansSerif-Bold.woff2":"e99ae511","./mathquiz/katex/fonts/KaTeX_SansSerif-Italic.woff2":"00b26ac8","./mathquiz/katex/fonts/KaTeX_SansSerif-Regular.woff2":"68e8c73e","./mathquiz/katex/fonts/KaTeX_Script-Regular.woff2":"036d4e95","./mathquiz/katex/fonts/KaTeX_Size1-Regular.woff2":"6b47c401","./mathquiz/katex/fonts/KaTeX_Size2-Regular.woff2":"d04c5421","./mathquiz/katex/fonts/KaTeX_Size3-Regular.woff2":"73d59127","./mathquiz/katex/fonts/KaTeX_Size4-Regular.woff2":"a4af7d41","./mathquiz/katex/fonts/KaTeX_Typewriter-Regular.woff2":"71d517d6","./manifest.webmanifest":"c1bea3b8","./icon.svg":"0d8ee383","./icon.png":"c030c673","./icons/icon-192.png":"f9c94f17","./icons/icon-512.png":"83c78f6a","./css/tokens.css":"d96abc06","./css/app.css":"bc497fc6","./css/theme-light.css":"fd3c65e1","./css/premium.css":"6af964ba","./css/feat-now.css":"98a36a90","./css/feat-cards.css":"f09281f1","./css/stats.css":"d28b041e","./css/ui-home.css":"4a20ac9c","./fonts/pretendard/pretendard.css":"bb69c4c4","./css/feat-tabs5.css":"3ece3568","./css/feat-roadmap.css":"9816bb51","./css/feat-coach.css":"af5c6b05","./css/feat-quiz.css":"9e8ebe44","./css/feat-lec.css":"ee67731e","./css/learn-stats.css":"c59ae8c1","./css/feat-mathcard.css":"28496eb3","./css/feat-ux5.css":"ab8bb17e","./css/qprint.css":"e0aa52b9","./css/mobile-fit.css":"fa97a903","./css/feat-auto.css":"8541c2db","./css/feat-timer.css":"472d1971","./js/core.js":"f9fda015","./js/format.js":"c8f10b63","./js/render.js":"dc5529e8","./js/plan.js":"98042636","./js/timetable.js":"19fd3d04","./js/insights.js":"862bbe83","./js/ypt-api.js":"5c753cf2","./js/cheers.js":"1e24a842","./js/booktoc.js":"4995b4ff","./js/extras.js":"3f6bd435","./js/feat-books.js":"1db1e1ad","./js/today.js":"e450d995","./js/more5.js":"d901368e","./js/more6.js":"6857da17","./js/more7.js":"b8e692cb","./js/more8.js":"2bd39b35","./js/more9.js":"da8c0985","./js/feat-now.js":"3f7fc4b5","./js/feat-cards.js":"1ea0fee0","./js/ui-home.js":"af2487f7","./js/changelog.js":"904fa7c8","./js/stats-10.js":"07a36b8d","./js/stats-11.js":"2fa86a85","./js/stats-12.js":"1fe1171c","./js/stats-13.js":"def95031","./js/feat-idioms.js":"6c257979","./js/feat-roadmap.js":"3166b053","./js/feat-coach.js":"4bd02c24","./js/feat-home-books.js":"a689a9f3","./js/feat-quiz.js":"31e9c7e5","./js/feat-autotime.js":"5a50b12a","./js/feat-timer.js":"b0192946","./js/feat-push.js":"a1eef696","./js/feat-auto.js":"95ab5663","./js/auto-err.js":"9e94fbb0","./js/feat-todayen.js":"c0edb2ef","./js/feat-p21.js":"dda4face","./js/lec-data.js":"6082391d","./js/lec-data-en.js":"aa87f361","./js/feat-lec.js":"45c27701","./js/merge9.js":"4b2304cb","./js/feat-rec5.js":"3222ef78","./js/feat-tabs5.js":"0de76fd3","./js/mathcard-data.js":"ac11f98c","./js/feat-mathcard.js":"46773372","./js/learn-stats.js":"39fb6c72","./js/feat-ux5.js":"197ed300","./js/app.js":"640a7bf4","./js/qprint.js":"8df6fd96","./quiz/bank.js":"ce30f073","./quiz/bank2.js":"d94b7564","./quiz/books.js":"b5105b3d","./quiz/boost.js":"a859437f","./quiz/examrefs.js":"e9ae62cd","./quiz/idioms.js":"38568fdb","./quiz/starter.js":"d871554a","./quiz/subs.js":"967a722a","./quiz/v5data.js":"9eb2ed1e","./quiz/whyx.js":"19634f40","./quiz/whyx2.js":"f3523cfb","./quiz/catmap.json":"46f8a76c","./quiz/idiomlist.json":"9f24fd4b"};
const HASH = {"./js/feat-mathnote.js":"5e2e33ab","./mathquiz/ids.json":"cc86726e","./mathquiz/tfx.js":"f77b58be","./mathquiz/katex/katex.min.js":"dc84b296","./mathquiz/katex/katex.min.css":"505d5f82","./mathquiz/katex/fonts/KaTeX_AMS-Regular.woff2":"0cdd387c","./mathquiz/katex/fonts/KaTeX_Caligraphic-Bold.woff2":"de7701e4","./mathquiz/katex/fonts/KaTeX_Caligraphic-Regular.woff2":"5d53e70a","./mathquiz/katex/fonts/KaTeX_Fraktur-Bold.woff2":"74444efd","./mathquiz/katex/fonts/KaTeX_Fraktur-Regular.woff2":"51814d27","./mathquiz/katex/fonts/KaTeX_Main-Bold.woff2":"0f60d1b8","./mathquiz/katex/fonts/KaTeX_Main-BoldItalic.woff2":"99cd42a3","./mathquiz/katex/fonts/KaTeX_Main-Italic.woff2":"97479ca6","./mathquiz/katex/fonts/KaTeX_Main-Regular.woff2":"c2342cd8","./mathquiz/katex/fonts/KaTeX_Math-BoldItalic.woff2":"dc47344d","./mathquiz/katex/fonts/KaTeX_Math-Italic.woff2":"7af58c5e","./mathquiz/katex/fonts/KaTeX_SansSerif-Bold.woff2":"e99ae511","./mathquiz/katex/fonts/KaTeX_SansSerif-Italic.woff2":"00b26ac8","./mathquiz/katex/fonts/KaTeX_SansSerif-Regular.woff2":"68e8c73e","./mathquiz/katex/fonts/KaTeX_Script-Regular.woff2":"036d4e95","./mathquiz/katex/fonts/KaTeX_Size1-Regular.woff2":"6b47c401","./mathquiz/katex/fonts/KaTeX_Size2-Regular.woff2":"d04c5421","./mathquiz/katex/fonts/KaTeX_Size3-Regular.woff2":"73d59127","./mathquiz/katex/fonts/KaTeX_Size4-Regular.woff2":"a4af7d41","./mathquiz/katex/fonts/KaTeX_Typewriter-Regular.woff2":"71d517d6","./manifest.webmanifest":"c1bea3b8","./icon.svg":"0d8ee383","./icon.png":"c030c673","./icons/icon-192.png":"f9c94f17","./icons/icon-512.png":"83c78f6a","./css/tokens.css":"d96abc06","./css/app.css":"bc497fc6","./css/theme-light.css":"fd3c65e1","./css/premium.css":"6af964ba","./css/feat-now.css":"98a36a90","./css/feat-cards.css":"f09281f1","./css/stats.css":"d28b041e","./css/ui-home.css":"4a20ac9c","./fonts/pretendard/pretendard.css":"bb69c4c4","./css/feat-tabs5.css":"3ece3568","./css/feat-roadmap.css":"9816bb51","./css/feat-coach.css":"af5c6b05","./css/feat-quiz.css":"9e8ebe44","./css/feat-lec.css":"ee67731e","./css/learn-stats.css":"c59ae8c1","./css/feat-mathcard.css":"28496eb3","./css/feat-ux5.css":"ab8bb17e","./css/qprint.css":"e0aa52b9","./css/mobile-fit.css":"fa97a903","./css/feat-auto.css":"8541c2db","./css/feat-timer.css":"472d1971","./js/core.js":"f9fda015","./js/format.js":"c8f10b63","./js/render.js":"dc5529e8","./js/plan.js":"98042636","./js/timetable.js":"19fd3d04","./js/insights.js":"862bbe83","./js/ypt-api.js":"5c753cf2","./js/cheers.js":"1e24a842","./js/booktoc.js":"4995b4ff","./js/extras.js":"3f6bd435","./js/feat-books.js":"1db1e1ad","./js/today.js":"e450d995","./js/more5.js":"d901368e","./js/more6.js":"6857da17","./js/more7.js":"b8e692cb","./js/more8.js":"2bd39b35","./js/more9.js":"da8c0985","./js/feat-now.js":"3f7fc4b5","./js/feat-cards.js":"1ea0fee0","./js/ui-home.js":"af2487f7","./js/changelog.js":"904fa7c8","./js/stats-10.js":"07a36b8d","./js/stats-11.js":"2fa86a85","./js/stats-12.js":"1fe1171c","./js/stats-13.js":"def95031","./js/feat-idioms.js":"6c257979","./js/feat-roadmap.js":"3166b053","./js/feat-coach.js":"4bd02c24","./js/feat-home-books.js":"a689a9f3","./js/feat-quiz.js":"31e9c7e5","./js/feat-autotime.js":"5a50b12a","./js/feat-timer.js":"b0192946","./js/feat-push.js":"821ffc3c","./js/feat-auto.js":"95ab5663","./js/auto-err.js":"9e94fbb0","./js/feat-todayen.js":"c0edb2ef","./js/feat-p21.js":"dda4face","./js/lec-data.js":"6082391d","./js/lec-data-en.js":"aa87f361","./js/feat-lec.js":"45c27701","./js/merge9.js":"4b2304cb","./js/feat-rec5.js":"3222ef78","./js/feat-tabs5.js":"0de76fd3","./js/mathcard-data.js":"ac11f98c","./js/feat-mathcard.js":"46773372","./js/learn-stats.js":"39fb6c72","./js/feat-ux5.js":"197ed300","./js/app.js":"640a7bf4","./js/qprint.js":"8df6fd96","./quiz/bank.js":"ce30f073","./quiz/bank2.js":"d94b7564","./quiz/books.js":"b5105b3d","./quiz/boost.js":"a859437f","./quiz/examrefs.js":"e9ae62cd","./quiz/idioms.js":"38568fdb","./quiz/starter.js":"d871554a","./quiz/subs.js":"967a722a","./quiz/v5data.js":"9eb2ed1e","./quiz/whyx.js":"19634f40","./quiz/whyx2.js":"f3523cfb","./quiz/catmap.json":"46f8a76c","./quiz/idiomlist.json":"9f24fd4b"};
const CORE = `ypt-core-${VERSION}`, FONTS = 'ypt-fonts-v1', HASH_KEY = './__hash.json';
const FILES = [
  './js/feat-mathnote.js', './mathquiz/index.html', './mathquiz/ids.json', './mathquiz/tfx.js', './mathquiz/katex/katex.min.js', './mathquiz/katex/katex.min.css', './mathquiz/katex/fonts/KaTeX_AMS-Regular.woff2', './mathquiz/katex/fonts/KaTeX_Caligraphic-Bold.woff2', './mathquiz/katex/fonts/KaTeX_Caligraphic-Regular.woff2', './mathquiz/katex/fonts/KaTeX_Fraktur-Bold.woff2', './mathquiz/katex/fonts/KaTeX_Fraktur-Regular.woff2', './mathquiz/katex/fonts/KaTeX_Main-Bold.woff2', './mathquiz/katex/fonts/KaTeX_Main-BoldItalic.woff2', './mathquiz/katex/fonts/KaTeX_Main-Italic.woff2', './mathquiz/katex/fonts/KaTeX_Main-Regular.woff2', './mathquiz/katex/fonts/KaTeX_Math-BoldItalic.woff2', './mathquiz/katex/fonts/KaTeX_Math-Italic.woff2', './mathquiz/katex/fonts/KaTeX_SansSerif-Bold.woff2', './mathquiz/katex/fonts/KaTeX_SansSerif-Italic.woff2', './mathquiz/katex/fonts/KaTeX_SansSerif-Regular.woff2', './mathquiz/katex/fonts/KaTeX_Script-Regular.woff2', './mathquiz/katex/fonts/KaTeX_Size1-Regular.woff2', './mathquiz/katex/fonts/KaTeX_Size2-Regular.woff2', './mathquiz/katex/fonts/KaTeX_Size3-Regular.woff2', './mathquiz/katex/fonts/KaTeX_Size4-Regular.woff2', './mathquiz/katex/fonts/KaTeX_Typewriter-Regular.woff2',
  './', './index.html', './manifest.webmanifest', './icon.svg', './icon.png', './icons/icon-192.png', './icons/icon-512.png',
  './css/tokens.css', './css/app.css', './css/theme-light.css', './css/premium.css', './css/feat-now.css', './css/feat-cards.css', './css/stats.css', './css/ui-home.css', './fonts/pretendard/pretendard.css', './css/feat-tabs5.css', './css/feat-roadmap.css', './css/feat-coach.css', './css/feat-quiz.css', './css/feat-lec.css', './css/learn-stats.css', './css/feat-mathcard.css', './css/feat-ux5.css', './css/qprint.css', './css/mobile-fit.css', './css/feat-auto.css', './css/feat-timer.css',
  './js/core.js', './js/format.js', './js/render.js', './js/plan.js', './js/timetable.js', './js/insights.js', './js/ypt-api.js', './js/cheers.js', './js/booktoc.js', './js/extras.js', './js/feat-books.js', './js/today.js', './js/more5.js', './js/more6.js', './js/more7.js', './js/more8.js', './js/more9.js', './js/feat-now.js', './js/feat-cards.js', './js/ui-home.js', './js/changelog.js', './js/stats-10.js', './js/stats-11.js', './js/stats-12.js', './js/stats-13.js', './js/feat-idioms.js', './js/feat-roadmap.js', './js/feat-coach.js', './js/feat-home-books.js', './js/feat-quiz.js', './js/feat-autotime.js', './js/feat-timer.js', './js/feat-push.js', './js/feat-auto.js', './js/auto-err.js', './js/feat-todayen.js', './js/feat-p21.js', './js/lec-data.js', './js/lec-data-en.js', './js/feat-lec.js', './js/merge9.js', './js/feat-rec5.js', './js/feat-tabs5.js', './js/mathcard-data.js', './js/feat-mathcard.js', './js/learn-stats.js', './js/feat-ux5.js', './js/app.js', './qprint.html', './js/qprint.js',
  './quiz/index.html', './quiz/bank.js', './quiz/bank2.js', './quiz/books.js', './quiz/boost.js', './quiz/examrefs.js', './quiz/idioms.js', './quiz/starter.js', './quiz/subs.js', './quiz/v5data.js', './quiz/whyx.js', './quiz/whyx2.js', './quiz/catmap.json', './quiz/idiomlist.json',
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
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CORE && k !== FONTS).map(k => caches.delete(k))))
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
