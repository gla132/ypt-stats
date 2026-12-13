// 할 일 제안·슬럼프·회고·추이선·핵심 숫자
// ---- 할 일 제안: 열품타 할 일(완료·미완)과 최근 공부 기록으로 내일·모레·일주일 계획 만들기
let planRange = 0, todoSubj = localStorage.getItem('yp-todo-subj') || '', lastTodos = null;
const PRI = { 3: '높음', 2: '보통', 1: '낮음' };
// 할 일 페이지 위 과목 버튼: 고른 과목의 할 일·제안만 보기


// ---- 슬럼프 감지: 최근 3일이 모두 평소의 70%보다 적으면 가벼운 계획을 제안
function slumpFor(d) {
  const end = d.period.end, w = d.wide || {};
  const last3 = [1, 2, 3].map(i => w[addDays(end, -i)] || 0);
  const prev = [...Array(14)].map((_, i) => w[addDays(end, -4 - i)] || 0);
  const usual = Math.round(prev.reduce((a, b) => a + b, 0) / 14);
  const force = new URLSearchParams(location.search).has('slump');
  if (!force && (usual < 60 || !last3.every(v => v < usual * 0.7))) return null;
  const recent = Math.round(last3.reduce((a, b) => a + b, 0) / 3);
  const light = Math.max(60, Math.min(goals().daily, Math.round((recent + usual) / 2 / 10) * 10));
  return { usual, recent, light, last3 };
}
function renderSlump(d) {
  const box = $('slumpCard'), S = slumpFor(d), end = d.period.end;
  if (!S || SET.slumpHide === end) { box.hidden = true; return; }
  const on = SET.lightDay === end;
  box.hidden = false;
  box.innerHTML = `<h3>${on ? '🌱 오늘은 가벼운 계획' : '😮‍💨 최근 3일이 평소보다 적어요'}</h3>
    <p>최근 3일 하루 평균 <b>${hm(S.recent)}</b>, 그 전 2주는 하루 평균 <b>${hm(S.usual)}</b>였어요.</p>
    ${on ? `<p>오늘 목표를 <b>${hm(S.light)}</b>으로 낮춰서 시간표와 할 일 제안을 줄였어요. 조금씩 다시 올려 봐요.</p>
      <div style="display:flex;gap:6px;margin-top:8px"><button class="btn" id="slumpOff">원래 목표로</button></div>`
    : `<p>무리하지 말고 오늘은 <b>${hm(S.light)}</b>만 해 볼까요? 시간표와 할 일 제안이 그만큼 줄어들어요.</p>
      <div style="display:flex;gap:6px;margin-top:8px"><button class="btn primary" id="slumpOn" style="width:auto;padding:6px 14px;font-size:13px">가벼운 계획으로</button><button class="btn" id="slumpHide">괜찮아요</button></div>`}`;
  const sOn = $('slumpOn'), sOff = $('slumpOff'), sH = $('slumpHide');
  if (sOn) sOn.onclick = () => { saveSet({ lightDay: end, lightGoal: S.light }); show(); };
  if (sOff) sOff.onclick = () => { saveSet({ lightDay: '', lightGoal: 0 }); show(); };
  if (sH) sH.onclick = () => { saveSet({ slumpHide: end }); renderSlump(d); };
}

