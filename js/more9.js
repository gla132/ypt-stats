// 9차: 집중과 쉬기 탭 · 오늘 목표 채우는 시각 · 반복 할 일 연속 기록 · 예상과 실제 · 자주 미루는 할 일 · 설정 찾기
Object.assign(BK_NAMES, { 'yp-est-log': '할 일 예상' });

// ---- 1) '집중과 쉬기' 탭 (집중 레벨업 + 쉬는 시간 분석)
let fsTab = 'fc';
function setFsTab(w) {
  fsTab = w;
  document.querySelectorAll('#fsSeg button').forEach(b => b.classList.toggle('on', b.dataset.f === w));
  const P = { fc: $('fcPane'), rest: $('secRest') }; if (!P.fc || !P.rest) return;
  P.fc.hidden = w !== 'fc'; P.rest.hidden = w !== 'rest';
  if ($('fsSub')) $('fsSub').textContent = w === 'fc' ? '선택한 기간' : '공부 사이 빈 시간';
  const on = P[w]; if (typeof setTLDR === 'function') setTLDR(on.id, on.dataset.tl || '');
}
document.querySelectorAll('#fsSeg button').forEach(b => b.onclick = () => setFsTab(b.dataset.f));
document.addEventListener('click', e => {   // 공부 패턴 진단 줄 → 맞는 탭을 먼저 열고 카드로 스크롤
  const r = e.target.closest && e.target.closest('.dg-row'); if (!r) return;
  if (r.dataset.to === 'secRest') { setFsTab('rest'); r.dataset.to = 'secFc'; setTimeout(() => r.dataset.to = 'secRest', 0); }
  else if (r.dataset.to === 'secFc') setFsTab('fc');
}, true);

// ---- 4) 오늘 목표 채우는 시각: 남은 시간 + 평소 쉬는 비율(최근 30일, 한 시간 안쪽 빈 시간)
function restRatio(d) {
  const H = d.habits, end = d.period.end, R = []; if (!H) return 0.2;
  for (let k = 1; k <= 30; k++) {
    const B = (H.blocksByDay[addDays(end, -k)] || []).slice().sort((a, b) => a.s - b.s); if (B.length < 2) continue;
    let st = 0, gap = 0; B.forEach((b, i) => { st += b.e - b.s; if (i) { const g = b.s - B[i - 1].e; if (g > 0 && g <= 60) gap += g; } });
    if (st >= 60) R.push(gap / st);
  }
  if (R.length < 3) return 0.2;
  R.sort((a, b) => a - b); return Math.min(1, R[Math.floor(R.length / 2)]);
}
function goalEta(d) {
  const t = d.today, dg = dayGoal(d, t.date); if (!dg || t.minutes >= dg || t.date !== d.period.end) return null;
  const now = nowMin5(), left = dg - t.minutes, rr = restRatio(d), at = Math.round(now + left * (1 + rr));
  const sl = SET.sleep != null ? SET.sleep : 1, sleepAt = ((sl - DAY_START + 24) % 24) * 60;
  if (now >= sleepAt) return null;
  if (at <= sleepAt) return { at, rr, ok: true, studying: t.is_studying };
  const can = Math.max(0, (sleepAt - now) / (1 + rr));
  return { at, rr, ok: false, sleepAt, pct: Math.min(99, Math.round((t.minutes + can) / dg * 100)), studying: t.is_studying };
}
function renderGoalEta(d) {
  const box = $('goalToday'); if (!box) return;
  let el = $('goalEta'); if (!el) { box.insertAdjacentHTML('beforeend', '<div class="goal-eta" id="goalEta"></div>'); el = $('goalEta'); }
  const E = goalEta(d);
  el.hidden = !E;
  if (!E) return;
  const how = E.studying ? '지금처럼 이어서 하면' : '지금 시작하면';
  el.innerHTML = E.ok ? `⏰ ${how} <b>${tclock(E.at)}</b>쯤 목표 달성 <small>(쉬는 시간 포함)</small>`
    : `⏰ 자는 시간(${tclock(E.sleepAt)})까지 하면 오늘 목표의 <b>${E.pct}%</b>까지 채울 수 있어요`;
}

