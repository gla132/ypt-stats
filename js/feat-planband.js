// 🗓 홈 시간 띠: 연한 계획 + 진한 실제 겹침, 계획 칠하기 (Yoon 2026-12-27)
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
  const pbOp = () => Math.min(100, Math.max(30, +localStorage.getItem('yp-pb-op2') || 100));
  const pbMulti = () => localStorage.getItem('yp-pb-color') === 'subject';
  const applyOp = () => { strip.style.setProperty('--pbop', pbOp() / 100); strip.classList.toggle('pb-multi', pbMulti()); strip.classList.toggle('pb-pmulti', pbMulti()); };
  function drawBox() {
    if (!last) return;
    const d = last, day = d.period.end, rows = planRows(day), E = rows.length ? execFor(d, day) : null;
    const sum = E ? `계획 ${hm(E.total)} · 실제 ${hm(E.done)} · 실행률 <b class="${E.rate >= .8 ? 'up' : E.rate < .5 ? 'down' : ''}">${Math.round(E.rate * 100)}%</b> · 시간 지킴 ${Math.round(E.onTime * 100)}%` : '아직 오늘 계획이 없어요. ✏️ 칠하기로 세워 보세요';
    const subs = subjList(d); applyOp();
    box.innerHTML = `<div class="pb-head"><b>연한 색 = 계획 · 진한 막대 = 실제</b><button type="button" class="pb-color${pbMulti() ? ' on' : ''}" data-pbmulti aria-label="과목별 색으로 보기" aria-pressed="${pbMulti()}"></button><button type="button" class="pb-paint${paint ? ' on' : ''}" data-paint>${paint ? '✓ 완료' : '✏️ 계획 칠하기'}</button></div><p class="pb-sum">${sum}</p><label class="pb-op">계획 진하기 <input type="range" min="30" max="100" step="5" value="${pbOp()}" id="pbOp" aria-label="계획 막대 투명도"><b>${pbOp()}%</b></label>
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
  box.addEventListener('input', e => { if (e.target.id === 'pbOp') { localStorage.setItem('yp-pb-op2', e.target.value); applyOp(); e.target.nextElementSibling.textContent = e.target.value + '%'; } });
  box.addEventListener('click', e => {
    if (e.target.closest('[data-pbmulti]')) { localStorage.setItem('yp-pb-color', pbMulti() ? 'single' : 'subject'); applyOp(); return drawBox(); }
    if (e.target.closest('[data-paint]')) { paint = !paint; cells = null; drawPlan(); return drawBox(); }
    const t = e.target.closest('[data-tool]'); if (t) { tool = t.dataset.tool; drawBox(); }
  });
  new MutationObserver(() => { opened = !hv.hidden; box.hidden = hv.hidden; if (hv.hidden) { paint = false; cells = null; } else drawBox(); drawPlan(); }).observe(hv, { attributes: true, attributeFilter: ['hidden'] });

  function pbStatsDraw() {}   // 기록 화면 쪽은 별도 가지(통합 A)에서
  if (typeof render === 'function') {
    const _pbRender = render;
    render = function (d) { const r = _pbRender.apply(this, arguments); try { last = d; drawPlan(); if (!hv.hidden) drawBox(); pbStatsDraw(); } catch (e) { console.warn(e); } return r; };
  }
})();
