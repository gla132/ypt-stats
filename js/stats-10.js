// 10차 통계: 주간 리포트 할 일 결산 · 내 시간표 목표 달성 지점 · 달력에 그날 끝낸 할 일
Object.assign(BK_NAMES, { 'yp-mv-log': '할 일' });

// ---- 공통: 날짜마다 끝낸 할 일 / 해야 했던 할 일 / 미룬 횟수
const uidDay = id => { const t = parseInt(String(id || '').slice(0, -4), 36); return t > 1.5e12 ? new Date(t + 9 * 3600e3 - DAY_START * 3600e3).toISOString().slice(0, 10) : ''; };
function doneMap(d) {   // { 날짜: [{title, sub, src}] }
  const M = {}, put = (day, title, sub, src) => { if (day) (M[day] = M[day] || []).push({ title, sub: sub || '', src }); };
  Object.entries(myPlan()).forEach(([day, L]) => (L || []).forEach(x => { if (x.done) put(day, x.title, x.subject, 'plan'); }));
  const R = repeats(); Object.entries(xGet('yp-rpt-done', {})).forEach(([k, v]) => {
    if (!v || v === 'skip') return; const [rid, day] = k.split('|'), r = R.find(x => x.id === rid); put(day, r ? r.title : '반복 할 일', r && r.sub, 'rpt');
  });
  const B = books();
  B.forEach(b => { const S = {}; (b.log || []).forEach(l => S[l.date] = (S[l.date] || 0) + l.n); Object.entries(S).forEach(([day, n]) => n > 0 && put(day, `${b.name} ${unitN(b.unit, n)}`, b.sub, 'book')); });
  const TL = typeof testLog === 'function' ? testLog() : [];
  Object.entries(xGet('yp-test-done', {})).forEach(([k, v]) => {
    const [bid, day, re] = k.split('|'), b = B.find(x => x.id === bid), lg = TL.find(x => x.tk === k);
    put(day, `${b ? b.name + ' ' : ''}${lg && lg.rng ? lg.rng + ' ' : ''}${re ? '다시 ' : ''}테스트${v > 1 ? ` ${v}%` : ''}`, b && b.sub, 'test');
  });
  const LN = {}; xGet('yp-learn', []).forEach(x => LN[x.id] = x);
  const RV = {}; Object.entries(xGet('yp-rev-done', {})).forEach(([k, day]) => { const id = k.split('|')[0]; RV[day + '|' + id] = day; });
  Object.keys(RV).forEach(k => { const [day, id] = k.split('|'), L = LN[id]; put(day, `${L ? L.label : '배운 내용'} 복습`, L && L.sub, 'rev'); });
  ((d.todos && d.todos.items) || []).filter(isDoneTodo).forEach(x => put(String(x.date || '').slice(0, 10), x.title || '', x.subject, 'ypt'));
  return M;
}
// 계획한 할 일(내 계획 + 반복 + 열품타)만 셈: 진도·테스트·복습은 지난날 '해야 했던 양'을 알 수 없어서 뺌
function planList(d, day) {   // [{sub, done}]
  const out = [], D = xGet('yp-rpt-done', {});
  (myPlan()[day] || []).forEach(x => out.push({ sub: x.subject || '기타', done: !!x.done }));
  repeats().forEach(r => {
    const v = D[`${r.id}|${day}`]; if (v === 'skip') return;   // 내일로 미룬 건 미룬 횟수로 셈
    const born = uidDay(r.id); if (!v && (!rptDue(r, day) || (born && day < born))) return;
    out.push({ sub: r.sub || '기타', done: !!v });
  });
  ((d.todos && d.todos.items) || []).filter(x => String(x.date || '').slice(0, 10) === day).forEach(x => out.push({ sub: x.subject || '기타', done: isDoneTodo(x) }));
  return out;
}
function planCount(d, day, DM) {
  const L = planList(d, day);
  return { n: L.length, k: L.filter(x => x.done).length, all: ((DM || {})[day] || []).length };
}
// 미룬 횟수: 이번 판부터는 미룰 때마다 적어 두고(yp-mv-log), 그 전 날은 할 일에 남은 '미룬 횟수'로 거꾸로 셈
const _moveTomorrow = moveTomorrow;
moveTomorrow = function (d, its) {
  const L = xGet('yp-mv-log', {}), end = d.period.end, n = (its || []).filter(x => x.src === 'plan' || x.src === 'rpt').length;
  if (n) { L[end] = L[end] || {}; its.forEach(x => { const s = x.sub || '기타'; L[end][s] = (L[end][s] || 0) + 1; });
    const lim = addDays(end, -60); Object.keys(L).forEach(k => { if (k < lim) delete L[k]; }); xSet('yp-mv-log', L); }
  return _moveTomorrow(d, its);
};
function moveMap() {   // { 날짜: { 과목: 횟수 } }
  const E = {}, L = xGet('yp-mv-log', {});
  Object.entries(myPlan()).forEach(([day, A]) => (A || []).forEach(x => { for (let j = 1; j <= Math.min(x.mv || 0, 14); j++) { const k = addDays(day, -j), s = x.subject || '기타'; E[k] = E[k] || {}; E[k][s] = (E[k][s] || 0) + 1; } }));
  Object.entries(L).forEach(([day, S]) => { const sum = o => Object.values(o || {}).reduce((a, b) => a + b, 0); if (sum(S) >= sum(E[day])) E[day] = S; });
  return E;
}
const mvSum = (MV, a, z) => { let n = 0; const S = {}; Object.entries(MV).forEach(([day, o]) => { if (day >= a && day <= z) Object.entries(o).forEach(([s, v]) => { n += v; S[s] = (S[s] || 0) + v; }); }); return { n, S }; };