// ---- 5) 반복 할 일 연속 기록: 해야 하는 날마다 체크했는지 (오늘 아직이면 어제부터 셈)
const rptDue = (r, day) => r.wd && r.wd.length ? r.wd.includes(wdOf(day)) : !isRest(day);
function rptStreak(r, end, D) {
  D = D || xGet('yp-rpt-done', {});
  const ok = day => { const v = D[`${r.id}|${day}`]; return !!v && v !== 'skip'; };   // 'skip'(내일로 미룸)은 못 한 날
  const days = []; let x = end;
  for (let k = 0; k < 90; k++, x = addDays(x, -1)) if (rptDue(r, x)) days.push(x);
  let i = days[0] === end && !ok(end) ? 1 : 0, cur = 0;   // 오늘 아직이면 어제부터
  while (i < days.length && ok(days[i])) { cur++; i++; }
  let best = 0, run = 0; days.forEach(day => { if (ok(day)) { run++; best = Math.max(best, run); } else run = 0; });
  return { cur, best: Math.max(best, r.best || 0) };
}
const RPT_MILES = [7, 14, 21, 30, 50, 100];
function rptMilestone(d, it) {   // 체크해서 7·14·30일이 되면 축하
  const r = repeats().find(x => x.id === it.rid); if (!r) return;
  const S = rptStreak(r, d.period.end);
  if (S.cur > (r.best || 0)) { const R = repeats(); const y = R.find(x => x.id === r.id); y.best = S.cur; xSet('yp-repeat', R); }
  if (RPT_MILES.includes(S.cur) && typeof showCelebrate === 'function') showCelebrate(`🔥 ${r.title} ${S.cur}일 연속!`, S.cur >= 30 ? '이 정도면 완전히 습관이 됐어요.' : '하루도 안 빠지고 해냈어요. 이대로 이어 가요.');
}

