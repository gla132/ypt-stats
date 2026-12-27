// 🗓 홈 시간 띠: 계획(칠하기)·실제 두 줄 + 통계 '계획 실행률' (Yoon 2026-12-27)
// - 계획은 '내 시간표'(localStorage yp-tt)와 같은 저장소를 씀. 따로 저장하지 않음
// - 10분 칸을 눌러/쓸어 칠하면 시간표 칸(s,e,sub)으로 합쳐져 saveTt 로 저장 → 시간표 화면·실행률도 바로 같이 바뀜
// - 실제는 기존 기록(d.habits.blocksByDay). 지난 날 계획도 보존(timetable.js saveTt 보관 400일)
(function pbSetup() {
  const hv = document.getElementById('hourView'), btn = document.getElementById('hvBtn');
  if (!hv || !btn) return;
  hv.insertAdjacentHTML('beforebegin', '<div id="pbBox" class="pb" hidden></div>');
  const box = document.getElementById('pbBox');
  let last = null, off = 0, paint = false, tool = null, cells = null, dayKey = '';
  const CELL = 10, N = 144;

  const dayOf = d => addDays(d.period.end, off);
  const planRows = day => (ttSaved()[day] || []).slice().sort((a, b) => a.s - b.s);
  const actBlocks = (d, day) => (d.habits && d.habits.blocksByDay[day]) || [];
  const rowsToCells = rows => { const c = Array(N).fill(null); rows.forEach(r => { for (let i = Math.max(0, Math.floor(r.s / CELL)); i < Math.min(N, Math.ceil(r.e / CELL)); i++) { const a = i * CELL, ov = Math.min(r.e, a + CELL) - Math.max(r.s, a); if (ov >= 5) c[i] = r.sub; } }); return c; };
  const cellsToRows = c => { const out = []; let cur = null; c.forEach((s, i) => { if (s && cur && cur.sub === s && cur.e === i * CELL) cur.e += CELL; else { cur = s ? { s: i * CELL, e: i * CELL + CELL, sub: s } : null; if (cur) out.push(cur); } }); return out; };
  const actCells = blocks => Array.from({ length: N }, (_, i) => { const a = i * CELL, b = a + CELL; return blocks.some(x => Math.min(b, x.e) - Math.max(a, x.s) >= 5); });
  const pct = x => (x / 1440 * 100).toFixed(2) + '%';

  function bars(rows, blocks, now) {
    const seg = (list, sub) => list.map(b => `<i style="left:${pct(b.s)};width:${pct(Math.max(3, b.e - b.s))};background:${subjectColor(sub(b))}"></i>`).join('');
    const nowI = now != null ? `<u class="pb-now" style="left:${pct(now)}"></u>` : '';
    return `<div class="pb-bar"><span>계획</span><div class="pb-track${rows.length ? '' : ' empty'}">${seg(rows, b => b.sub)}${nowI}${rows.length ? '' : '<em>비어 있어요</em>'}</div></div>
      <div class="pb-bar"><span>실제</span><div class="pb-track">${seg(blocks, b => b.subject)}${nowI}</div></div>
      <div class="pb-axis"><span>5AM</span><span>11AM</span><span>5PM</span><span>11PM</span><span>5AM</span></div>`;
  }
  function grid(d, day, rows, blocks) {
    const c = cells || rowsToCells(rows), a = actCells(blocks);
    const used = [...c.keys(), ...a.keys()].filter(i => c[i] || a[i]).map(i => Math.floor(i / 6));
    const lo = Math.min(2, ...(used.length ? used : [2])), hi = Math.max(18, ...(used.length ? used : [18]));
    const subs = subjList(d);
    let h = `<div class="pb-chips" role="radiogroup" aria-label="칠할 과목">${subs.map(k => `<button type="button" role="radio" aria-checked="${tool === k}" class="pb-chip${tool === k ? ' on' : ''}" data-tool="${esc(k)}"><i style="background:${subjectColor(k)}"></i>${esc(k)}</button>`).join('')}<button type="button" role="radio" aria-checked="${tool === '' }" class="pb-chip${tool === '' ? ' on' : ''}" data-tool="">✕ 지우개</button></div>
      <div class="pb-grid" id="pbGrid"><b></b>${[0, 1, 2, 3, 4, 5].map(m => `<b>:${m}0</b>`).join('')}`;
    for (let r = lo; r <= hi; r++) {
      h += `<b>${ampm((r + DAY_START) % 24)}</b>`;
      for (let m = 0; m < 6; m++) { const i = r * 6 + m; h += `<u data-i="${i}" class="${a[i] ? 'a' : ''}"${c[i] ? ` style="background:${subjectColor(c[i])}"` : ''}></u>`; }
    }
    return h + '</div><p class="mute pb-note">칸을 누르거나 쓸어서 칠해요. 이미 칠한 과목 위를 누르면 지워져요. 아래 초록 줄 = 실제 공부.</p>';
  }
  function bindGrid(d, day) {
    const g = document.getElementById('pbGrid'); if (!g) return;
    let mode = null, dirty = false;
    const apply = el => {
      const u = el && el.closest && el.closest('u[data-i]'); if (!u || !g.contains(u)) return;
      const i = +u.dataset.i, want = mode === 'erase' ? null : tool;
      if (cells[i] === want) return;
      cells[i] = want; dirty = true; u.style.background = want ? subjectColor(want) : '';
    };
    g.addEventListener('pointerdown', e => {
      if (tool == null) { pbSay('위에서 칠할 과목이나 지우개를 먼저 골라요'); return; }
      const u = e.target.closest('u[data-i]'); if (!u) return;
      mode = (tool === '' || cells[+u.dataset.i] === tool) ? 'erase' : 'paint';
      g.setPointerCapture(e.pointerId); apply(u); e.preventDefault();
    });
    g.addEventListener('pointermove', e => { if (mode) apply(document.elementFromPoint(e.clientX, e.clientY)); });
    const end = () => { if (!mode) return; mode = null; if (dirty) { dirty = false; commit(d, day); } };
    g.addEventListener('pointerup', end); g.addEventListener('pointercancel', end);
  }
  function pbSay(t) { const m = box.querySelector('.pb-msg'); if (m) m.textContent = t; }
  function commit(d, day) {
    saveTt(day, cellsToRows(cells));
    cells = null;
    try { if (typeof renderMyTt === 'function') { renderMyTt(d); renderTimetable(d); renderExec(d); } } catch (e) { console.warn(e); }
    draw(); pbStatsDraw();
  }
  function draw() {
    if (!last) return;
    const d = last, day = dayOf(d), rows = planRows(day), blocks = actBlocks(d, day);
    if (dayKey !== day) { cells = null; dayKey = day; }
    const E = rows.length ? execFor(d, day) : null, isToday = off === 0;
    const md = `${+day.slice(5, 7)}/${+day.slice(8)} (${wdOf(day)})`;
    const sum = E ? `계획 ${hm(E.total)} · 실제 ${hm(E.done)} · 실행률 <b class="${E.rate >= .8 ? 'up' : E.rate < .5 ? 'down' : ''}">${Math.round(E.rate * 100)}%</b> · 시간 지킴 ${Math.round(E.onTime * 100)}%` : '계획이 없어요. ✏️ 칠하기로 계획을 세워 보세요';
    box.innerHTML = `<div class="pb-head"><button type="button" class="pb-nav" data-nav="-1" aria-label="전날">‹</button><b>${isToday ? '오늘' : md}</b>${isToday ? '' : ''}<button type="button" class="pb-nav" data-nav="1" aria-label="다음날"${off >= 1 ? ' disabled' : ''}>›</button>
        <button type="button" class="pb-paint${paint ? ' on' : ''}" data-paint>${paint ? '✓ 완료' : '✏️ 계획 칠하기'}</button></div>
      ${bars(rows, blocks, isToday ? nowMin5() : null)}
      <p class="pb-sum">${sum}</p><p class="pb-msg mute" role="status"></p>${paint ? grid(d, day, rows, blocks) : ''}`;
    if (paint) bindGrid(d, day);
    if (paint && !cells) cells = rowsToCells(rows);
  }
  box.addEventListener('click', e => {
    const n = e.target.closest('[data-nav]'); if (n) { off = Math.min(1, off + +n.dataset.nav); cells = null; return draw(); }
    if (e.target.closest('[data-paint]')) { paint = !paint; cells = null; return draw(); }
    const t = e.target.closest('[data-tool]'); if (t) { tool = t.dataset.tool; box.querySelectorAll('.pb-chip').forEach(b => { const on = b.dataset.tool === tool; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); }); }
  });
  new MutationObserver(() => { box.hidden = hv.hidden; if (!hv.hidden) draw(); }).observe(hv, { attributes: true, attributeFilter: ['hidden'] });

  // ---------- 기록 › 통계: 계획 실행률 · 어떤 날이 잘 되는지 ----------
  document.body.insertAdjacentHTML('beforeend', `<section data-page="stats" data-ord="0.7" class="card" id="secPlanRate" data-hk="계획 실행률"><h2>📅 계획 실행률</h2><div id="prBody"></div></section>`);
  const prBox = document.getElementById('prBody');
  const pctS = v => Math.round(v * 100);
  function pbStatsDraw() {
    const d = last || (typeof data !== 'undefined' ? data : null); if (!d || !d.habits) return;
    const p = d.period, first = addDays(p.end, -(p.days - 1));
    const days = Object.keys(ttSaved()).filter(x => x >= first && x < p.end).sort().map(x => execFor(d, x)).filter(x => x && x.total >= 30);
    if (days.length < 3) { prBox.innerHTML = `<p class="mute">홈 시간 띠를 눌러 계획을 칠한 날이 3일 이상 모이면 실행률과 잘 되는 날 패턴을 보여줘요. (지금 ${days.length}일)</p>`; return; }
    const avg = a => a.reduce((x, y) => x + y, 0) / a.length;
    const rate = avg(days.map(x => x.rate)), tm = avg(days.map(x => x.onTime));
    const hit = days.filter(x => x.rate >= .8).length;
    const wd = '월화수목금토일'.split('').map(w => { const L = days.filter(x => wdOf(x.day) === w); return { w, n: L.length, r: L.length ? avg(L.map(x => x.rate)) : null }; });
    const ok = wd.filter(x => x.n >= 2), best = ok.length > 1 ? ok.reduce((a, b) => b.r > a.r ? b : a) : null, worst = ok.length > 1 ? ok.reduce((a, b) => b.r < a.r ? b : a) : null;
    // 과목별: 계획한 시간 중 실제로 한 비율
    const subj = {}; days.forEach(x => Object.entries(x.planBy).forEach(([k, v]) => { const o = subj[k] || (subj[k] = { pl: 0, dn: 0 }); o.pl += v; o.dn += Math.min(v, x.actual[k] || 0); }));
    const subjL = Object.entries(subj).filter(([, o]) => o.pl >= 60).map(([k, o]) => ({ k, r: o.dn / o.pl, pl: o.pl })).sort((a, b) => b.r - a.r);
    // 시간대별: 계획 칸 시작 시각(오전/오후/저녁/밤)에 그 과목을 한 비율
    const B = [['오전', 0, 420], ['오후', 420, 780], ['저녁', 780, 1020], ['밤', 1020, 1440]], tb = B.map(() => ({ pl: 0, dn: 0 }));
    days.forEach(x => { const blocks = actBlocks(d, x.day); (ttSaved()[x.day] || []).forEach(r => { const i = B.findIndex(b => r.s >= b[1] && r.s < b[2]); if (i < 0) return; tb[i].pl += r.e - r.s; tb[i].dn += blocks.filter(b => b.subject === r.sub).reduce((a, b) => a + Math.max(0, Math.min(r.e, b.e) - Math.max(r.s, b.s)), 0); }); });
    const tbL = B.map((b, i) => ({ k: b[0], r: tb[i].pl ? Math.min(1, tb[i].dn / tb[i].pl) : null, pl: tb[i].pl })).filter(x => x.pl >= 60);
    const recent = days.slice(-7), prev = days.slice(-14, -7);
    const trend = recent.length >= 3 && prev.length >= 3 ? avg(recent.map(x => x.rate)) - avg(prev.map(x => x.rate)) : null;
    const planAvg = avg(days.map(x => x.total)), doneAvg = avg(days.map(x => x.done));
    const barRow = (label, r, n, mark) => `<div class="pr-row${mark ? ' ' + mark : ''}"><span>${label}</span><div class="pr-track"><i style="width:${r == null ? 0 : Math.min(100, pctS(r))}%"></i></div><b>${r == null ? '-' : pctS(r) + '%'}</b>${n != null ? `<small>${n}일</small>` : ''}</div>`;
    const tips = [];
    if (best && worst && best.w !== worst.w) tips.push(`<b>${best.w}요일</b>이 가장 잘 지켜지고(${pctS(best.r)}%) <b>${worst.w}요일</b>이 가장 약해요(${pctS(worst.r)}%). 약한 요일은 계획을 ${hm(Math.round(planAvg * .8))} 안팎으로 줄여 보세요.`);
    if (doneAvg < planAvg * .75) tips.push(`계획은 하루 평균 ${hm(Math.round(planAvg))}, 실제로 채운 건 ${hm(Math.round(doneAvg))}이에요. 계획이 조금 빡빡할 수 있어요.`);
    if (tm < rate - .15) tips.push('시간을 정한 때보다 다른 때 하는 경우가 많아요. 칸을 실제 하는 시각 쪽으로 옮겨 보세요.');
    if (subjL.length > 1) tips.push(`계획대로 잘 되는 과목은 <b>${esc(subjL[0].k)}</b>(${pctS(subjL[0].r)}%), 밀리는 과목은 <b>${esc(subjL[subjL.length - 1].k)}</b>(${pctS(subjL[subjL.length - 1].r)}%)예요.`);
    if (tbL.length > 1) { const bt = tbL.reduce((a, b) => b.r > a.r ? b : a); tips.push(`<b>${bt.k}</b>에 잡은 계획이 가장 잘 지켜져요(${pctS(bt.r)}%).`); }
    prBox.innerHTML = `<div class="pr-top"><div><small>평균 실행률</small><b class="${rate >= .8 ? 'up' : rate < .5 ? 'down' : ''}">${pctS(rate)}%</b></div><div><small>시간 지킴</small><b>${pctS(tm)}%</b></div><div><small>80%↑ 날</small><b>${hit}/${days.length}</b></div>${trend != null ? `<div><small>지난주 대비</small><b class="${trend >= 0 ? 'up' : 'down'}">${trend >= 0 ? '+' : ''}${Math.round(trend * 100)}p</b></div>` : ''}</div>
      <div class="subhead">요일별 <small>계획 칠한 ${days.length}일 기준</small></div>${wd.map(x => barRow(x.w, x.r, x.n, best && x.w === best.w ? 'best' : worst && x.w === worst.w ? 'worst' : '')).join('')}
      ${tbL.length ? `<div class="subhead">시간대별 <small>그 시간대에 잡은 계획을 지킨 비율</small></div>${tbL.map(x => barRow(x.k, x.r)).join('')}` : ''}
      ${subjL.length ? `<div class="subhead">과목별</div>${subjL.map(x => barRow(`<i class="dot" style="background:${subjectColor(x.k)}"></i>${esc(x.k)}`, x.r)).join('')}` : ''}
      ${tips.length ? `<div class="pr-tips">${tips.map(t => `<p>💡 ${t}</p>`).join('')}</div>` : ''}`;
  }
  if (typeof render === 'function') {
    const _pbRender = render;
    render = function (d) { const r = _pbRender.apply(this, arguments); try { last = d; if (!hv.hidden) draw(); pbStatsDraw(); } catch (e) { console.warn(e); } return r; };
  }
})();
