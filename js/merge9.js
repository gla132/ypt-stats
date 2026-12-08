// ⑨ 비슷한 기능 합치기 (합치기-후보.md, 2026-12-08 승인)
//  1) 걸릴 시간: 한 계산 estOf() = 지난번 기록 → 교재 단원당 시간 → 과목 배율 → 기본값. 단원당 시간 추이에도 '지금 예상에 쓰는 값'을 같이 보여 줌
//  3) 목표 채우는 시각: 오늘 시간표가 있으면 시간표 기준(🎯 지점과 같은 시각), 없으면 쉬는 비율 기준 — 홈 한 줄을 누르면 시간표로
//  4) 이번 달: '이번 달 결산' 카드를 회고 '이번 달' 탭 안으로
//  6) 내 시간표 아래 실행률 · 늦은 시작 · 🎯 목표 지점 → '📊 계획 대비 오늘' 한 칸
//  7) 레벨업: 하루 목표 레벨업과 집중 레벨업을 한 주에 한 번만 (하나에 답하면 둘 다 7일 쉼), 같이 올릴 수 있으면 같이 알려 줌
//  8) 연속 기록: 성장 기록에 반복 할 일 연속까지 모으고, 홈엔 가장 긴 연속 하나만
//  2) 체크 시각 키(yp-done-at·yp-done-log), 5) 미룬 기록(mv·yp-mv-log)은 담는 내용이 달라 합치면 기록이 사라져서 그대로 둠

// ---- 1) 걸릴 시간 한 계산
function estOf(d, it) {
  if (typeof itemEst !== 'function') return null;
  const base = itemEst(d, it);
  return typeof estAdj === 'function' ? estAdj(d, it, base) : base;   // estAdj = 지난번 기록(feat-now) → 과목 배율(more9)
}
if (typeof unitTrendHtml === 'function') {
  const m9Unit0 = unitTrendHtml;
  unitTrendHtml = function (d) {
    let h = m9Unit0.apply(this, arguments);
    try {
      if (!h || typeof bookUnitMin !== 'function') return h;
      const L = books().filter(b => b.done < b.total).map(b => `${esc(b.name)} ${Math.round(bookUnitMin(d, b))}분`);
      if (L.length) h += `<p class="insight" style="margin-top:4px">⏱ 오늘 할 일 예상엔 최근 30일 중간값을 써요: ${L.join(' · ')}</p>`;
    } catch (e) { console.error(e); }
    return h;
  };
}

// ---- 3) 목표 채우는 시각 하나로
if (typeof renderGoalEta === 'function') {
  const m9Eta0 = renderGoalEta;
  renderGoalEta = function (d) {
    m9Eta0.apply(this, arguments);
    try {
      const el = $('goalEta'); if (!el || typeof ttGoalPoint !== 'function' || typeof ttSaved !== 'function') return;
      const day = d.period.end, rows = (ttSaved()[day] || []).slice().sort((a, b) => a.s - b.s); if (!rows.length || d.today.date !== day) return;
      const G = ttGoalPoint(d, day, rows, true); if (!G || G.done) return;
      el.hidden = false;
      el.innerHTML = G.short
        ? `<a href="#timetable" class="m9-eta">🗓️ 오늘 시간표를 다 해도 목표의 <b>${G.pct}%</b> · <b>${hm(G.short)}</b> 더 넣어야 해요 ›</a>`
        : `<a href="#timetable" class="m9-eta">🎯 시간표대로 하면 <b>${tclock(G.at)}</b>쯤 목표 달성 ›</a>`;
    } catch (e) { console.error(e); }
  };
}

// ---- 4) 이번 달 결산 → 회고 '이번 달' 탭 안
function m9MonthHome() { const mb = $('monBody'), sec = $('secMonth'); if (mb && sec && mb.parentNode !== sec) sec.appendChild(mb); }
function m9MonthPlace(d) {
  const sec = $('secMonth'), mb = $('monBody'), rb = $('reportBody'); if (!sec || !mb || !rb) return;
  sec.classList.add('t5-gone');
  const mode = (typeof rvMode !== 'undefined' && rvMode) || (d.period.days === 1 ? 'day' : 'week');
  if (mode !== 'month') { m9MonthHome(); return; }
  let box = $('m9Month');
  if (!box) { rb.insertAdjacentHTML('beforeend', '<div class="m9-month" id="m9Month"><div class="subhead">📅 이번 달 결산 <small>지난달과 비교</small></div></div>'); box = $('m9Month'); }
  box.appendChild(mb);
}
if (typeof renderReport === 'function') {
  const m9Rep0 = renderReport;
  renderReport = function (d) { m9MonthHome(); const r = m9Rep0.apply(this, arguments); try { m9MonthPlace(d); } catch (e) { console.error(e); } return r; };
}