// ---- 6) 걸릴 시간 예상과 실제: 날마다 체크한 할 일의 예상(과목별)을 적어 두고, 그날 실제 과목 시간과 비교
function estLog(d, items) {
  const end = d.period.end, L = xGet('yp-est-log', {}), E = {};
  items.filter(x => x.done && x.src !== 'ypt').forEach(x => {
    let m = null;
    if (x.src === 'book') { const b = books().find(y => y.id === x.id); const n = b ? bookPace(d, b).todayN : 0; m = b && n ? bookUnitMin(d, b) * n : null; }
    else m = itemEst(d, x);
    if (m) { const s = x.sub || '기타'; E[s] = (E[s] || 0) + m; }
  });
  if (Object.keys(E).length) L[end] = E; else delete L[end];
  const lim = addDays(end, -30); Object.keys(L).forEach(k => { if (k < lim) delete L[k]; });
  xSet('yp-est-log', L);
}
let estFacMemo = { key: '', v: null };
function estCompare(d) {
  const key = d.period.end + '|' + d.today.minutes; if (estFacMemo.key === key) return estFacMemo.v;
  const H = d.habits, end = d.period.end, L = xGet('yp-est-log', {}), S = {};
  Object.entries(L).filter(([day]) => day < end && day >= addDays(end, -14)).forEach(([day, E]) => {
    Object.entries(E).forEach(([sub, e]) => {
      const a = ((H && H.byDay[day]) || {})[sub] || 0; if (e < 10) return;
      const x = S[sub] = S[sub] || { sub, e: 0, a: 0, days: 0 }; x.e += e; x.a += a; x.days++;
    });
  });
  const rows = Object.values(S).filter(x => x.days >= 2).map(x => Object.assign(x, { r: x.a / x.e, f: x.days >= 3 ? Math.min(1.8, Math.max(0.6, x.a / x.e)) : 1 })).sort((a, b) => b.e - a.e);
  return (estFacMemo = { key, v: rows }).v;
}
// 예상 시간 고치기: 기본값(제목에 시간 없는 계획·반복)만 과목별 배율을 곱함. 교재는 이미 내 기록으로 잼
function estAdj(d, it, base) {
  if (!base || !['plan', 'rpt'].includes(it.src) || minsIn(it.title)) return base;
  const R = estCompare(d).find(x => x.sub === (it.sub || '기타'));
  return R && R.f !== 1 ? Math.max(5, Math.round(base * R.f / 5) * 5) : base;
}
let estOpen = false;
function estCmpHtml(d) {
  const R = estCompare(d); if (!R.length) return '';
  const E = R.reduce((a, x) => a + x.e, 0), A = R.reduce((a, x) => a + x.a, 0), r = A / E;
  const lead = Math.abs(r - 1) < 0.15 ? '예상과 거의 맞아요 👍' : r > 1 ? `실제로는 <b>${(Math.round(r * 10) / 10)}배</b> 더 걸려요` : `실제로는 예상의 <b>${Math.round(r * 100)}%</b>만 걸려요`;
  const adj = R.filter(x => x.f !== 1 && Math.abs(x.f - 1) >= 0.1);
  return `<details class="est-cmp"${estOpen ? ' open' : ''}><summary>⏱ 예상과 실제 <small>최근 2주</small><span>${lead}</span></summary>
    ${R.map(x => `<div class="ec-row"><span><i class="dot" style="background:${subjectColor(x.sub)}"></i> ${esc(x.sub)} <small>${x.days}일</small></span><span>예상 ${hm(Math.round(x.e))} → 실제 <b>${hm(x.a)}</b></span><span class="${x.r > 1.15 ? 'down' : x.r < 0.85 ? 'up' : ''}">${Math.round(x.r * 10) / 10}배</span></div>`).join('')}
    <p class="insight">${adj.length ? `그래서 ${adj.map(x => `${esc(x.sub)} 할 일은 ${Math.round(x.f * 10) / 10}배${x.f !== x.r ? '(최대)' : ''}`).join(', ')}로 잡았어요. 제목에 '30분'처럼 시간을 쓴 할 일은 그대로 둬요.` : '3일 넘게 쌓이면 과목마다 예상 시간을 실제에 맞게 고쳐 잡아요.'} 실제 시간은 그 과목 전체 공부 시간이라, 할 일에 안 적은 공부도 들어가요.</p></details>`;
}

