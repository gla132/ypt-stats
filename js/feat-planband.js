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
    let rows = cells ? cellsToRows(cells) : planRows(last.period.end);
    // 시간표에서 만든 계획이 서로 겹쳐 있으면(두 과목이 반투명으로 섞여 보임) 나중 것이 덮어쓴 모습으로 정리해서 그림
    if (!cells && rows.some((r, i) => i && r.s < rows[i - 1].e)) rows = cellsToRows(rowsToCells(rows));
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
  let lastI = -1;
  // 손가락이 빨리 쓸면 pointermove 가 칸을 건너뜀(칸 폭 약 2px) → 지난 칸~이번 칸 사이를 모두 채움
  const putTo = i => { const a = lastI < 0 ? i : lastI, s = a <= i ? 1 : -1; for (let k = a; k !== i + s; k += s) put(k); lastI = i; };
  const put = i => { const want = mode === 'erase' ? null : tool; if (cells[i] !== want) { cells[i] = want; dirty = true; } };
  strip.addEventListener('pointerdown', e => {
    if (!(opened && paint)) return;
    if (tool == null) { const m = box.querySelector('.pb-note'); if (m) m.textContent = '먼저 위에서 칠할 과목이나 지우개를 골라요'; return; }
    cells = cells || rowsToCells(planRows(last.period.end));
    const i = cellAt(e); mode = (tool === '' || cells[i] === tool) ? 'erase' : 'paint';
    strip.setPointerCapture(e.pointerId); lastI = -1; putTo(i); drawPlan(); e.preventDefault();
  });
  strip.addEventListener('pointermove', e => { if (mode) { (e.getCoalescedEvents ? e.getCoalescedEvents() : [e]).forEach(ev => putTo(cellAt(ev))); putTo(cellAt(e)); drawPlan(); } });
  const end = () => { if (!mode) return; mode = null; lastI = -1; if (dirty) { dirty = false; commit(); } };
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
    if (e.target.closest('[data-paint]')) { paint = !paint; cells = null; if (paint && tool == null && last) tool = subjList(last)[0] || null; drawPlan(); return drawBox(); }
    const t = e.target.closest('[data-tool]'); if (t) { tool = t.dataset.tool; drawBox(); }
  });
  new MutationObserver(() => { opened = !hv.hidden; box.hidden = hv.hidden; if (hv.hidden) { paint = false; cells = null; } else drawBox(); drawPlan(); }).observe(hv, { attributes: true, attributeFilter: ['hidden'] });

  // ---------- 기록 › 공부 분석: 일별·요일별·과목별·시간대별 탭 × [실제 시간 | 계획 실행률] (Yoon 2026-12-27 통합안 A)
  // 예전 '일별 공부시간' 카드와 '언제 잘 되나' 카드는 이 카드로 합쳐 숨김(그 카드의 계산은 그대로 돌아감)
  document.body.insertAdjacentHTML('beforeend', `<section data-page="stats" data-ord="3" class="card" id="secPlanRate" data-hk="공부 분석"><h2>📊 공부 분석 <small id="prSub"></small></h2><div id="prBody"></div></section>`);
  const prBox = document.getElementById('prBody');
  let prTab = 'dy', prMode = 'time', prOpen = null, prAll = false;
  // 12-27 Yoon: 기간은 제목 오른쪽 날짜를 눌러 고름 (위 기간 버튼 줄은 화면에서 뺌, 고르면 기존 기간 버튼을 대신 눌러 그대로 동작)
  document.getElementById('prSub').addEventListener('click', e => {
    const b = e.target.closest('[data-prper]'); if (!b) return; e.stopPropagation(); e.preventDefault();
    openSheet('기간', `<div class="ls-sheet">${[...document.querySelectorAll('#seg button')].map(x => `<button type="button" class="ls-row" data-d="${x.dataset.d}"><span><b>${x.textContent}${x.classList.contains('on') ? ' ✓' : ''}</b></span></button>`).join('')}</div>`);
    document.querySelectorAll('#sheetBody [data-d]').forEach(o => o.onclick = () => { closeSheet(); document.querySelector(`#seg button[data-d="${o.dataset.d}"]`).click(); });
  });
  prBox.addEventListener('click', e => {
    const t = e.target.closest('[data-prt]'); if (t) { prTab = t.dataset.prt; prOpen = null; return pbStatsDraw(); }
    const m = e.target.closest('[data-prm]'); if (m) { prMode = m.dataset.prm; prOpen = null; return pbStatsDraw(); }
    const r = e.target.closest('[data-pro]'); if (r) { prOpen = prOpen === r.dataset.pro ? null : r.dataset.pro; return pbStatsDraw(); }
    if (e.target.closest('[data-prall]')) { prAll = !prAll; pbStatsDraw(); }
  });
  const pctS = v => Math.round(v * 100);
  const avgF = a => a.reduce((x, y) => x + y, 0) / a.length;
  const WDN = '월화수목금토일'.split('');
  function rateStats(d) {
    const p = d.period, first = addDays(p.end, -(p.days - 1));
    const days = Object.keys(ttSaved()).filter(x => x >= first && x < p.end).sort().map(x => execFor(d, x)).filter(x => x && x.total >= 30);
    if (days.length < 3) return { days };
    const wd = WDN.map(w => { const L = days.filter(x => wdOf(x.day) === w); return { w, n: L.length, r: L.length ? avgF(L.map(x => x.rate)) : null }; });
    const ok = wd.filter(x => x.n >= 2), best = ok.length > 1 ? ok.reduce((a, b) => b.r > a.r ? b : a) : null, worst = ok.length > 1 ? ok.reduce((a, b) => b.r < a.r ? b : a) : null;
    const subj = {}; days.forEach(x => Object.entries(x.planBy).forEach(([k, v]) => { const o = subj[k] || (subj[k] = { pl: 0, dn: 0 }); o.pl += v; o.dn += Math.min(v, x.actual[k] || 0); }));
    const subjL = Object.entries(subj).filter(([, o]) => o.pl >= 60).map(([k, o]) => ({ k, r: o.dn / o.pl })).sort((a, b) => b.r - a.r);
    const B = [['오전', 0, 420], ['오후', 420, 780], ['저녁', 780, 1020], ['밤', 1020, 1440]], tb = B.map(() => ({ pl: 0, dn: 0 }));
    days.forEach(x => { const blocks = (d.habits && d.habits.blocksByDay[x.day]) || []; (ttSaved()[x.day] || []).forEach(r => { const i = B.findIndex(b => r.s >= b[1] && r.s < b[2]); if (i < 0) return; tb[i].pl += r.e - r.s; tb[i].dn += blocks.filter(b => b.subject === r.sub).reduce((a, b) => a + Math.max(0, Math.min(r.e, b.e) - Math.max(r.s, b.s)), 0); }); });
    const tbL = B.map((b, i) => ({ k: b[0], r: tb[i].pl ? Math.min(1, tb[i].dn / tb[i].pl) : null, pl: tb[i].pl })).filter(x => x.pl >= 60);
    return { days, wd, best, worst, subjL, tbL, rate: avgF(days.map(x => x.rate)), tm: avgF(days.map(x => x.onTime)), hit: days.filter(x => x.rate >= .8).length, planAvg: avgF(days.map(x => x.total)), doneAvg: avgF(days.map(x => x.done)) };
  }
  // 과목을 누르면 그 과목만 일별 가로 막대로 (예전 '과목 누르면 일별' 기능)
  function subjDaily(name, p) {
    const L = p.daily.slice().reverse(), mx = Math.max(1, ...L.map(x => x.bySubject[name] || 0));
    return `<div class="pr-sd">${L.map(x => { const v = x.bySubject[name] || 0; return `<div><span>${x.label} <small>${x.weekday}</small></span><i><em style="width:${v / mx * 100}%;background:${subjectColor(name)}"></em></i><b>${v ? hm(v) : '-'}</b></div>`; }).join('')}</div>`;
  }
  const lblDay = x => `${+x.slice(5, 7)}/${+x.slice(8)} ${wdOf(x)}`;
  function pbStatsDraw() {
    const d = last || (typeof data !== 'undefined' ? data : null); if (!d || !d.habits) return;
    const p = d.period; document.getElementById('prSub').innerHTML = `<button type="button" class="pr-per" data-prper aria-label="기간 바꾸기">${p.start.slice(5).replace('-', '/')} ~ ${p.end.slice(5).replace('-', '/')} ▾</button>`;
    const rate = prMode === 'rate', R = rate ? rateStats(d) : null;
    // 한 줄 행: label, 막대(inner html), 값, 펼침 내용
    const row = (label, track, val, key, open) => `<button type="button" class="pr-r${prOpen === key ? ' open' : ''}" data-pro="${key}"><span>${label}</span><div class="pr-t">${track}</div><b>${val}</b></button>${prOpen === key && open ? `<div class="pr-det">${open}</div>` : ''}`;
    const one = (r, cls) => `<div class="pr-one ${cls || ''}" style="width:${Math.min(100, r == null ? 0 : pctS(r))}%"></div>`;
    const stack = (by, minutes, mx) => `<div class="pr-stk" style="width:${Math.max(2, minutes / mx * 100)}%">${Object.entries(by).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<i style="flex:${v};background:${subjectColor(k)}" title="${esc(k)}"></i>`).join('')}</div>`;
    let body = '', note = '';
    // 일별 맨 위: 요일별 평균(일별과 합침)
    const wdChips = rate ? (R.days.length >= 3 ? `<div class="pr-wd">${R.wd.map(x => `<span class="${R.best && x.w === R.best.w ? 'ok' : R.worst && x.w === R.worst.w ? 'low' : ''}"><small>${x.w}</small><b>${x.r == null ? '-' : pctS(x.r) + '%'}</b></span>`).join('')}</div>` : '')
      : `<div class="pr-wd">${WDN.map(w => { const L = p.daily.filter(x => x.weekday === w); return `<span><small>${w}</small><b>${L.length ? hm(Math.round(avgF(L.map(x => x.minutes)))).replace('시간 ', 'h').replace('분', '') : '-'}</b></span>`; }).join('')}</div>`;
    if (!rate) {
      const dl = p.daily.slice().reverse(), mx = Math.max(60, ...p.daily.map(x => x.minutes));
      if (prTab === 'dy') {
        const show = prAll ? dl : dl.slice(0, 7);
        body = wdChips + show.map(x => row(`${x.label}<small>${x.weekday}</small>`, stack(x.bySubject, x.minutes, mx), hm(x.minutes), 'd' + x.date,
          `${x.first == null ? '기록 없음' : `${tclock(x.first)} ~ ${tclock(x.last)}`}<br>${Object.entries(x.bySubject).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<i class="dot" style="background:${subjectColor(k)}"></i>${esc(k)} ${hm(v)}`).join(' · ')}`)).join('')
          + (dl.length > 7 ? `<button type="button" class="pr-more" data-prall>${prAll ? '접기 ▴' : `이전 ${dl.length - 7}일 더 보기 ▾`}</button>` : '');
        note = p.best_day ? `가장 많이 한 날 <b>${p.best_day.label}(${p.best_day.weekday}) ${hm(p.best_day.minutes)}</b> · 공부한 날 평균 <b>${hm(p.studied_avg)}</b>` : '이 기간에는 기록이 없어요.';
      } else if (prTab === 'wd') {
        const W = WDN.map(w => { const L = p.daily.filter(x => x.weekday === w); return { w, n: L.length, v: L.length ? Math.round(avgF(L.map(x => x.minutes))) : null }; }), m2 = Math.max(60, ...W.map(x => x.v || 0)), top = W.filter(x => x.v != null).sort((a, b) => b.v - a.v)[0];
        body = W.map(x => row(x.w, `<div class="pr-one" style="width:${x.v ? x.v / m2 * 100 : 0}%;background:var(--blue)"></div>`, x.v == null ? '-' : hm(x.v), 'w' + x.w, null)).join('');
        note = top ? `하루 평균은 <b>${top.w}요일</b>이 가장 길어요(${hm(top.v)}).` : '';
      } else if (prTab === 'sj') {
        const tot = p.subjects.reduce((a, x) => a + x.minutes, 0) || 1, m2 = Math.max(1, ...p.subjects.map(x => x.minutes));
        body = p.subjects.map(x => row(`<i class="dot" style="background:${subjectColor(x.subject)}"></i>${esc(x.subject)} <small>${x.days}일</small>`, `<div class="pr-one" style="width:${x.minutes / m2 * 100}%;background:${subjectColor(x.subject)}"></div>`, `${hm(x.minutes)} <small>${Math.round(x.minutes / tot * 100)}%</small>`, 's' + x.subject, subjDaily(x.subject, p))).join('') || '<p class="mute">기록이 없어요</p>';
      } else {
        // 12-27 Yoon: 시간대별은 요일마다 색(월 빨·화 주·수 노·목 초·금 파·토 남·일 보)을 가로로 칠함
        const WC = { 월: '#d5585c', 화: '#e0702c', 수: '#ceaa17', 목: '#368f49', 금: '#3777d2', 토: '#484bb2', 일: '#8d5aba' };
        const hw = [...Array(24)].map(() => ({})), H = d.habits;
        p.daily.forEach(x => ((H && H.blocksByDay[x.date]) || []).forEach(b => {
          const span = Math.max(1, b.e - b.s), k = Math.min(1, (b.m || span) / span);
          for (let t = Math.floor(b.s / 60) * 60; t < b.e; t += 60) { const ov = Math.min(b.e, t + 60) - Math.max(b.s, t); if (ov > 0) { const h = (DAY_START + Math.floor(t / 60)) % 24; hw[h][x.weekday] = (hw[h][x.weekday] || 0) + ov * k; } }
        }));
        const tot = hw.map(o => Object.values(o).reduce((a, v) => a + v, 0)), mx = Math.max(1, ...tot);
        const order = [...Array(24)].map((_, i) => (i + DAY_START) % 24).filter(h => tot[h] >= 1), top = order.slice().sort((a, b) => tot[b] - tot[a])[0];
        const wst = (o, m) => `<div class="pr-stk" style="width:${Math.max(2, m / mx * 100)}%">${WDN.filter(w => o[w] > 0).map(w => `<i style="flex:${o[w]};background:${WC[w]}" title="${w} ${hm(Math.round(o[w]))}"></i>`).join('')}</div>`;
        body = `<div class="pr-wd pr-wdleg">${WDN.map(w => `<span><i class="dot" style="background:${WC[w]}"></i><small>${w}</small></span>`).join('')}</div>`
          + order.map(h => row(ampm(h), wst(hw[h], tot[h]), hm(Math.round(tot[h])), 'h' + h, WDN.filter(w => hw[h][w] > 0).map(w => `<i class="dot" style="background:${WC[w]}"></i>${w} ${hm(Math.round(hw[h][w]))}`).join(' · '))).join('') || '<p class="mute">기록이 없어요</p>';
        note = top != null ? `가장 많이 한 시간대는 <b>${ampm(top)}</b>예요.` : '';
      }
    } else if (R.days.length < 3) {
      body = `<p class="mute">홈 시간 띠를 눌러 계획을 칠한 날이 3일 이상 모이면 실행률과 잘 되는 날 패턴을 보여줘요. (지금 ${R.days.length}일)</p>`;
    } else {
      if (prTab === 'dy') body = wdChips + R.days.slice().reverse().slice(0, prAll ? 99 : 7).map(x => row(lblDay(x.day), one(x.rate, x.rate >= .8 ? 'ok' : x.rate < .5 ? 'low' : ''), pctS(x.rate) + '%', 'd' + x.day, `${hm(x.done)} / ${hm(x.total)} · 시간 지킴 ${pctS(x.onTime)}%<br>${Object.entries(x.planBy).map(([k, v]) => `<i class="dot" style="background:${subjectColor(k)}"></i>${esc(k)} ${hm(Math.min(v, x.actual[k] || 0))}/${hm(v)}`).join(' · ')}`)).join('') + (R.days.length > 7 ? `<button type="button" class="pr-more" data-prall>${prAll ? '접기 ▴' : '이전 날 더 보기 ▾'}</button>` : '');
      else if (prTab === 'wd') body = R.wd.map(x => row(x.w, one(x.r, R.best && x.w === R.best.w ? 'ok' : R.worst && x.w === R.worst.w ? 'low' : ''), x.r == null ? '-' : `${pctS(x.r)}% <small>${x.n}일</small>`, 'w' + x.w, null)).join('');
      else if (prTab === 'sj') body = R.subjL.map(x => row(`<i class="dot" style="background:${subjectColor(x.k)}"></i>${esc(x.k)}`, `<div class="pr-one" style="width:${pctS(x.r)}%;background:${subjectColor(x.k)}"></div>`, pctS(x.r) + '%', 's' + x.k, null)).join('') || '<p class="mute">과목별로 볼 만큼 모이면 보여요</p>';
      else body = R.tbL.map(x => row(x.k, one(x.r), pctS(x.r) + '%', 't' + x.k, null)).join('') + '<p class="mute pr-cap">그 시간대에 잡은 계획을 지킨 비율</p>';
      const tips = [];
      if (R.best && R.worst && R.best.w !== R.worst.w) tips.push(`<b>${R.best.w}요일</b>이 가장 잘 지켜지고(${pctS(R.best.r)}%) <b>${R.worst.w}요일</b>이 가장 약해요(${pctS(R.worst.r)}%).`);
      if (R.doneAvg < R.planAvg * .75) tips.push(`계획은 하루 평균 ${hm(Math.round(R.planAvg))}, 채운 건 ${hm(Math.round(R.doneAvg))}이에요. 조금 빡빡할 수 있어요.`);
      note = tips[0] || '';
    }
    const TABS = [['dy', '일별'], ['sj', '과목별'], ['tm', '시간대별']];
    prBox.innerHTML = (rate && R.days.length >= 3 ? `<div class="pr-top"><div><small>평균 실행률</small><b class="${R.rate >= .8 ? 'up' : R.rate < .5 ? 'down' : ''}">${pctS(R.rate)}%</b></div><div><small>시간 지킴</small><b>${pctS(R.tm)}%</b></div><div><small>80%↑ 날</small><b>${R.hit}/${R.days.length}</b></div></div>` : '')
      + `<div class="pr-tabs" role="tablist">${TABS.map(([k, n]) => `<button type="button" role="tab" aria-selected="${prTab === k}" class="${prTab === k ? 'on' : ''}" data-prt="${k}">${n}</button>`).join('')}</div>
      <div class="pr-mode" role="tablist"><button type="button" class="${rate ? '' : 'on'}" data-prm="time">실제 시간</button><button type="button" class="${rate ? 'on' : ''}" data-prm="rate">계획 실행률</button></div>
      <div class="pr-rows">${body}</div>${note ? `<p class="pr-tip">💡 ${note}</p>` : ''}`;
  }
  if (typeof render === 'function') {
    const _pbRender = render;
    render = function (d) { const r = _pbRender.apply(this, arguments); try { last = d; drawPlan(); if (!hv.hidden) drawBox(); pbStatsDraw(); } catch (e) { console.warn(e); } return r; };
  }
})();