// ---- 6) 계획 대비 오늘 한 칸
function m9Plan() {
  const ex = $('execBody'), body = $('myTtBody'); if (!ex || !body) return;
  let box = $('m9Plan');
  if (!box) { ex.insertAdjacentHTML('beforebegin', '<div class="m9-plan" id="m9Plan"><div class="subhead">📊 계획 대비 오늘 <span class="tag-merge">합침</span></div><div id="m9PlanGoal"></div></div>'); box = $('m9Plan'); }
  box.appendChild(ex);
  const g = $('m9PlanGoal'), nw = body.querySelectorAll('.mt-goal');
  if (nw.length) { g.innerHTML = ''; nw.forEach(x => g.appendChild(x)); }
  box.hidden = !g.children.length && !ex.textContent.trim();
}
['renderExec', 'renderMyTt'].forEach(fn => {
  if (typeof window[fn] !== 'function') return;
  const f0 = window[fn];
  window[fn] = function () { const r = f0.apply(this, arguments); try { m9Plan(); } catch (e) { console.error(e); } return r; };
});

// ---- 7) 레벨업: 한 주에 한 번만
if (typeof saveSet === 'function') {
  const m9Save0 = saveSet;
  saveSet = function (patch) {
    if (patch && patch.goalAskAt && !patch.focusStepAt) patch = Object.assign({}, patch, { focusStepAt: patch.goalAskAt });
    else if (patch && patch.focusStepAt && !patch.goalAskAt) patch = Object.assign({}, patch, { goalAskAt: patch.focusStepAt });
    return m9Save0.call(this, patch);
  };
}
if (typeof renderGoalLevel === 'function') {
  const m9Gl0 = renderGoalLevel;
  renderGoalLevel = function (d) {
    const r = m9Gl0.apply(this, arguments);
    try {
      const LV = typeof levelFor === 'function' ? levelFor(d) : null, st = $('glStep');
      if (LV && LV.ready) {
        const html = `<div class="m9-lv">⏱ 이번 주엔 집중 길이도 <b>${hm(LV.next)}</b>으로 올릴 수 있어요. <a href="#pattern">기록 › 패턴에서 올리기 ›</a></div>`;
        if (st) st.insertAdjacentHTML('afterend', html); else { const b = $('goalBody'); if (b) b.insertAdjacentHTML('beforeend', html); }
      }
    } catch (e) { console.error(e); }
    return r;
  };
}

// ---- 8) 연속 기록 모으기
function m9StudyStreak(d) {   // 하루 10분 넘게 공부한 날이 이어진 수 (쉬는 날은 건너뜀, 오늘 아직이면 어제부터)
  const W = d.wide || {}, end = d.period.end, on = x => (W[x] || 0) >= 10;
  let cur = 0, x = on(end) ? end : addDays(end, -1);
  for (let k = 0; k < 365 && (on(x) || (typeof isRest === 'function' && isRest(x))); k++) { if (on(x)) cur++; x = addDays(x, -1); }
  return cur;
}
function m9RptStreaks(d) {
  if (typeof repeats !== 'function' || typeof rptStreak !== 'function') return [];
  const D = xGet('yp-rpt-done', {});
  return repeats().map(r => Object.assign({ title: r.title, sub: r.sub }, rptStreak(r, d.period.end, D))).filter(x => x.cur || x.best).sort((a, b) => b.cur - a.cur);
}
if (typeof renderStreaks === 'function') {
  const m9St0 = renderStreaks;
  renderStreaks = function (d) {
    const r = m9St0.apply(this, arguments);
    try {
      const box = $('streakBody'); if (!box) return r;
      const S = m9StudyStreak(d), R = m9RptStreaks(d);
      box.insertAdjacentHTML('afterbegin', `<div class="m9-st"><span>📚 공부 연속</span><b>${S ? `🔥 ${S}일` : '-'}</b></div>`);
      if (R.length) box.insertAdjacentHTML('beforeend', `<div class="subhead" style="margin-top:12px">🔁 반복 할 일 연속</div>` +
        R.map(x => `<div class="m9-st"><span><i class="dot" style="background:${subjectColor(x.sub || '기타')}"></i> ${esc(x.title)}</span><b>${x.cur ? `🔥 ${x.cur}일` : '-'}</b><small>최고 ${x.best}일</small></div>`).join(''));
    } catch (e) { console.error(e); }
    return r;
  };
}
function m9BestStreak(d) {
  const C = [];
  const S = m9StudyStreak(d); if (S) C.push({ t: '공부', n: S });
  try { const s = streaksFor(d)[0]; if (s && s.cur) C.push({ t: s.sub, n: s.cur }); } catch (e) { }
  const R = m9RptStreaks(d)[0]; if (R && R.cur) C.push({ t: R.title, n: R.cur });
  return C.sort((a, b) => b.n - a.n)[0] || null;
}
if (typeof renderHomeCard === 'function') {
  const m9Hc0 = renderHomeCard;
  renderHomeCard = function (d) {
    const r = m9Hc0.apply(this, arguments);
    try {
      const B = m9BestStreak(d);
      document.querySelectorAll('#homeBody .hc-st, #nightCard .hc-st').forEach(el => { if (B) el.textContent = `${B.t} ${B.n}일 연속`; else el.remove(); });
    } catch (e) { console.error(e); }
    return r;
  };
}