// ---- 7) 주간 리포트에 할 일 결산
function weekTodoHtml(d) {
  const end = d.period.end, DM = doneMap(d), MV = moveMap();
  const range = (a, z) => { const o = { n: 0, k: 0, all: 0, days: [] }; for (let x = a; x <= z; x = addDays(x, 1)) { const c = planCount(d, x, DM); o.n += c.n; o.k += c.k; o.all += c.all; o.days.push(Object.assign({ day: x }, c)); } return o; };
  if (d.period.days === 1) {
    const c = planCount(d, end, DM), m = mvSum(MV, end, end).n; if (!c.n && !c.all && !m) return '';
    return `<p class="wt-day">☑️ 오늘 할 일 <b>${c.k}/${c.n}</b> 끝냄${c.all > c.k ? ` · 진도·테스트·복습까지 ${c.all}개` : ''}${m ? ` · 내일로 ${m}번 미룸` : ''}</p>`;
  }
  const ws = d.week.start, W = range(ws, end), lw = range(addDays(ws, -7), addDays(end, -7));
  const mN = mvSum(MV, ws, end), mL = mvSum(MV, addDays(ws, -7), addDays(end, -7));
  if (!W.n && !W.all && !mN.n) return `<div class="wt"><div class="subhead">☑️ 이번 주 할 일 결산</div><p class="insight" style="margin:0">이번 주에 담은 할 일이 아직 없어요. 할 일 탭에서 담아 두면 여기서 완료율을 보여 드려요.</p></div>`;
  const rate = W.n ? Math.round(W.k / W.n * 100) : null, lrate = lw.n ? Math.round(lw.k / lw.n * 100) : null;
  const cmp = rate != null && lrate != null ? (rate >= lrate ? `<em class="up">▲ ${rate - lrate}%p</em>` : `<em class="down">▼ ${lrate - rate}%p</em>`) : '';
  const topMv = Object.entries(mN.S).sort((a, b) => b[1] - a[1])[0];
  const mxN = Math.max(1, ...W.days.map(x => x.n));
  const bars = W.days.map(x => { const p = x.n ? x.k / x.n : 0, fut = x.day > end;
    return `<div class="wt-d${x.day === end ? ' now' : ''}"><div class="wt-col" title="${x.k}/${x.n}"><i class="all" style="height:${x.n / mxN * 100}%"></i><i class="ok${p >= 1 && x.n ? ' full' : ''}" style="height:${x.k / mxN * 100}%"></i></div><span>${wdOf(x.day)}</span><small>${x.n ? `${x.k}/${x.n}` : fut ? '' : '-'}</small></div>`; }).join('');
  let tip;
  if (rate == null) tip = '반복 할 일이나 내 계획을 담으면 완료율을 셀 수 있어요.';
  else if (rate >= 85) tip = mN.n ? '거의 다 끝냈어요. 미룬 것만 줄이면 완벽해요.' : '담은 할 일을 거의 다 끝냈어요 👍 다음 주엔 조금 더 담아도 돼요.';
  else if (rate >= 60) tip = topMv && topMv[1] >= 2 ? `<b>${esc(topMv[0])}</b> 할 일을 자주 미뤄요. 이 과목은 하루 양을 줄이거나 잘 되는 시간대에 넣어 보세요.` : '반 넘게 끝냈어요. 남는 할 일은 크기를 반으로 나눠 보세요.';
  else tip = `하루에 담는 양이 조금 많아요. 하루 ${Math.max(1, Math.round(W.k / Math.max(1, W.days.filter(x => x.day <= end && x.n).length)))}~${Math.max(2, Math.round(W.k / Math.max(1, W.days.filter(x => x.day <= end && x.n).length)) + 1)}개쯤으로 줄이면 끝내는 기분이 들어요.`;
  return `<div class="wt"><div class="subhead">☑️ 이번 주 할 일 결산 <small>${wdOf(end) === '일' ? '' : '지금까지'}</small></div>
    <div class="wt-top">
      <div class="wt-big"><b>${rate == null ? '-' : rate + '%'}</b><span>완료율${cmp ? ' · 지난주보다 ' + cmp : ''}</span></div>
      <div class="wt-nums"><div><span>끝낸 할 일</span><b>${W.k}/${W.n}개</b></div><div><span>내일로 미룸</span><b>${mN.n}번${mL.n || mN.n ? ` <small class="${mN.n <= mL.n ? 'up' : 'down'}">(지난주 ${mL.n})</small>` : ''}</b></div>${W.all > W.k ? `<div><span>진도·테스트·복습 포함</span><b>${W.all}개</b></div>` : ''}</div>
    </div>
    <div class="wt-bars">${bars}</div>
    ${topMv ? `<div class="wt-mv">⏭ 가장 많이 미룬 과목 <i class="dot" style="background:${subjectColor(topMv[0])}"></i> <b>${esc(topMv[0])}</b> ${topMv[1]}번</div>` : ''}
    <p class="insight" style="margin:6px 0 0">${tip}${lrate != null ? ` 지난주 같은 요일까지 완료율은 ${lrate}%였어요.` : ''}</p></div>`;
}
const _renderReport = renderReport;
renderReport = function (d) {
  _renderReport(d);
  try {
    const box = $('reportBody'), h = weekTodoHtml(d); if (!box || !h) return;
    const rv = box.querySelector('.rv-head'); if (rv) rv.insertAdjacentHTML('beforebegin', h); else box.insertAdjacentHTML('beforeend', h);
  } catch (e) { console.error(e); }
};