// ---- 집중 길이 단계 올리기: 최근 7일 목표 집중을 잘 지키면 10분 늘리자고 제안 (일주일에 한 번)
// ---- 주간 회고: 이번 주(월~일)를 지난주와 비교해 잘한 점·아쉬운 점
function weeklyReview(d, skipTotal) {
  const end = d.period.end, ws = d.week.start, n = WD.indexOf(wdOf(end)) + 1;
  const thisDays = [...Array(n)].map((_, i) => addDays(ws, i));
  return rangeReview(d, thisDays, thisDays.map(x => addDays(x, -7)), { prev: '지난주', cur: '이번 주', nxt: '다음 주', skipTotal });
}
function monthlyReview(d) {
  const end = d.period.end, ms = end.slice(0, 8) + '01', n = +end.slice(8);
  const thisDays = [...Array(n)].map((_, i) => addDays(ms, i));
  const pm = addDays(ms, -1).slice(0, 8) + '01', pmDays = +addDays(ms, -1).slice(8);
  const lastDays = [...Array(Math.min(n, pmDays))].map((_, i) => addDays(pm, i));
  return rangeReview(d, thisDays, lastDays, { prev: '지난달', cur: '이번 달', nxt: '남은 기간' });
}
// 기간 회고 공통: 지난 기간 같은 날수와 비교해 잘한 점·아쉬운 점
function rangeReview(d, thisDays, lastDays, U) {
  const H = d.habits, end = d.period.end, w = d.wide || {}, g = goals();
  const sumW = L => L.reduce((a, x) => a + (w[x] || 0), 0);
  const subjOf = L => { const o = {}; L.forEach(x => Object.entries((H && H.byDay[x]) || {}).forEach(([k, v]) => o[k] = (o[k] || 0) + v)); return o; };
  const now = sumW(thisDays), was = sumW(lastDays), sNow = subjOf(thisDays), sWas = subjOf(lastDays);
  (d.today.subjects || []).forEach(x => { const have = ((H && H.byDay[end]) || {})[x.subject] || 0; if (x.minutes > have) sNow[x.subject] = (sNow[x.subject] || 0) + x.minutes - have; });
  const good = [], bad = [];
  if (U.skipTotal) {}   // 리포트 본문에 이미 지난주 비교가 있으면 다시 말하지 않음
  else if (was) (now >= was ? good : bad).push(now >= was ? `${U.prev} 같은 기간보다 <b>${hm(now - was)} 더</b> 했어요 (${hm(now)}).` : `${U.prev} 같은 기간보다 <b>${hm(was - now)} 덜</b> 했어요 (${hm(now)}).`);
  else if (now) good.push(`${U.cur} 지금까지 <b>${hm(now)}</b> 했어요.`);
  // 지난 기간 과목 기록이 충분히 있을 때만 과목끼리 비교
  const wasSub = Object.values(sWas).reduce((a, b) => a + b, 0), canCmp = was > 0 && wasSub >= was * 0.6;
  const diffs = canCmp ? [...new Set([...Object.keys(sNow), ...Object.keys(sWas)])].map(k => ({ k, d: (sNow[k] || 0) - (sWas[k] || 0) })).sort((a, b) => b.d - a.d) : [];
  if (diffs[0] && diffs[0].d >= 30) good.push(`<b>${esc(diffs[0].k)}</b>${jo(diffs[0].k, '을/를')} ${U.prev}보다 ${hm(diffs[0].d)} 더 했어요.`);
  const hitDays = thisDays.filter(x => dayGoal(d, x) && (w[x] || 0) >= dayGoal(d, x)).length;
  if (hitDays) good.push(`하루 목표를 <b>${hitDays}일</b> 달성했어요 (${thisDays.length}일 중).`);
  const st = streaksFor(d)[0]; if (st && st.cur >= 3 && good.length < 3) good.push(`${esc(st.sub)}${jo(st.sub, '을/를')} <b>${st.cur}일 연속</b> 공부하고 있어요.`);
  const best = thisDays.slice().sort((a, b) => (w[b] || 0) - (w[a] || 0))[0];
  if (best && w[best] && good.length < 3) good.push(`가장 많이 한 날은 ${+best.slice(5, 7)}/${+best.slice(8)}(${wdOf(best)}) ${hm(w[best])}이에요.`);
  const worst = diffs[diffs.length - 1]; if (worst && worst.d <= -30) bad.push(`<b>${esc(worst.k)}</b>${jo(worst.k, '을/를')} ${U.prev}보다 ${hm(-worst.d)} 덜 했어요.`);
  const zero = subjList(d).filter(k => !(sNow[k] > 0)); if (zero.length && bad.length < 3) bad.push(`${U.cur}에 <b>${esc(zero.join('·'))}</b>${jo(zero[zero.length - 1], '은/는')} 한 번도 안 했어요.`);
  const low = thisDays.filter(x => x !== end && !isRest(x) && (w[x] || 0) < 60).length; if (low && bad.length < 3) bad.push(`${low}일은 1시간도 못 했어요.`);
  const ex = thisDays.map(x => execFor(d, x)).filter(Boolean);
  if (ex.length && bad.length < 3) { const a = Math.round(ex.reduce((s, x) => s + x.rate, 0) / ex.length * 100); (a >= 80 ? good : bad).push(`내 시간표 실행률은 평균 ${a}%예요.`); }
  const weak = zero[0] || (worst && worst.d < 0 ? worst.k : null);
  const next = weak ? `${U.nxt}엔 <b>${esc(weak)}</b>부터 챙겨 봐요.` : `이 흐름 그대로 ${U.nxt}도 이어 가요.`;
  if (!good.length && !bad.length) bad.push('아직 판단할 기록이 적어요.');
  return { good: good.slice(0, 3), bad: bad.slice(0, 3), next, now, was, sNow, sWas, canCmp, cur: U.cur, prev: U.prev };
}
// 회고: 오늘 · 이번 주 · 이번 달
let rvMode = null;
function reviewBlock(d) {
  const mode = rvMode || (d.period.days === 1 ? 'day' : 'week');
  const R = mode === 'day' ? dailyReview(d) : mode === 'month' ? monthlyReview(d) : weeklyReview(d, d.period.days !== 1);
  const T = { day: '오늘 판단 (잘한 점·부족한 점)', week: `이번 주 회고${wdOf(d.period.end) === '일' ? '' : ' (지금까지)'}`, month: `${+d.period.end.slice(5, 7)}월 회고 (지금까지)` }[mode];
  let C = R;
  if (mode === 'day') {   // 오늘은 어제 하루와 비교
    const H = d.habits, y = addDays(d.period.end, -1), sNow = {};
    (d.today.subjects || []).forEach(x => sNow[x.subject] = x.minutes);
    const sWas = Object.assign({}, (H && H.byDay[y]) || {}), was = (d.wide || {})[y] || 0;
    C = { now: d.today.minutes, was, sNow, sWas, canCmp: Object.values(sWas).reduce((a, b) => a + b, 0) >= was * 0.6, cur: '오늘', prev: '어제' };
  }
  return `<div class="rv-head"><span class="subhead" style="margin:0">${T}</span><div class="pills" id="rvSeg">${[['day', '오늘'], ['week', '이번 주'], ['month', '이번 달']].map(([k, t]) => `<button data-rv="${k}" class="${k === mode ? 'on' : ''}">${t}</button>`).join('')}</div></div>${reviewHtml(R)}${cmpBarsHtml(C)}${typeof moodRangeHtml === 'function' ? moodRangeHtml(d, mode) : ''}`;
}
// 이번 기간 vs 지난 기간(같은 날수) 과목별 막대: 진한 막대 = 이번, 옅은 막대 = 지난
function cmpBarsHtml(C) {
  if (!C || (!C.now && !C.was)) return '';
  const keys = [...new Set([...Object.keys(C.sNow || {}), ...(C.canCmp ? Object.keys(C.sWas || {}) : [])])].filter(k => (C.sNow[k] || 0) + (C.canCmp ? C.sWas[k] || 0 : 0) > 0)
    .sort((a, b) => (C.sNow[b] || 0) - (C.sNow[a] || 0));
  const mx = Math.max(1, ...keys.map(k => Math.max(C.sNow[k] || 0, C.canCmp ? C.sWas[k] || 0 : 0)));
  const prevL = C.prev === '어제' ? '어제' : `${C.prev} 같은 기간`;
  return `<div class="cb">
    <div class="cb-head"><span><b>${hm(C.now)}</b> ${C.was ? deltaHtml(C.now, C.was) : ''}</span><span class="cb-was">${prevL} ${hm(C.was)}</span></div>
    ${keys.map(k => { const a = C.sNow[k] || 0, b = C.canCmp ? C.sWas[k] || 0 : null, col = subjectColor(k);
      return `<div class="cb-row"><span class="cb-k"><i class="dot" style="background:${col}"></i>${esc(k)}</span>
        <div class="cb-bars"><i style="width:${a / mx * 100}%;background:${col}"></i>${b != null ? `<i class="was" style="width:${b / mx * 100}%;background:${col}"></i>` : ''}</div>
        <span class="cb-v">${hm(a)}${b != null ? ' ' + deltaHtml(a, b, true) : ''}</span></div>`; }).join('')}
    <div class="cb-leg">${C.canCmp ? `진한 막대 = ${C.cur} · 옅은 막대 = ${prevL}` : `${prevL}의 과목별 기록은 앱에 없어서 전체 시간만 비교해요.`}</div>
  </div>`;
}
function bindReview(d) {
  document.querySelectorAll('#rvSeg button').forEach(b => b.onclick = () => { rvMode = b.dataset.rv; renderReport(d); });
}
function reviewHtml(R) {
  return R.good.map(x => `<div class="rv">👍 ${x}</div>`).join('') + R.bad.map(x => `<div class="rv">🤔 ${x}</div>`).join('') + `<div class="rv">➡️ ${R.next}</div>`;
}

