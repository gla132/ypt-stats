// 🗓 홈 시간 띠: 계획(칠하기)·실제 두 줄 + 통계 '계획 실행률' (Yoon 2026-12-27)
// - 계획은 '내 시간표'(localStorage yp-tt)와 같은 저장소를 씀. 따로 저장하지 않음
// - 10분 칸을 눌러/쓸어 칠하면 시간표 칸(s,e,sub)으로 합쳐져 saveTt 로 저장 → 시간표 화면·실행률도 바로 같이 바뀜
// - 실제는 기존 기록(d.habits.blocksByDay). 지난 날 계획도 보존(timetable.js saveTt 보관 400일)
(function pbSetup() {
  const hv = document.getElementById('hourView'), btn = document.getElementById('hvBtn'), strip = document.getElementById('strip');
  if (!hv || !btn || !strip) return;
  // 한 띠: 평소엔 실제(단색) 한 줄. 열면 연한 계획(과목 색)이 바닥에 깔리고 진한 실제가 그 위에 겹쳐 보임 (Yoon 2026-12-27)
  hv.insertAdjacentHTML('beforebegin', '<div id="pbBox" class="pb" hidden></div>');
  const box = document.getElementById('pbBox'), wrap = strip.parentElement;
  let last = null, paint = false, tool = null, cells = null, opened = false;
  const CELL = 10, N = 144;
  const planRows = day => (ttSaved()[day] || []).slice().sort((a, b) => a.s - b.s);
  const rowsToCells = rows => { const c = Array(N).fill(null); rows.forEach(r => { for (let i = Math.max(0, Math.floor(r.s / CELL)); i < Math.min(N, Math.ceil(r.e / CELL)); i++) { const a = i * CELL, ov = Math.min(r.e, a + CELL) - Math.max(r.s, a); if (ov >= 5) c[i] = r.sub; } }); return c; };
  const cellsToRows = c => { const out = []; let cur = null; c.forEach((s, i) => { if (s && cur && cur.sub === s && cur.e === i * CELL) cur.e += CELL; else { cur = s ? { s: i * CELL, e: i * CELL + CELL, sub: s } : null; if (cur) out.push(cur); } }); return out; };
  const pct = x => (x / 1440 * 100).toFixed(2) + '%';

  // 띠 위에 계획 덧칠(열렸을 때만). render 가 띠를 다시 만들 때마다 다시 얹음
  function drawPlan() {
    strip.querySelectorAll('.pbp, .pb-now').forEach(n => n.remove());
    applyOp(); strip.classList.toggle('pb-open', opened);
    strip.classList.toggle('paint', opened && paint);
    if (!opened || !last) return;
    const rows = cells ? cellsToRows(cells) : planRows(last.period.end);
    // 연한 계획(과목 색)을 바닥에 먼저 칠하고, 진한 실제 기록이 그 위에 겹쳐 보이게 (실제는 띠 안의 앞 순서 i 들)
    strip.insertAdjacentHTML('afterbegin', rows.map(r => `<i class="pbp" style="left:${pct(r.s)};width:${pct(r.e - r.s)};background:${subjectColor(r.sub)}"></i>`).join(''));
    strip.insertAdjacentHTML('beforeend', `<u class="pb-now" style="left:${pct(nowMin5())}"></u>`);
  }
  const pbOp = () => Math.min(80, Math.max(15, +localStorage.getItem('yp-pb-op') || 40));
  const applyOp = () => strip.style.setProperty('--pbop', pbOp() / 100);
  function drawBox() {
    if (!last) return;
    const d = last, day = d.period.end, rows = planRows(day), E = rows.length ? execFor(d, day) : null;
    const sum = E ? `계획 ${hm(E.total)} · 실제 ${hm(E.done)} · 실행률 <b class="${E.rate >= .8 ? 'up' : E.rate < .5 ? 'down' : ''}">${Math.round(E.rate * 100)}%</b> · 시간 지킴 ${Math.round(E.onTime * 100)}%` : '아직 오늘 계획이 없어요. ✏️ 칠하기로 세워 보세요';
    const subs = subjList(d); applyOp();
    box.innerHTML = `<div class="pb-head"><b>연한 색 = 계획 · 진한 막대 = 실제</b><button type="button" class="pb-paint${paint ? ' on' : ''}" data-paint>${paint ? '✓ 완료' : '✏️ 계획 칠하기'}</button></div><p class="pb-sum">${sum}</p><label class="pb-op">계획 진하기 <input type="range" min="15" max="80" step="5" value="${pbOp()}" id="pbOp" aria-label="계획 막대 투명도"><b>${pbOp()}%</b></label>
      ${paint ? `<div class="pb-chips" role="radiogroup" aria-label="칠할 과목">${subs.map(k => `<button type="button" role="radio" aria-checked="${tool === k}" class="pb-chip${tool === k ? ' on' : ''}" data-tool="${esc(k)}"><i style="background:${subjectColor(k)}"></i>${esc(k)}</button>`).join('')}<button type="button" role="radio" aria-checked="${tool === ''}" class="pb-chip${tool === '' ? ' on' : ''}" data-tool="">✕ 지우개</button></div><p class="mute pb-note">과목을 고르고 위 띠를 누르거나 쓸어요(10분 단위). 칠한 과목 위를 다시 누르면 지워져요.</p>` : ''}`;
  }
  // 띠 위에서 누르고 쓸면 10분 칸이 채워짐 (칠하기 켠 때만)
  let mode = null, dirty = false;
  const cellAt = e => { const r = strip.getBoundingClientRect(); return Math.max(0, Math.min(N - 1, Math.floor((e.clientX - r.left) / r.width * N))); };
  const put = i => { const want = mode === 'erase' ? null : tool; if (cells[i] !== want) { cells[i] = want; dirty = true; } };
  strip.addEventListener('pointerdown', e => {
    if (!(opened && paint)) return;
    if (tool == null) { const m = box.querySelector('.pb-note'); if (m) m.textContent = '먼저 위에서 칠할 과목이나 지우개를 골라요'; return; }
    cells = cells || rowsToCells(planRows(last.period.end));
    const i = cellAt(e); mode = (tool === '' || cells[i] === tool) ? 'erase' : 'paint';
    strip.setPointerCapture(e.pointerId); put(i); drawPlan(); e.preventDefault();
  });
  strip.addEventListener('pointermove', e => { if (mode) { put(cellAt(e)); drawPlan(); } });
  const end = () => { if (!mode) return; mode = null; if (dirty) { dirty = false; commit(); } };
  strip.addEventListener('pointerup', end); strip.addEventListener('pointercancel', end);
  // 칠하는 중엔 띠를 눌러도 시간대별 보기가 접히지 않게 (조상에서 먼저 막음)
  wrap.addEventListener('click', e => { if (opened && paint && strip.contains(e.target)) e.stopPropagation(); }, true);
  wrap.addEventListener('keydown', e => { if (opened && paint && strip.contains(e.target)) e.stopPropagation(); }, true);
  function commit() {
    const d = last; saveTt(d.period.end, cellsToRows(cells)); cells = null;
    try { if (typeof renderMyTt === 'function') { renderMyTt(d); renderTimetable(d); renderExec(d); } } catch (e) { console.warn(e); }
    drawPlan(); drawBox(); pbStatsDraw();
  }
  box.addEventListener('input', e => { if (e.target.id === 'pbOp') { localStorage.setItem('yp-pb-op', e.target.value); applyOp(); e.target.nextElementSibling.textContent = e.target.value + '%'; } });
  box.addEventListener('click', e => {
    if (e.target.closest('[data-paint]')) { paint = !paint; cells = null; drawPlan(); return drawBox(); }
    const t = e.target.closest('[data-tool]'); if (t) { tool = t.dataset.tool; drawBox(); }
  });
  new MutationObserver(() => { opened = !hv.hidden; box.hidden = hv.hidden; if (hv.hidden) { paint = false; cells = null; } else drawBox(); drawPlan(); }).observe(hv, { attributes: true, attributeFilter: ['hidden'] });

  // ---------- 기록 › 통계: 계획 실행률 · 어떤 날이 잘 되는지 ----------
  document.body.insertAdjacentHTML('beforeend', `<section data-page="stats" data-ord="0.7" class="card" id="secPlanRate" data-hk="계획 실행률"><h2>📅 계획 실행률</h2><div id="prBody"></div></section>`);
  const prBox = document.getElementById('prBody'); let prTab = 'wd';
  prBox.addEventListener('click', e => { const t = e.target.closest('[data-prt]'); if (t) { prTab = t.dataset.prt; pbStatsDraw(); } });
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
    const TABS = [['wd', '요일별'], ['sj', '과목별'], ['tm', '시간대별']];
    const body = prTab === 'sj' ? (subjL.length ? subjL.map(x => barRow(`<i class="dot" style="background:${subjectColor(x.k)}"></i>${esc(x.k)}`, x.r)).join('') : '<p class="mute">과목별로 볼 만큼 모이면 보여요</p>')
      : prTab === 'tm' ? (tbL.length ? tbL.map(x => barRow(x.k, x.r)).join('') + '<p class="mute pr-cap">그 시간대에 잡은 계획을 지킨 비율</p>' : '<p class="mute">시간대별로 볼 만큼 모이면 보여요</p>')
      : wd.map(x => barRow(x.w, x.r, x.n, best && x.w === best.w ? 'best' : worst && x.w === worst.w ? 'worst' : '')).join('') + `<p class="mute pr-cap">계획 칠한 ${days.length}일 기준</p>`;
    prBox.innerHTML = `<div class="pr-top"><div><small>평균 실행률</small><b class="${rate >= .8 ? 'up' : rate < .5 ? 'down' : ''}">${pctS(rate)}%</b></div><div><small>시간 지킴</small><b>${pctS(tm)}%</b></div><div><small>80%↑ 날</small><b>${hit}/${days.length}</b></div></div>
      <div class="pr-tabs" role="tablist">${TABS.map(([k, n]) => `<button type="button" role="tab" aria-selected="${prTab === k}" class="${prTab === k ? 'on' : ''}" data-prt="${k}">${n}</button>`).join('')}</div>${body}
      ${tips.length ? `<p class="pr-tip">💡 ${tips[0]}</p>` : ''}`;
  }
  if (typeof render === 'function') {
    const _pbRender = render;
    render = function (d) { const r = _pbRender.apply(this, arguments); try { last = d; drawPlan(); if (!hv.hidden) drawBox(); pbStatsDraw(); } catch (e) { console.warn(e); } return r; };
  }
})();