// ---- 8) 내 시간표에 하루 목표를 채우는 지점
function ttGoalPoint(d, day, rows, today) {
  const goal = dayGoal(d, day); if (!goal || !rows.length) return null;
  const now = nowMin5(); let cum = today ? d.today.minutes : 0;
  if (cum >= goal) return { goal, done: true };
  const segs = rows.map((r, i) => ({ i, s: today ? Math.max(r.s, now) : r.s, e: r.e })).filter(x => x.e > x.s);
  for (const x of segs) { const len = x.e - x.s; if (cum + len >= goal) return { goal, at: Math.round(x.s + goal - cum), i: x.i, base: today ? d.today.minutes : 0 }; cum += len; }
  return { goal, short: goal - cum, pct: Math.round(cum / goal * 100) };
}
const _renderMyTt = renderMyTt;
renderMyTt = function (d) {
  _renderMyTt(d);
  try {
    const day = addDays(d.period.end, ttOffset), rows = (ttSaved()[day] || []).slice().sort((a, b) => a.s - b.s), today = ttOffset === 0;
    const G = ttGoalPoint(d, day, rows, today), body = $('myTtBody'); if (!G || !body) return;
    if (G.done) { body.insertAdjacentHTML('afterbegin', `<div class="mt-goal ok">🎉 오늘 하루 목표 ${hm(G.goal)}은 이미 채웠어요. 남은 칸은 덤이에요.</div>`); return; }
    if (G.short) { body.insertAdjacentHTML('beforeend', `<div class="mt-goal short">🎯 이 시간표를 다 해도 하루 목표 ${hm(G.goal)}의 <b>${G.pct}%</b>예요. <b>${hm(G.short)}</b> 더 넣어야 채워요.</div>`); return; }
    // 막대 위 표시 (renderMyTt와 같은 눈금)
    const H = d.habits, act = today && H ? (H.blocksByDay[day] || []) : [];
    const lo = Math.max(0, Math.floor((Math.min(...rows.map(r => r.s), ...act.map(b => b.s)) - 30) / 60) * 60);
    const hi = Math.min(1440, Math.ceil((Math.max(...rows.map(r => r.e), ...act.map(b => b.e)) + 30) / 60) * 60);
    const pl = $('myTtStrip') && $('myTtStrip').querySelector('.tt-strip.plan > div');
    if (pl) { pl.insertAdjacentHTML('beforeend', `<b class="tt-goal" style="left:${((G.at - lo) / (hi - lo) * 100).toFixed(2)}%" title="하루 목표 달성 ${tclock(G.at)}"><em>🎯 ${tclock(G.at)}</em></b>`); pl.parentElement.classList.add('has-goal'); }
    // 목록: 목표를 채우는 칸 바로 아래
    const row = body.querySelector(`.mt-row[data-i="${G.i}"]`); if (!row) return;
    let at = row; while (at.nextElementSibling && /\b(mt-x|mt-todo)\b/.test(at.nextElementSibling.className)) at = at.nextElementSibling;
    const left = rows.slice(G.i + 1).reduce((a, r) => a + r.e - r.s, 0) + (rows[G.i].e - G.at);
    at.insertAdjacentHTML('afterend', `<div class="mt-goal">🎯 <b>${tclock(G.at)}</b>에 하루 목표 ${hm(G.goal)} 달성${today && G.base ? ` <small>(지금까지 ${hm(G.base)} + 계획대로 하면)</small>` : ''}${left >= 10 ? `<small> · 그 뒤 ${hm(left)}은 덤</small>` : ''}</div>`);
  } catch (e) { console.error(e); }
};