// ---- 작은 추이선 (스파크라인)
function spark(vals, opt = {}) {
  if (!vals.length || vals.every(v => !v)) return '';
  const W = 100, H = 24, mx = Math.max(...vals, opt.goal || 0) || 1, n = vals.length;
  const X = i => n === 1 ? W / 2 : i / (n - 1) * W, Y = v => H - 2 - v / mx * (H - 4);
  const pts = vals.map((v, i) => `${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join(' ');
  return `<svg class="spark" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="${opt.label || '추이'}">
    ${opt.goal ? `<line class="gl" x1="0" x2="${W}" y1="${Y(opt.goal)}" y2="${Y(opt.goal)}"/>` : ''}
    <polygon class="ar" points="0,${H} ${pts} ${W},${H}"/><polyline class="ln" points="${pts}"/>
    <line class="pt" x1="${X(n - 1)}" x2="${X(n - 1)}" y1="${Y(vals[n - 1])}" y2="${Y(vals[n - 1])}"/></svg>`;
}
function renderSparks(d) {
  const p = d.period, w = d.wide || {}, H = d.habits, g = goals();
  const n = Math.max(7, p.days), dates = [...Array(n)].map((_, i) => addDays(p.end, i - n + 1));
  const daily = dates.map(x => w[x] || 0);
  const cap = `<div class="spark-cap"><span>${+dates[0].slice(5, 7)}/${+dates[0].slice(8)}</span><span>${n}일</span></div>`;
  $('kTotal').insertAdjacentHTML('beforeend', spark(daily, { goal: g.daily, label: `최근 ${n}일 하루 공부시간 추이, 점선은 하루 목표` }) + cap);
  const ma = dates.map(x => { let s = 0; for (let i = 0; i < 7; i++) s += w[addDays(x, -i)] || 0; return Math.round(s / 7); });
  $('kAvg').insertAdjacentHTML('beforeend', spark(ma, { label: '7일 평균 추이' }) + `<div class="spark-cap"><span>7일 평균 흐름</span><span>${ma[ma.length - 1] >= ma[0] ? '▲' : '▼'}</span></div>`);
  $('kDays').insertAdjacentHTML('beforeend', `<div class="sparkdays" role="img" aria-label="공부한 날 표시">${daily.map((v, i) => `<i class="${v ? 'on' : ''}" title="${dates[i].slice(5)} ${hm(v)}"></i>`).join('')}</div>` + cap);
  if (H) { const lf = dates.map(x => Math.max(0, ...(H.focusByDay[x] || []).map(b => b.e - b.s))); $('kFocus').insertAdjacentHTML('beforeend', spark(lf, { goal: H.focusLen, label: '날짜별 최장 집중, 점선은 목표 집중' }) + cap); }
}

// ---- 페이지 맨 위 핵심 숫자 3개
function renderKeys(d) {
  const p = d.period, g = goals(), H = d.habits, f = d.focus || {}, w = d.wide || {};
  const K = (id, arr) => { const el = $('keys-' + id); if (el) el.innerHTML = arr.map(([k, v]) => `<div><div class="k">${k}</div><div class="v">${v}</div></div>`).join(''); };
  const items = (d.todos && d.todos.items) || [], wk = items.filter(x => String(x.date || '').slice(0, 10) >= addDays(p.end, -6));
  const TI = (() => { try { return todayItems(d); } catch { return null; } })();
  K('todo', [['오늘 남은 할 일', TI ? TI.filter(x => !x.done).length + '개' : '-'], ['열품타 미완', items.filter(x => !isDoneTodo(x)).length + '개'], ['7일 완료율', wk.length ? Math.round(wk.filter(isDoneTodo).length / wk.length * 100) + '%' : '-']]);
  const myT = ttSaved()[p.end] || [], ex = execFor(d, p.end);
  K('timetable', [['오늘 계획', myT.length ? hm(myT.reduce((a, r) => a + r.e - r.s, 0)) : '없음'], ['오늘 실행률', ex ? Math.round(ex.rate * 100) + '%' : '-'], ['집중 길이', H ? hm(H.focusLen) : '-']]);
  const dd = (d.ddays || [])[0];
  K('goals', [['오늘', g.daily ? Math.round(d.today.minutes / dayGoal(d, p.end) * 100) + '%' : '-'], ['이번 주', g.weekly ? Math.round(d.week.total / g.weekly * 100) + '%' : '-'], ['디데이', dd ? `D-${dd.left}` : '-']]);
  const LV = levelFor(d), rs = d.rest;
  K('pattern', [['집중 레벨', LV ? `Lv.${LV.lv} ${hm(LV.L)}` : '-'], ['레벨업까지', LV ? (LV.max ? '최고 단계' : LV.ready ? '준비 완료' : `${LV.need - LV.hit}일 더`) : '-'], ['하루 빈 시간', rs && rs.count ? hm(rs.per_day) : '-']]);
  const ym = p.end.slice(0, 7), mDays = Object.keys(w).filter(k => k.startsWith(ym)), mt = mDays.reduce((a, k) => a + w[k], 0);
  K('calendar', [[`${+ym.slice(5)}월 합계`, hm(mt)], ['하루 평균', hm(Math.round(mt / +p.end.slice(8)))], ['목표 달성', mDays.filter(k => dayGoal(d, k) && w[k] >= dayGoal(d, k)).length + '일']]);
  const r = d.ranking || {}, rc = r.category, ro = r.overall;
  K('rank', [[`${esc(r.category_name || '분야')} 순위`, rc ? rc.rank.toLocaleString() + '위' : '-'], ['상위', rc && rc.total ? Math.max(1, Math.round(rc.rank / rc.total * 100)) + '%' : '-'], ['전체 순위', ro ? ro.rank.toLocaleString() + '위' : '-']]);
}

// ---- 밤 정리: 밤 11시 ~ 새벽 5시에는 홈 맨 위에 오늘 정리 + 내일 제안
function renderNight(d) {
  const h = new Date(Date.now() + 9 * 3600e3).getUTCHours();
  const force = new URLSearchParams(location.search).has('night');
  const box = $('nightCard');
  const sunday = wdOf(d.period.end) === '일' && (h >= 21 || h < DAY_START);
  if (!(force || sunday || h >= 23 || h < DAY_START)) { box.hidden = true; return; }
  const t = d.today, g = dayGoal(d, d.period.end), ex = execFor(d, d.period.end);
  const S = (() => { try { return buildSuggestions(d); } catch { return null; } })();
  const T = (() => { try { return buildTimetable(d, 1); } catch { return null; } })();
  const R = dailyReview(d), low = (R.lowSubs || [])[0], tom = S ? S.out[S.days[1]].slice(0, 3) : [];
  const W = sunday || new URLSearchParams(location.search).has('review') ? weeklyReview(d) : null;
  box.hidden = false;
  // 하루 마무리: 잘한 점 1줄 · 부족한 점 1줄 → 부족한 과목은 버튼 하나로 내일 계획에
  box.innerHTML = `<h3>🌙 하루 마무리</h3>
    <p>오늘 <b>${hm(t.minutes)}</b> 공부했어요${g ? ` (목표의 ${Math.round(t.minutes / g * 100)}%)` : ''}.${ex ? ` 내 시간표는 ${Math.round(ex.rate * 100)}% 해냈어요.` : ''}</p>
    ${R.good[0] ? `<p class="rv">👍 ${R.good[0]}</p>` : ''}${R.bad[0] ? `<p class="rv">🤔 ${R.bad[0]}</p>` : ''}
    ${low && !isRest(addDays(d.period.end, 1)) ? `<div class="step" id="nightAct"><span>오늘 부족했던 <b>${esc(low.sub)}</b>(${hm(low.have)}/${hm(low.need)})${jo(low.sub, '을/를')} 내일 먼저 할까요?</span>
      <span style="display:flex;gap:4px;flex-shrink:0"><button class="btn" data-na="tt">시간표 첫 교시로</button><button class="btn" data-na="todo">할 일에</button></span></div>` : ''}
    <p class="more-link"><a href="#stats" data-rv="day">잘한 점·부족한 점 전체 보기 ›</a></p>
    <h3 style="margin-top:12px">내일은</h3>
    ${isRest(addDays(d.period.end, 1)) && !(T && T.rows.length) ? '<p>🌿 내일은 쉬는 날이에요. 오늘 한 걸 가볍게 훑어보고 푹 쉬어요.</p>' : ''}
    ${T && T.rows.length ? `<p>${tclock(T.rows[0].s)}에 시작해서 ${T.rows.filter(r => !r.rest).length}교시 (${hm(T.studied)}) · <a href="#timetable">시간표 보기</a></p>` : ''}
    ${tom.map(x => `<div class="sug"><span class="pri p${x.pri}">${PRI[x.pri]}</span><span><i class="dot" style="background:${subjectColor(x.subject)};margin-right:5px"></i>${esc(x.title)}</span></div>`).join('')}
    ${tom.length ? '<p class="more-link"><a href="#todo">할 일 제안 전체 보기 ›</a></p>' : ''}
    ${W ? `<h3 style="margin-top:12px">📝 이번 주 회고</h3>${W.good[0] ? `<p class="rv">👍 ${W.good[0]}</p>` : ''}${W.bad[0] ? `<p class="rv">🤔 ${W.bad[0]}</p>` : ''}<p class="more-link"><a href="#stats" data-rv="week">이번 주 회고 전체 보기 ›</a></p>` : ''}`;
  box.querySelectorAll('a[data-rv]').forEach(a => a.onclick = () => { rvMode = a.dataset.rv; });
  box.querySelectorAll('[data-na]').forEach(b => b.onclick = () => {
    const day = addDays(d.period.end, 1), lack = Math.max(30, Math.round((low.need - low.have) / 10) * 10);
    let msg;
    if (b.dataset.na === 'tt') msg = putFirst(d, day, low.sub) ? `내일 시간표 첫 교시를 <b>${esc(low.sub)}</b>${jo(low.sub, '으로/로')} 바꿨어요. <a href="#timetable">시간표 보기</a>` : '내일 시간표를 만들 기록이 부족해요.';
    else {
      const p = myPlan(), title = `${low.sub} 보충 ${hm(lack)}`;
      p[day] = p[day] || []; if (!p[day].some(x => x.title === title)) p[day].push({ title, subject: low.sub, done: false }); savePlan(p);
      msg = `내일 할 일에 <b>${esc(title)}</b>${jo(title, '을/를')} 넣었어요. <a href="#todo">할 일 보기</a>`;
    }
    $('nightAct').innerHTML = `<span>✓ ${msg}</span>`;
  });
  if (typeof moodNight === 'function') moodNight(d, box);   // 컨디션 한 줄
}
// 그날 내 시간표의 첫 교시를 이 과목으로 (없으면 틀 → 추천 시간표로 먼저 채움). 과목 시간이 줄지 않게 서로 바꿈
function putFirst(d, day, sub) {
  let rows = ttSaved()[day];
  if (!rows || !rows.length) {
    const tpl = ttTpl()[dayType(day)], T = (() => { try { return buildTimetable(d, 1); } catch { return null; } })();
    rows = SET.tplAuto && tpl && tpl.length ? tpl : T ? T.rows.filter(r => !r.rest).map(r => ({ s: r.s, e: r.e, sub: r.sub })) : [];
  }
  rows = rows.map(r => Object.assign({}, r)).sort((a, b) => a.s - b.s);
  if (!rows.length) return false;
  const i = rows.findIndex(r => r.sub === sub);
  if (i > 0) { rows[i].sub = rows[0].sub; rows[0].sub = sub; } else if (i < 0) rows[0].sub = sub;
  saveTt(day, rows);
  return true;
}

// ---- 카드마다 결론 한 줄
function setTLDR(anchorId, text) {
  const a = $(anchorId); if (!a) return;
  const pane = a.closest('[data-tl]');   // 탭 카드: 탭마다 결론을 따로 두고, 보이는 탭 것만
  if (pane) { pane.dataset.tl = text || ''; if (pane.hidden) return; }
  const sec = a.closest('section'); if (!sec) return;
  let p = sec.querySelector(':scope > .tldr');
  if (!text) { if (p) p.remove(); return; }
  if (!p) { p = document.createElement('p'); p.className = 'tldr'; sec.querySelector(':scope > h2').after(p); }
  p.innerHTML = text;
}
function renderTLDRs(d) {
  const p = d.period, H = d.habits, f = d.focus, r = d.rest;
  const span = p.days === 1 ? '오늘' : `${p.days}일 동안`;
  const st = p.subjects.reduce((a, x) => a + x.minutes, 0);
  setTLDR('dailyWrap', (p.days === 1 ? `오늘 ${hm(p.total)} 공부했어요.` : `${span} ${hm(p.total)}, 하루 평균 ${hm(p.daily_avg || 0)} 공부했어요.`) + (p.subjects[0] && st ? ` ${esc(p.subjects[0].subject)}${jo(p.subjects[0].subject, '이/가')} ${Math.round(p.subjects[0].minutes / st * 100)}%로 가장 많아요.` : ''));
  if (d.compare) { const df = p.total - d.compare.prevTotal; setTLDR('cmpBody', df >= 0 ? `이전보다 ${hm(df)} 더 했어요.` : `이전보다 ${hm(-df)} 덜 했어요.`); }
  setTLDR('restBody', r && r.count ? `공부 사이가 하루 평균 ${hm(r.per_day)} 비어요.` : '');
  whenTLDR(d);
  setTLDR('diagBody', H ? `${hm(H.focusLen)} 공부하고 ${H.bestBreak ? H.bestBreak.k : '10분'} 쉬는 게 잘 맞아요.` : '');
  const T = (() => { try { return buildTimetable(d, ttOffset); } catch { return null; } })();
  setTLDR('ttBody', T && T.rows.length ? `${['오늘', '내일', '모레'][ttOffset]} ${tclock(T.rows[0].s)}에 시작해서 ${T.rows.filter(x => !x.rest).length}교시예요.` : '');
  const ym = p.end.slice(0, 7), mt = Object.entries(d.wide).filter(([k]) => k.startsWith(ym)).reduce((a, [, v]) => a + v, 0);
  setTLDR('calGrid', `${+ym.slice(5)}월에 지금까지 ${hm(mt)}, 하루 평균 ${hm(Math.round(mt / +p.end.slice(8)))} 했어요.`);
  planTLDR(d);
}

// ---- 긴 목록은 5개만, 나머지는 '더 보기'
const moreOpen = new Set();
function moreify(box, sel, key, n = 5) {
  if (!box) return;
  box.querySelectorAll(`:scope .more[data-key="${key}"]`).forEach(b => b.remove());
  const items = [...box.querySelectorAll(sel)]; if (items.length <= n) return;
  const open = moreOpen.has(key);
  items.slice(n).forEach(x => x.hidden = !open);
  const b = document.createElement('button'); b.className = 'more'; b.dataset.key = key;
  b.textContent = open ? '접기 ▲' : `더 보기 (${items.length - n}개) ▼`;
  b.onclick = () => { open ? moreOpen.delete(key) : moreOpen.add(key); moreify(box, sel, key, n); };
  items[items.length - 1].after(b);
}
function renderTodoChips(d) {
  const box = $('todoChips'); if (!box) return;
  const items = (d.todos && d.todos.items) || [];
  const subs = [...new Set([...subjList(d), ...items.map(x => x.subject || '기타')])];
  if (todoSubj && !subs.includes(todoSubj)) todoSubj = '';
  box.innerHTML = `<button data-s="" class="${todoSubj ? '' : 'on'}">전체</button>` + subs.map(k => {
    const n = items.filter(x => (x.subject || '기타') === k && !isDoneTodo(x)).length;
    return `<button data-s="${esc(k)}" class="${todoSubj === k ? 'on' : ''}"><i class="dot" style="background:${subjectColor(k)}"></i>${esc(k)}${n ? ` <span style="color:var(--mute);font-size:11px">미완 ${n}</span>` : ''}</button>`;
  }).join('');
  box.querySelectorAll('button').forEach(b => b.onclick = () => {
    todoSubj = b.dataset.s; localStorage.setItem('yp-todo-subj', todoSubj);
    renderTodoChips(d); renderPlan(d); if (lastTodos) renderTodos(d, lastTodos);
  });
}
const isDoneTodo = x => /^(done|completed|complete)$/i.test(x.status || '');
function myPlan() { return JSON.parse(localStorage.getItem('yp-plan') || '{}'); }
function savePlan(p) { localStorage.setItem('yp-plan', JSON.stringify(p)); }

// 과목별 하루 시간 배분: 하루 목표를 최근 비율대로 나누되 적게 한 과목은 최소 1시간 (과목별 주간 목표가 있으면 우선)
// 슬럼프 때 '가벼운 계획'을 고른 날은 그날 목표를 낮춰서 씀
// 쉬는 날(설정): 그날 목표는 0, 나머지 날 목표는 하루 목표 × 7 ÷ (공부하는 날 수)
const isRest = day => (SET.restDays || []).includes(wdOf(day));
function dayGoal(d, day) {
  if (SET.lightDay && SET.lightDay === day && SET.lightGoal) return SET.lightGoal;
  if (isRest(day)) return 0;
  if (SET.weekFollow && d && d.week && typeof weekPerDay === 'function') { const v = weekPerDay(d, day); if (v != null) return v; }   // 주간 계획판: 남은 양에 맞춤
  const wg = (SET.dayGoals || {})[wdOf(day)]; if (wg != null) return wg;   // 요일별 하루 목표
  const n = (SET.restDays || []).length, g = goals().daily;
  return n && n < 7 ? Math.round(g * 7 / (7 - n) / 10) * 10 : g;
}
function allocFor(d, daily) {
  const g = Object.assign({}, goals(), { daily: daily || goals().daily }), sg = subjGoals(), subs = subjList(d);
  const recent = {}; d.period.daily.slice(-7).forEach(x => Object.entries(x.bySubject || {}).forEach(([k, v]) => recent[k] = (recent[k] || 0) + v));
  if (!Object.keys(recent).length && d.habits) Object.assign(recent, d.habits.subjTotal);
  const totalRecent = Object.values(recent).reduce((a, b) => a + b, 0) || 1;
  const alloc = {};
  subs.forEach(k => {
    if (sg[k]) { const left = Math.max(0, sg[k] - (d.week.subjects[k] || 0)); alloc[k] = Math.max(30, Math.round(left / Math.max(1, 7 - d.week.days + 1) / 10) * 10); }
    else alloc[k] = Math.round((recent[k] || 0) / totalRecent * g.daily / 10) * 10;
  });
  const avgShare = totalRecent / Math.max(1, subs.length);
  const weak = subs.filter(k => (recent[k] || 0) < avgShare * 0.5);
  weak.forEach(k => alloc[k] = Math.max(alloc[k] || 0, 60));
  let sum = Object.values(alloc).reduce((a, b) => a + b, 0);
  const keys = Object.keys(alloc).sort((a, b) => alloc[b] - alloc[a]);
  for (let i = 0; sum > g.daily && i < 300; i++) { const k = keys[i % keys.length]; if (alloc[k] > 60 && !sg[k]) { alloc[k] -= 10; sum -= 10; } }
  return { alloc, weak };
}

// 할 일 제목에서 과목별 핵심 단어 뽑기 (예: 문법 → 부정사, 주격대명사)
const STOP = new Set(['복습', '전체', '현재책', '예전책', '모르는', '강의보면서', '해석하기', 'test', 'day', '보면서', '하기', '공부', '정리']);
function keywords(items, sub) {
  const f = {};
  items.filter(x => (x.subject || '기타') === sub).forEach(x => String(x.title || '').replace(/[0-9~\-·.,()\[\]]/g, ' ').split(/\s+|및/).forEach(w => {
    w = w.trim(); if (w.length < 2 || w === sub || STOP.has(w.toLowerCase()) || /[월화수목금토일]$/.test(w) && w.length <= 2 || /정리$|개냠/.test(w)) return;
    f[w] = (f[w] || 0) + 1;
  }));
  return Object.entries(f).sort((a, b) => b[1] - a[1]).map(x => x[0]).slice(0, 3);
}
const TEMPLATES = {
  '단어': ['Day {n} 새 단어 외우기', 'Day {a}~{b} 누적 테스트', '틀린 단어만 모아 다시 외우기'],
  '문법': ['{kw} 개념 다시 정리', '{kw} 문제 20개 풀기', '문법 오답 노트 만들기'],
  '독해': ['지문 3개 시간 재고 풀기', '{kw} 구문 분석 5문장', '지문 속 모르는 단어 정리'],
  '수학': ['{kw} 개념 요약하기', '{kw} 유형 문제 10개', '수학 오답 다시 풀기'],
};

// 내 기록(완료·미완 할 일, 공부한 과목과 시간)을 바탕으로 새 이름의 할 일을 만듦. 열품타 할 일 이름을 그대로 가져오지 않음.
function buildSuggestions(d) {
  const items = (d.todos && d.todos.items) || [];
  const today = d.period.end, days = [...Array(8)].map((_, i) => addDays(today, i));   // [0] = 오늘
  const out = {}; days.forEach(x => out[x] = []);
  const push = (day, title, subject, why, kind, pri) => { if (!out[day].some(s => s.title === title)) out[day].push({ title, subject, why, kind, pri }); };
  const { alloc, weak } = allocFor(d);
  const lightR = dayGoal(d, d.period.end) / Math.max(1, goals().daily);   // 오늘 가벼운 계획이면 오늘 제안량도 줄임
  const undone = items.filter(x => !isDoneTodo(x)), done = items.filter(isDoneTodo);

  // 번호가 이어지는 할 일(단어 14, 15, 16 …)이 있으면 다음 번호를 기준으로
  const series = {};
  const bySub = {};
  items.forEach(x => { const m = String(x.title || '').match(/(\d+)\s*[월화수목금토일]?\s*$/); if (m) (bySub[x.subject || '기타'] = bySub[x.subject || '기타'] || []).push(+m[1]); });
  Object.entries(bySub).forEach(([sub, arr]) => {
    const nums = [...new Set(arr)].sort((a, b) => a - b);
    let run = 1, best = { len: 1, end: nums[0] };
    for (let i = 1; i < nums.length; i++) { run = nums[i] === nums[i - 1] + 1 ? run + 1 : 1; if (run >= best.len) best = { len: run, end: nums[i] }; }
    if (best.len >= 3) series[sub] = best.end + 1;
  });
  // 교재 진도표가 있는 과목은 진도표가 번호를 이어 가므로 겹치는 'Day N' 제안은 빼기
  if (typeof books === 'function') books().filter(b => b.done < b.total).forEach(b => delete series[b.sub]);

  // 미완이 남은 과목: 과목별로 묶어 "밀린 것 마무리" 하나로 (원래 이름은 쓰지 않음)
  const undoneBySub = {};
  undone.forEach(x => { const k = x.subject || '기타'; undoneBySub[k] = (undoneBySub[k] || 0) + 1; });

  const subs = Object.keys(alloc).filter(k => alloc[k] > 0).sort((a, b) => alloc[b] - alloc[a]);
  const tm = {}; (d.today.subjects || []).forEach(x => tm[x.subject] = x.minutes);
  // 어제 배분보다 적게 한 과목은 오늘 제안에 '보충'으로 (최대 1시간)
  const yb = (d.habits && d.habits.byDay[addDays(today, -1)]) || null;
  if (yb) subs.forEach(sub => {
    const def = Math.min(60, Math.round((alloc[sub] - (yb[sub] || 0)) / 10) * 10);
    if (def >= 20 && (tm[sub] || 0) < alloc[sub] + def) push(days[0], `${sub} · 어제 못 한 ${hm(def)} 보충`, sub, '어제 부족', 'carry', 3);
  });
  if (typeof extraSuggest === 'function') try { extraSuggest(d, days, push); } catch (e) { console.warn(e); }
  days.forEach((day, di) => {
    const dr = dayGoal(d, day) / Math.max(1, goals().daily);   // 쉬는 날 0, 쉬는 날이 있으면 다른 날은 조금 많게
    if (!dr) { out[day] = out[day].filter(x => x.kind === 'rep'); return; }   // 쉬는 날엔 복습 알림만
    subs.forEach((sub, si) => {
      // 오늘은 이미 공부한 만큼 빼고 남은 시간만 제안
      const mins = di === 0 ? Math.round(Math.max(0, alloc[sub] * lightR - (tm[sub] || 0)) / 10) * 10 : Math.round(alloc[sub] * dr / 10) * 10;
      if (mins < 20) return;
      const kws = keywords(items, sub), kw = kws[(di + si) % Math.max(1, kws.length)] || sub;
      const tpl = TEMPLATES[sub] || ['{sub} 개념 정리', '{sub} 문제 풀이', '{sub} 오답 정리'];
      let t = tpl[di % tpl.length];
      const n = series[sub] != null ? series[sub] + di : null;
      if (/\{n\}|\{a\}/.test(t) && n == null) t = tpl[(di + 2) % tpl.length].includes('{n}') ? '{sub} 핵심 내용 다시 보기' : tpl[(di + 2) % tpl.length];
      t = t.replace('{n}', n).replace('{a}', Math.max(1, (n || 1) - 5)).replace('{b}', (n || 1) - 1).replace('{kw}', kw).replace('{sub}', sub);
      const title = `${sub} · ${t} (${hm(mins)})`;
      const why = weak.includes(sub) ? '적게 한 과목' : series[sub] != null && /Day/.test(t) ? '이어서' : kws.length && t.includes(kw) ? `최근 한 ${kw}` : '시간 배분';
      // 중요도: 적게 한 과목·주간 목표에 뒤처진 과목 = 높음, 이어서 하는 것·시간 배분이 큰 과목 = 보통, 나머지 = 낮음
      const sgk = subjGoals()[sub], behind = sgk && (d.week.subjects[sub] || 0) < sgk * d.week.days / 7;
      const share = alloc[sub] / Math.max(1, Object.values(alloc).reduce((a, b) => a + b, 0));
      const pri = weak.includes(sub) || behind ? 3 : (series[sub] != null && /Day/.test(t)) || share >= 0.3 ? 2 : 1;
      push(day, title, sub, behind && !weak.includes(sub) ? '주간 목표보다 늦음' : why, weak.includes(sub) ? 'bal' : series[sub] != null ? 'next' : 'rep', pri);
    });
    // 밀린 것 마무리: 앞쪽 날짜에 하루 한 과목씩
    const lag = Object.entries(undoneBySub).sort((a, b) => b[1] - a[1])[di];
    if (lag && di < 4) push(day, `${lag[0]} 밀린 할 일 ${lag[1]}개 중 2개 끝내기`, lag[0], '미완 정리', 'carry', di <= 1 ? 3 : 2);
    out[day].sort((a, b) => b.pri - a.pri);
  });
  return { days, out, alloc, weak, counts: { done: done.length, undone: undone.length, series: Object.keys(series).length } };
}

// 할 일 카드 탭: 0 = 오늘(오늘 할 일 목록), 1·2·7 = 앞으로 제안
function planTLDR(d) {
  if (!planRange) return;   // 오늘 탭은 renderTodayList가 씀
  try { const S = buildSuggestions(d), day = planRange === 7 ? null : S.days[planRange]; if (day) { const L = S.out[day].filter(x => !todoSubj || x.subject === todoSubj); setTLDR('planBody', L.length ? `${['오늘', '내일', '모레'][planRange]} 제안 ${L.length}개 중 중요도 높음 ${L.filter(x => x.pri === 3).length}개예요.` : ''); } else setTLDR('planBody', '일주일 제안을 날짜별로 모았어요.'); } catch {}
}
function renderPlan(d) {
  const S = buildSuggestions(d), plan = myPlan();
  document.querySelectorAll('#planSeg button').forEach(b => b.classList.toggle('on', +b.dataset.p === planRange));
  if ($('tdNow')) { $('tdNow').hidden = planRange !== 0; $('tdFuture').hidden = planRange === 0; }
  if (typeof renderQuickAdd === 'function') renderQuickAdd(d);
  const showDays = planRange === 7 ? S.days.slice(1) : [S.days[planRange]];
  const md = x => `${+x.slice(5, 7)}/${+x.slice(8)} (${wdOf(x)})`;
  const allocTxt = Object.entries(S.alloc).filter(([k, v]) => v > 0 && (!todoSubj || k === todoSubj)).sort((a, b) => b[1] - a[1])
    .map(([k, v]) => `<span><i class="dot" style="background:${subjectColor(k)}"></i> ${esc(k)} ${hm(v)}</span>`).join(' · ');
  let html = `<div class="gb-text" style="margin-bottom:8px"><span>최근 30일 할 일: 완료 ${S.counts.done}개 · 미완 ${S.counts.undone}개</span></div>
    <div class="gb-text" style="margin:-4px 0 8px;font-size:11px"><span>중요도 <span class="pri p3">높음</span> 적게 했거나 밀린 과목 · <span class="pri p2">보통</span> 이어서 할 것 · <span class="pri p1">낮음</span> 여유 있을 때</span></div>`;
  html += showDays.map(day => {
    const list = S.out[day].filter(x => !todoSubj || x.subject === todoSubj).slice(0, planRange === 7 ? 6 : 12);
    return `<div class="plan-day"><div class="pd-head">${md(day)} <span>${list.length}개 제안</span></div>
      ${allocTxt ? `<div class="alloc">시간 배분 제안: ${allocTxt}</div>` : ''}
      ${list.map(sg => {
        const added = (plan[day] || []).some(p => p.title === sg.title);
        return `<div class="sug"><span class="pri p${sg.pri}">${PRI[sg.pri]}</span><span><i class="dot" style="background:${subjectColor(sg.subject || '기타')};margin-right:5px"></i>${esc(sg.title)}</span>
          <span class="why ${sg.kind}">${esc(sg.why)}</span>
          <button data-day="${day}" data-t="${esc(sg.title)}" data-s="${esc(sg.subject || '')}" class="${added ? 'added' : ''}" aria-label="내 계획에 담기">${added ? '✓' : '＋'}</button></div>`;
      }).join('') || `<div class="empty">${isRest(day) ? '🌿 쉬는 날이라 할 일을 넣지 않았어요.' : '제안할 할 일이 없어요.'}</div>`}</div>`;
  }).join('');
  $('planBody').innerHTML = html;
  $('planBody').querySelectorAll('.plan-day').forEach((pd, i) => moreify(pd, '.sug', 'plan' + planRange + '-' + i));
  $('planBody').querySelectorAll('button[data-day]').forEach(b => b.onclick = () => {
    const p = myPlan(), day = b.dataset.day, t = b.dataset.t;
    p[day] = p[day] || [];
    const i = p[day].findIndex(x => x.title === t);
    if (i >= 0) p[day].splice(i, 1); else p[day].push({ title: t, subject: b.dataset.s, done: false });
    if (!p[day].length) delete p[day];
    savePlan(p); renderPlan(d);
  });
  // 내 계획 (오늘 이후만)
  const days = Object.keys(plan).filter(x => x > d.period.end).sort();   // 오늘 것은 맨 위 '오늘 할 일'에
  Object.keys(plan).filter(x => x <= addDays(d.period.end, -7)).forEach(x => delete plan[x]); savePlan(plan);
  $('myPlan').innerHTML = days.length ? days.map(day => `<div class="mp-date">${md(day)}</div>` + plan[day].map((x, i) => todoSubj && x.subject !== todoSubj ? '' :
    `<div class="mp${x.done ? ' done' : ''}"><input type="checkbox" data-day="${day}" data-i="${i}" ${x.done ? 'checked' : ''}><span class="tt">${esc(x.title)}</span><button data-del="${day}" data-i="${i}" aria-label="빼기">✕</button></div>`).join('')).join('')
    : '<div class="empty">아직 담은 계획이 없어요.</div>';
  moreify($('myPlan'), '.mp', 'myplan');
  $('myPlan').querySelectorAll('input').forEach(c => c.onchange = () => { const p = myPlan(); p[c.dataset.day][+c.dataset.i].done = c.checked; savePlan(p); renderPlan(d); });
  $('myPlan').querySelectorAll('button[data-del]').forEach(b => b.onclick = () => { const p = myPlan(); p[b.dataset.del].splice(+b.dataset.i, 1); if (!p[b.dataset.del].length) delete p[b.dataset.del]; savePlan(p); renderPlan(d); });
}
document.querySelectorAll('#planSeg button').forEach(b => b.onclick = () => { planRange = +b.dataset.p; if (!data) return; renderPlan(data); if (planRange) planTLDR(data); else renderTodayList(data); });
$('planCopy').onclick = async () => {
  const p = myPlan(), days = Object.keys(p).filter(x => !data || x >= data.period.end).sort();
  const text = days.map(day => `[${+day.slice(5, 7)}/${+day.slice(8)} ${wdOf(day)}]\n` + p[day].map(x => `- ${x.title}`).join('\n')).join('\n\n');
  if (!text) return;
  try { await navigator.clipboard.writeText(text); $('planCopy').textContent = '복사됨 ✓'; }
  catch { prompt('아래 내용을 복사하세요', text); }
  setTimeout(() => $('planCopy').textContent = '복사', 1500);
};


// ---- 응원: 편입 공부 응원 문구(직접 쓴 글) + 내 기록으로 만든 응원
let cheerShift = 0;
function cheerFacts(d) {
  const w = d.wide || {}, H = d.habits, out = [];
  const total = Object.values(w).reduce((a, b) => a + b, 0), days = Object.values(w).filter(v => v > 0).length;
  const since = Object.keys(w).sort()[0];
  if (total) out.push(`책상 앞에 앉은 하루하루가 위 숫자로 남았어요. 이 시간은 누구도 가져갈 수 없어요.`);
  const r = d.ranking && d.ranking.category; if (r && r.total) { const top = Math.max(1, Math.round(r.rank / r.total * 100)); out.push(`${esc(d.ranking.category_name || '편입')} 공부하는 ${r.total.toLocaleString()}명 중 <b>${r.rank.toLocaleString()}위</b>(상위 ${top}%)예요. 매일 조금씩 앞으로 가고 있어요.`); }
  const dd = (d.ddays || [])[0]; if (dd && dd.left > 0) out.push(`${esc(dd.title || '시험')}까지 <b>D-${dd.left}</b>. 하루 ${hm(d.week.recent14)}씩이면 약 <b>${Math.round(d.week.recent14 * dd.left / 60).toLocaleString()}시간</b>을 더 쌓을 수 있어요.`);
  if (H && H.focusLen) out.push(`한 번 앉으면 보통 <b>${hm(H.med)}</b> 집중해요. 그 집중력이 시험 시간 내내 버티는 힘이 돼요.`);
  return out;
}
function renderCheer(d) {
  if (!$('cheerMain')) return;
  const C = cheerPick(d, cheerShift);
  $('cheerMain').textContent = C.text;
  $('cheerDate').textContent = cheerShift ? `다른 응원 · ${C.label}` : `${+d.period.end.slice(5, 7)}/${+d.period.end.slice(8)} 오늘의 응원 · ${C.label}`;
  $('cheerNext').onclick = () => { cheerShift++; renderCheer(d); };
  renderGrowth(d);
  const F = cheerFacts(d);
  $('cheerMine').innerHTML = F.length ? F.map(x => `<p class="cheer-fact">${x}</p>`).join('') : '<div class="empty">기록이 쌓이면 여기에 보여 드릴게요.</div>';
}

// ---- 오늘 판단: 항목별로 잘했는지·부족했는지 (평소·배분·목표와 비교)
function dailyReview(d) {
  const t = d.today, end = d.period.end, w = d.wide || {}, H = d.habits, good = [], bad = [];
  const goal = dayGoal(d, end);
  const prev = [...Array(14)].map((_, i) => w[addDays(end, -1 - i)] || 0), usual = Math.round(prev.reduce((a, b) => a + b, 0) / 14);
  // 1) 공부량
  if (t.usual_by_now != null) { const df = t.minutes - t.usual_by_now; if (df >= 10) good.push(`<b>공부량</b>: 평소 이 시간보다 ${hm(df)} 더 했어요.`); else if (df <= -20) bad.push(`<b>공부량</b>: 평소 이 시간보다 ${hm(-df)} 적어요.`); }
  else if (usual) (t.minutes >= usual ? good : bad).push(`<b>공부량</b>: 최근 2주 하루 평균(${hm(usual)})${t.minutes >= usual ? '을 넘었어요' : `까지 ${hm(usual - t.minutes)} 남았어요`}.`);
  if (goal) { if (t.minutes >= goal) good.push(`<b>하루 목표</b> ${hm(goal)}을 달성했어요.`); }
  // 2) 과목 배분
  const { alloc } = allocFor(d, goal), tm = {}; (t.subjects || []).forEach(x => tm[x.subject] = x.minutes);
  const okS = [], lowS = [];
  Object.entries(alloc).filter(([, v]) => v >= 20).forEach(([k, v]) => { const m = tm[k] || 0; if (m >= v) okS.push(`${esc(k)}(${hm(m)})`); else if (m < v * 0.5) lowS.push(`${esc(k)} ${hm(m)}/${hm(v)}`); });
  if (okS.length) good.push(`<b>과목</b>: ${okS.join(', ')}은 오늘 배분을 채웠어요.`);
  if (lowS.length) bad.push(`<b>과목</b>: ${lowS.join(', ')}으로 배분의 절반도 못 했어요.`);
  // 3) 집중
  const blocks = (H && H.focusByDay[end]) || [], L = H ? H.focusLen : 50;
  const n = blocks.filter(b => b.e - b.s >= L).length;
  if (H) { if (n >= SET.focusCount) good.push(`<b>집중</b>: ${hm(L)} 이상 집중을 ${n}번 해서 목표(${SET.focusCount}번)를 채웠어요.`); else if (blocks.length) bad.push(`<b>집중</b>: ${hm(L)} 이상 집중이 ${n}번이에요. 목표까지 ${SET.focusCount - n}번 남았어요.`); }
  if (t.longest_focus && H && t.longest_focus >= L * 1.5) good.push(`<b>최장 집중</b> ${hm(t.longest_focus)}, 평소 집중 길이를 훌쩍 넘었어요.`);
  // 4) 시작 시각
  const day = d.period.daily.find(x => x.date === end) || {};
  if (H && day.first != null && H.startMed != null) { const df = day.first - H.startMed; if (df <= -30) good.push(`<b>시작</b>: 평소보다 ${hm(-df)} 일찍 시작했어요 (${tclock(day.first)}).`); else if (df >= 60) bad.push(`<b>시작</b>: 평소보다 ${hm(df)} 늦게 시작했어요 (${tclock(day.first)}).`); }
  // 5) 쉬는 시간
  if (blocks.length >= 2) { const span = Math.max(...blocks.map(b => b.e)) - Math.min(...blocks.map(b => b.s)), sl = blocks.slice().sort((a, b) => a.s - b.s).reduce((a, b, i, B) => i && b.s - B[i - 1].e >= SLEEP_GAP ? a + b.s - B[i - 1].e : a, 0), idle = span - blocks.reduce((a, b) => a + b.e - b.s, 0) - sl; if (span - sl > 120 && idle / (span - sl) > 0.5) bad.push(`<b>쉬는 시간</b>: 첫 공부부터 마지막까지 중 ${hm(idle)}이 비었어요.`); else if (span - sl > 120 && idle / (span - sl) < 0.25) good.push(`<b>쉬는 시간</b>: 빈 시간이 ${hm(idle)}으로 짧게 잘 이어 갔어요.`); }
  // 6) 내 시간표
  const ex = execFor(d, end); if (ex) (ex.rate >= 0.8 ? good : ex.rate < 0.5 ? bad : good).push(`<b>내 시간표</b>: ${Math.round(ex.rate * 100)}% 해냈어요 (${hm(ex.done)}/${hm(ex.total)}).`);
  const first = bad[0] || '';
  const next = /과목/.test(first) && lowS[0] ? `남은 시간엔 <b>${lowS[0].split(' ')[0]}</b>부터 해 봐요.` : /집중/.test(first) ? `다음 공부는 타이머를 ${hm(L)}으로 맞추고 끝까지 이어 가 봐요.` : /쉬는/.test(first) ? '쉬는 시간은 15~30분 안에서 끊어 봐요.' : /시작/.test(first) ? '내일은 30분만 일찍 시작해 봐요.' : bad.length ? '부족한 한 가지만 골라 채워 봐요.' : '오늘 흐름 그대로 마무리해요.';
  if (!good.length && !bad.length) bad.push('아직 판단할 기록이 적어요.');
  const lowSubs = Object.entries(alloc).filter(([k, v]) => v >= 20 && (tm[k] || 0) < v * 0.5).map(([k, v]) => ({ sub: k, have: tm[k] || 0, need: v })).sort((a, b) => (b.need - b.have) - (a.need - a.have));
  return { good, bad, next, lowSubs };
}
