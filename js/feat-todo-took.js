// ⏱ 할 일에 '이만큼 걸렸어요' 자동 붙이기 (Yoon 요청 2026-12-27)
// - 새로 저장하지 않음: 이미 쌓인 yp-auto(타이머 tm·퀴즈 en·공식 ma·mc·숙어 id·어휘 vc·독해 rd·단어 테스트 vt) 중 오늘(오전 5시 기준) 덩어리를 그때그때 할 일에 맞춰 보여 줌
// - 규칙: ① 단어 테스트 줄은 같은 줄에서 잰 덩어리(vt, tk 같음)만 그대로 ② 나머지는 '끝낸 할 일'만, 과목이 같은 덩어리 합을 그 과목 끝낸 할 일들이 예상 시간 비율로 나눔(둘 이상이면 '약')
// - 열품타 할 일(ypt)·안 끝낸 할 일에는 안 붙임. yp-auto는 안 바꿈 → 통계 숫자 그대로
function ttkCalc(d, items) {
  const end = d.period.end, L = atList().filter(x => x && x.e > x.s && atDayOf(x.s) === end);
  const mine = new Map(); let pool = L.slice();
  items.forEach(it => {
    if (it.src !== 'test' || !it.done) return;
    const tk = it.tk || it.key, ch = L.filter(x => x.src === 'vt' && x.tk === tk);
    if (!ch.length) return;
    mine.set(it, { m: ch.reduce((a, x) => a + (x.e - x.s) / 60e3, 0), approx: false });
    pool = pool.filter(x => !ch.includes(x));
  });
  const bySub = {};
  items.forEach(it => { if (it.done && it.src !== 'ypt' && !mine.has(it) && it.sub) (bySub[it.sub] = bySub[it.sub] || []).push(it); });
  Object.entries(bySub).forEach(([sub, its]) => {
    const tot = pool.filter(x => x.sub === sub).reduce((a, x) => a + (x.e - x.s) / 60e3, 0); if (tot < 1) return;
    const w = its.map(it => { try { return Math.max(1, typeof itemEst === 'function' ? itemEst(d, it) : 30); } catch { return 30; } }), W = w.reduce((a, b) => a + b, 0);
    its.forEach((it, i) => mine.set(it, { m: tot * w[i] / W, approx: its.length > 1 }));
  });
  return mine;
}
if (typeof todayItems === 'function') {
  const _tk0 = todayItems;
  todayItems = function (d) {
    const items = _tk0.apply(this, arguments);
    try { if (atOn()) ttkCalc(d, items).forEach((v, it) => { const m = Math.round(v.m); if (m >= 1) { it.took = m; it.tookApprox = v.approx; } }); } catch (e) { console.error(e); }
    return items;
  };
}
if (typeof itemRow === 'function') {
  const _tk1 = itemRow;
  itemRow = function (it) {
    const h = _tk1.apply(this, arguments);
    return it && it.took ? h.replace('<span class="src', `<small class="tk-took">⏱ ${it.tookApprox ? '약 ' : ''}${hm(it.took)} 걸렸어요 · 자동</small><span class="src`) : h;
  };
}
// 단어 테스트 덩어리에 어느 할 일인지(tk) 적어 둠
if (typeof atVtStop === 'function') {
  const _tk2 = atVtStop;
  atVtStop = function (keep) {
    const r = typeof atRun === 'function' ? atRun() : null, n0 = atList().length, res = _tk2.apply(this, arguments);
    try { const L = atList(); if (r && r.tk && L.length > n0) { const x = L[L.length - 1]; if (x.src === 'vt' && !x.tk) { x.tk = r.tk; atSave(L); } } } catch (e) { console.error(e); }
    return res;
  };
}