// ---- 9) 달력 날짜에 그날 끝낸 할 일
const _drawCal = drawCal;
drawCal = function (d, ym, map, pending) {
  _drawCal(d, ym, map, pending);
  try {
    const DM = doneMap(d);
    $('calGrid').querySelectorAll('button[data-d]').forEach(b => { const n = (DM[b.dataset.d] || []).length; if (n && !b.disabled) b.insertAdjacentHTML('beforeend', `<span class="tdn" aria-label="끝낸 할 일 ${n}개">${n}</span>`); });
    const lg = document.querySelector('.cal-legend'); if (lg && !lg.querySelector('.cal-td-l')) lg.insertAdjacentHTML('beforeend', '<span class="cal-td-l"><i class="tdn-l">3</i> 끝낸 할 일</span>');
  } catch (e) { console.error(e); }
};
const _calDetailMore = calDetailMore;
let calTdOpen = false;
calDetailMore = function (d, day) {
  let h = _calDetailMore(d, day);
  try {
    const L = doneMap(d)[day] || [], P = planCount(d, day), mv = mvSum(moveMap(), day, day).n; if (!L.length && !P.n && !mv) return h;
    const SI = { plan: '📝', rpt: '🔁', book: '📖', test: '✏️', rev: '🔄', ypt: '⏱' }, N = 6;
    h += `<div class="cal-td"><div class="cal-td-h">☑️ 끝낸 할 일 <b>${L.length}개</b>${P.n ? ` <small>· 계획 ${P.k}/${P.n}</small>` : ''}${mv ? ` <small>· 미룸 ${mv}번</small>` : ''}</div>
      ${L.slice(0, calTdOpen ? 99 : N).map(x => `<div class="cal-td-r"><i class="dot" style="background:${subjectColor(x.sub || '기타')}"></i>${SI[x.src] || ''} ${esc(x.title)}</div>`).join('')}
      ${L.length > N ? `<button class="btn cal-td-more" onclick="calTdOpen=!calTdOpen;this.closest('#calDetail')&&document.querySelector('#calGrid button.sel')&&document.querySelector('#calGrid button.sel').click()">${calTdOpen ? '접기' : `${L.length - N}개 더 보기`}</button>` : ''}</div>`;
  } catch (e) { console.error(e); }
  return h;
};
