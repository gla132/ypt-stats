// 🐞 앱 오류 저절로 모으기 (제안 23, 2026-12-21): 다른 파일보다 먼저 불러 처음부터 잡음
// 저장 yp-err [{m 메시지, src 파일:줄, t 마지막 시각, n 횟수, h 화면}] 최대 30개. 홈 '🔗 저절로 된 일' 카드(feat-auto.js)에 '오류 N개 · 복사'
(function () {
  const K = 'yp-err';
  function ypErrAdd(m, src) {
    try {
      m = String(m || '').slice(0, 300); if (!m) return;
      const L = JSON.parse(localStorage.getItem(K) || '[]'), x = L.find(e => e.m === m);
      if (x) { x.n = (x.n || 1) + 1; x.t = Date.now(); x.h = location.hash; }
      else L.unshift({ m, src: String(src || '').slice(0, 160), t: Date.now(), n: 1, h: location.hash });
      L.sort((a, b) => b.t - a.t);
      localStorage.setItem(K, JSON.stringify(L.slice(0, 30)));
    } catch (e) { /* 저장 공간이 꽉 차도 앱은 계속 */ }
  }
  window.ypErrAdd = ypErrAdd;
  window.addEventListener('error', e => { if (e && e.message) ypErrAdd(e.message, `${String(e.filename || '').split('/').pop().split('?')[0]}:${e.lineno || 0}`); });
  window.addEventListener('unhandledrejection', e => { const r = e && e.reason; ypErrAdd('Promise: ' + (r && r.message || r), r && r.stack ? String(r.stack).split('\n')[1] : ''); });
  // 앱 곳곳의 try { } catch (e) { console.warn(e) } 도 오류로 모음 (오류 객체를 넘긴 것만)
  const warn0 = console.warn;
  console.warn = function (...a) { if (a[0] instanceof Error) ypErrAdd(a[0].message, String(a[0].stack || '').split('\n')[1] || ''); return warn0.apply(console, a); };
})();