// ---- 8) 자주 미루는 할 일: 3번 넘게 내일로 옮긴 계획은 나누거나 지우자고 제안
const MV_WARN = 3;
function halfTitle(t) {   // "기출 20문제" → 10문제 (1/2) + 10문제 (2/2), "Unit 3~6" → 3~4 + 5~6, 없으면 (1/2) (2/2)
  const rg = t.match(/(\d+)\s*~\s*(\d+)/);
  if (rg && +rg[2] > +rg[1]) { const a = +rg[1], z = +rg[2], m = a + Math.floor((z - a + 1) / 2) - 1, f = (x, y) => x === y ? `${x}` : `${x}~${y}`; return [t.replace(rg[0], f(a, m)), t.replace(rg[0], f(m + 1, z))]; }
  const n = t.match(/(\d+)\s*(문제|개|쪽|강|지문|장|회|Day|Unit|단원|페이지|p)/i);
  if (n && +n[1] >= 2) { const a = Math.floor(+n[1] / 2), b = +n[1] - a; return [t.replace(n[0], `${a}${n[0].slice(n[1].length)}`) + ' (1/2)', t.replace(n[0], `${b}${n[0].slice(n[1].length)}`) + ' (2/2)']; }
  return [`${t} (1/2)`, `${t} (2/2)`];
}
function mvWarnHtml(d, items) {
  const W = items.filter(x => x.src === 'plan' && !x.done && (x.mv || 0) >= MV_WARN && !x.mvOk); if (!W.length) return '';
  const it = W[0], [h1, h2] = halfTitle(it.title);
  return `<div class="mv-warn" data-mvi="${it.i}"><div>🤔 <b>${esc(it.title)}</b>${jo(it.title, '을/를')} ${it.mv}번 미뤘어요. 한 번에 하기엔 커 보여요.</div>
    <div class="mv-opts"><button class="btn" data-mvact="split">✂️ 반씩 나누기</button><button class="btn" data-mvact="del">지우기</button><button class="btn" data-mvact="keep">그대로</button></div>
    <div class="mv-ex">나누면: 오늘 "${esc(h1)}" · 내일 "${esc(h2)}"</div></div>`;
}
function bindMvWarn(box, d) {
  const w = box.querySelector('.mv-warn'); if (!w) return;
  const i = +w.dataset.mvi, end = d.period.end;
  w.querySelectorAll('[data-mvact]').forEach(b => b.onclick = () => {
    const P = myPlan(), x = (P[end] || [])[i]; if (!x) return;
    const act = b.dataset.mvact;
    if (act === 'keep') x.mvOk = true;
    else if (act === 'del') { P[end].splice(i, 1); if (!P[end].length) delete P[end]; }
    else { const [h1, h2] = halfTitle(x.title), tom = addDays(end, 1); P[end][i] = { title: h1, subject: x.subject || '', done: false }; P[tom] = P[tom] || []; P[tom].push({ title: h2, subject: x.subject || '', done: false }); }
    savePlan(P); if (data) render(data);
  });
}

// ---- 10) 설정 찾기: 낱말로 설정 줄만 남기기
const SET_SYN = { 글씨: '글자', 폰트: '글자', 다크: '화면 색', 라이트: '화면 색', 어둡: '화면 색', 밝: '화면 색', 테마: '화면 색', 배지: '앱 아이콘', 숫자: '앱 아이콘', 저장: '백업', 복원: '불러오기', 밥: '아침', 식사: '아침', 잠: '취침', 기상: '기상', 휴일: '쉬는 날', 키: '열품타 키', 색: '색' };
let setQ = '';
function applySetFind() {
  const sb = $('setBody'); if (!sb) return;
  const q = setQ.trim().toLowerCase(), alt = Object.entries(SET_SYN).filter(([k]) => q && q.includes(k)).map(([, v]) => v.toLowerCase());
  const hit = el => { const t = el.textContent.toLowerCase(); return t.includes(q) || alt.some(a => t.includes(a)); };
  let any = 0;
  sb.querySelectorAll('.set-group').forEach(g => {
    const h = g.querySelector('h3'), gAll = !q || (h && hit(h));
    let n = 0;
    let last = null;
    g.querySelectorAll('.set-row').forEach(r => { const on = gAll || hit(r); r.hidden = !on; r.classList.remove('last-vis'); if (on) { n++; last = r; } });
    if (last && q) last.classList.add('last-vis');
    g.hidden = !n && !gAll; if (!g.hidden) any++;
  });
  const none = $('setFindNone'); if (none) { none.hidden = !q || !!any; none.textContent = `"${setQ.trim()}"에 맞는 설정이 없어요.`; }
}
(function setFindInit() {
  const inp = $('setFind'), sb = $('setBody'); if (!inp || !sb) return;
  inp.oninput = () => { setQ = inp.value; applySetFind(); };
  new MutationObserver(() => { if (setQ) applySetFind(); }).observe(sb, { childList: true, subtree: true });
})();

function renderMore9(d) {
  setFsTab(fsTab);
  try { renderGoalEta(d); } catch (e) { console.error(e); }
}
