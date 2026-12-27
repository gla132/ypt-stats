// 할 일 범위 자동 맞춤·합치기 (2026-12-27)
// 공부한 범위(어휘 챕터·교재 진도)가 할 일 범위를 넘치면 범위를 늘려 끝내고, 나뉜 할 일은 하나로 합치고, 일부만 했으면 나눠서 남김.
// 저장: yp-todo-fit {날짜:[{id, to, before:[원래 할 일], rest}]} · 계획 항목에 fit:{id, from:[원래 범위]} (되돌리면 nf:true로 다시 안 맞춤)
// yp-voc-range[탭].at {챕터: 날짜} — 그날 끝까지 본 챕터 (feat-home-parts.js hpVocRecord 뒤에 찍음)
(function () {
  const RNG = /(\d+)\s*[~\-–]\s*(\d+)/, ONE = /(\d+)\s*(챕터|Day|day|강|단원|쪽|장|회|Unit|번)/;
  const tfParse = t => {
    let m = RNG.exec(t || ''); if (m && +m[1] <= +m[2]) return { a: +m[1], z: +m[2], re: RNG, txt: m[0] };
    m = ONE.exec(t || ''); if (m) return { a: +m[1], z: +m[1], re: ONE, txt: m[0], unit: m[2] };
    return null;
  };
  const tfTitle = (t, P, a, z) => t.replace(P.re, a === z ? (P.unit ? a + P.unit : String(a)) : `${a}~${z}`);
  const tfRuns = S => { const A = [...S].sort((x, y) => x - y), R = []; A.forEach(n => { const l = R[R.length - 1]; if (l && n === l[1] + 1) l[1] = n; else R.push([n, n]); }); return R; };
  const tfLog = () => xGet('yp-todo-fit', {});
  // 오늘 끝낸 범위: 어휘(파트 voca) + 교재(이름이 제목에 있으면)
  function tfCovered(end) {
    const V = new Set();
    try { Object.values(xGet('yp-voc-range', {})).forEach(r => Object.entries(r.at || {}).forEach(([n, d]) => { if (d === end) V.add(+n); })); } catch {}
    const B = [];
    books().forEach(b => { const S = new Set(); (b.log || []).filter(l => l.date === end).forEach(l => (l.u || []).forEach(u => S.add(u))); if (S.size) B.push({ name: b.name, S }); });
    return { V, B };
  }
  function tfFit(end) {
    const P = myPlan(), L = P[end]; if (!L || !L.length) return false;
    const C = tfCovered(end); if (!C.V.size && !C.B.length) return false;
    const groups = new Map();   // 묶음 키 → {S, items:[{x,P}]}
    L.forEach(x => {
      if (x.done || x.nf || x.fit || x.fitRest) return;
      const p = tfParse(x.title); if (!p) return;
      const book = C.B.find(b => x.title.includes(b.name));
      let key = '', S = null;
      if (book) { key = 'b:' + book.name; S = book.S; }
      else if (C.V.size && typeof hpPartOf === 'function' && hpPartOf({ sub: x.subject, title: x.title }) === 'voca') { key = 'voca'; S = C.V; }
      if (!S) return;
      (groups.get(key) || groups.set(key, { S, items: [] }).get(key)).items.push({ x, p });
    });
    let changed = false; const log = tfLog(); log[end] = log[end] || [];
    groups.forEach(({ S, items }) => {
      const runs = tfRuns(S), inRun = (a, z) => runs.find(r => r[0] <= a && z <= r[1]);
      // 1) 완전히 덮인 것: 같은 연속 구간 안의 할 일은 하나로
      const done = new Set();
      runs.forEach(r => {
        const mine = items.filter(o => !done.has(o) && inRun(o.p.a, o.p.z) === r); if (!mine.length) return;
        const lo = Math.min(r[0], ...mine.map(o => o.p.a)), hi = Math.max(r[1], ...mine.map(o => o.p.z));
        const first = mine[0], id = 'f' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
        const before = mine.map(o => JSON.parse(JSON.stringify(o.x)));
        log[end].push({ id, to: tfTitle(first.x.title, first.p, r[0], r[1]), before });
        first.x.title = tfTitle(first.x.title, first.p, r[0], r[1]); first.x.done = true;
        first.x.fit = { id, from: before.map(b => { const q = tfParse(b.title); return q ? (q.a === q.z ? q.a + '' : q.a + '~' + q.z) : b.title; }) };
        mine.slice(1).forEach(o => { L.splice(L.indexOf(o.x), 1); });
        mine.forEach(o => done.add(o)); changed = true;
      });
      // 2) 앞부분만 한 것: 한 만큼 끝, 남은 건 새 할 일
      items.filter(o => !done.has(o)).forEach(({ x, p }) => {
        let k = p.a - 1; while (k < p.z && S.has(k + 1)) k++;
        if (k < p.a || k >= p.z) return;
        const id = 'f' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), before = [JSON.parse(JSON.stringify(x))];
        const rest = Object.assign({}, x, { title: tfTitle(x.title, p, k + 1, p.z), done: false, fitRest: id });
        log[end].push({ id, to: tfTitle(x.title, p, p.a, k), before, rest: true });
        x.title = tfTitle(x.title, p, p.a, k); x.done = true; x.fit = { id, from: [p.a + '~' + p.z] };
        L.splice(L.indexOf(x) + 1, 0, rest); changed = true;
      });
    });
    if (changed) { savePlan(P); xSet('yp-todo-fit', log); }
    return changed;
  }
  function tfUndo(end, id) {
    const P = myPlan(), L = P[end] || [], log = tfLog(), e = (log[end] || []).find(r => r.id === id); if (!e) return;
    const i = L.findIndex(x => x.fit && x.fit.id === id); if (i < 0) return;
    const back = e.before.map(b => Object.assign({}, b, { nf: true, fit: undefined }));
    L.splice(i, 1, ...back);
    const j = L.findIndex(x => x.fitRest === id); if (j >= 0) L.splice(j, 1);
    savePlan(P); log[end] = log[end].filter(r => r.id !== id); xSet('yp-todo-fit', log);
  }
  // 어휘: 그날 끝까지 본 챕터에 날짜 찍기
  if (typeof hpVocRecord === 'function') {
    const rec0 = hpVocRecord;
    hpVocRecord = function () {
      const r = rec0.apply(this, arguments);
      try {
        const end = data && data.period && data.period.end; if (!end) return r;
        const S = xGet('yp-voc-range', {}); let ch = false;
        Object.values(S).forEach(v => { v.at = v.at || {}; (v.counted || []).forEach(n => { if (v.at[n] !== end) { v.at[n] = end; ch = true; } }); });
        if (ch) xSet('yp-voc-range', S);
      } catch (e) { console.error(e); }
      return r;
    };
  }
  if (typeof renderTodayList === 'function') {
    const td0 = renderTodayList;
    renderTodayList = function (d) {
      try { tfFit(d.period.end); } catch (e) { console.error(e); }
      const r = td0.apply(this, arguments);
      try {
        const end = d.period.end, L = myPlan()[end] || [];
        document.querySelectorAll('#todayBody [data-tk^="p:"]').forEach(c => {
          const x = L[+c.dataset.tk.slice(2)]; if (!x || !x.fit) return;
          const row = c.closest('.ti-row'); if (!row || row.querySelector('.tf-undo')) return;
          const t = row.querySelector('.t'); if (!t) return;
          t.insertAdjacentHTML('beforeend', `<small class="tf-note">✓ 자동 맞춤 · 원래 ${esc(x.fit.from.join(' + '))} <button type="button" class="tf-undo">↩ 되돌리기</button></small>`);
          t.querySelector('.tf-undo').onclick = e => { e.preventDefault(); e.stopPropagation(); tfUndo(end, x.fit.id); if (data) render(data); };
        });
      } catch (e) { console.error(e); }
      return r;
    };
  }
  window.tfFit = tfFit; window.tfUndo = tfUndo;
  if (typeof BK_NAMES === 'object') BK_NAMES['yp-todo-fit'] = '내 계획';
})();
