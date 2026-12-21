// 11차 통계: 과목별 할 일 완료율 · 이번 달 결산 · 시간표보다 늦게 시작 · 교재 단원당 걸린 시간 · 1년 공부 잔디
const pct = (k, n) => n ? Math.round(k / n * 100) : null;
const arrow = (now, was, lowGood) => { if (now == null || was == null || now === was) return ''; const up = now > was, good = lowGood ? !up : up; return `<em class="${good ? 'up' : 'down'}">${up ? '▲' : '▼'}</em>`; };

// ---- 1) 과목별 할 일 완료율 (최근 4주): 주간 결산 안에 과목 줄
function subjDoneRows(d) {
  const end = d.period.end, from = addDays(end, -27), S = {}, MV = moveMap();
  for (let x = from; x <= end; x = addDays(x, 1)) planList(d, x).forEach(it => { const o = S[it.sub] = S[it.sub] || { sub: it.sub, n: 0, k: 0, mv: 0 }; o.n++; if (it.done) o.k++; });
  Object.entries(MV).forEach(([day, o]) => { if (day >= from && day <= end) Object.entries(o).forEach(([s, v]) => { (S[s] = S[s] || { sub: s, n: 0, k: 0, mv: 0 }).mv += v; }); });
  return Object.values(S).filter(x => x.n >= 2 || x.mv).map(x => Object.assign(x, { p: pct(x.k, x.n) || 0 })).sort((a, b) => b.p - a.p || b.n - a.n);
}
function subjDoneHtml(d) {
  const R = subjDoneRows(d); if (R.length < 1) return '';
  const lo = R.filter(x => x.n >= 4).slice(-1)[0], hi = R.filter(x => x.n >= 4)[0];
  const msg = hi && lo && hi !== lo && hi.p - lo.p >= 20
    ? `<b>${esc(hi.sub)}</b> 할 일은 잘 끝내는데, <b>${esc(lo.sub)}</b>${jo(lo.sub, '은/는')} ${100 - lo.p}%가 남아요. ${esc(lo.sub)} 할 일은 하루에 하나씩 작게 담아 보세요.`
    : '과목마다 끝내는 비율이 비슷해요.';
  return `<div class="sd"><div class="subhead" style="margin:12px 0 4px">과목별 완료율 <small>최근 4주</small></div>
    ${R.map(x => `<div class="sd-row"><span class="sd-k"><i class="dot" style="background:${subjectColor(x.sub)}"></i>${esc(x.sub)}</span>
      <div class="sd-bar"><i style="width:${x.p}%;background:${subjectColor(x.sub)}"></i></div>
      <span class="sd-v"><b>${x.p}%</b> <small>${x.k}/${x.n}${x.mv ? ` · ⏭${x.mv}` : ''}</small></span></div>`).join('')}
    <p class="insight" style="margin:6px 0 0">${msg}</p></div>`;
}
const _weekTodoHtml = weekTodoHtml;
weekTodoHtml = function (d) {
  const h = _weekTodoHtml(d); if (!h || d.period.days === 1) return h;
  const sd = subjDoneHtml(d); return sd ? h.replace(/<\/div>\s*$/, sd + '</div>') : h;
};

// ---- 2) 이번 달 결산 카드: 이번 달 vs 지난달 같은 날까지 (지난달 탭은 지난달 전체 vs 그 전 달)
let monMode = 'cur';
function monthStats(d, ms, n) {
  const w = Object.assign({}, d.wide || {}, monthCache[ms.slice(0, 7)] || {}), DM = doneMap(d), MV = moveMap(), end = d.period.end;
  const days = [...Array(n)].map((_, i) => addDays(ms, i)).filter(x => x <= end);
  let total = 0, studied = 0, hit = 0, gd = 0, pn = 0, pk = 0, best = null;
  days.forEach(x => {
    const m = x === end ? actOf(d, x) : (w[x] || 0), g = dayGoal(d, x);
    total += m; if (m) studied++; if (g) { gd++; if (m >= g) hit++; }
    const c = planCount(d, x, DM); pn += c.n; pk += c.k;
    if (!best || m > best.m) best = { day: x, m };
  });
  const mv = mvSum(MV, ms, days[days.length - 1] || ms).n;
  return { days: days.length, total, avg: days.length ? Math.round(total / days.length) : 0, studied, hit, gd, rate: pct(pk, pn), pn, pk, mv, best };
}
function renderMonthCard(d) {
  const box = $('monBody'); if (!box) return;
  const end = d.period.end, cms = end.slice(0, 8) + '01', pms = addDays(cms, -1).slice(0, 8) + '01', ppms = addDays(pms, -1).slice(0, 8) + '01';
  const dim = ms => +addDays(addDays(ms, 32).slice(0, 8) + '01', -1).slice(8);
  let A, B, la, lb;
  if (monMode === 'cur') { const n = +end.slice(8); A = monthStats(d, cms, n); B = monthStats(d, pms, Math.min(n, dim(pms))); la = `${+cms.slice(5, 7)}월`; lb = `${+pms.slice(5, 7)}월 같은 날까지`; }
  else { A = monthStats(d, pms, dim(pms)); B = monthStats(d, ppms, dim(ppms)); la = `${+pms.slice(5, 7)}월 전체`; lb = `${+ppms.slice(5, 7)}월 전체`; }
  const noB = !B.total && !B.pn;
  const row = (k, a, b, av, bv, lowGood) => `<tr><th>${k}</th><td><b>${a}</b> ${noB ? '' : arrow(av, bv, lowGood)}</td><td>${noB ? '-' : b}</td></tr>`;
  const md = x => x ? `${+x.day.slice(5, 7)}/${+x.day.slice(8)} ${hm(x.m)}` : '-';
  const diff = A.total - B.total;
  const head = noB ? `${la} <b>${hm(A.total)}</b> 공부했어요.` : `${lb}보다 <b class="${diff >= 0 ? 'up' : 'down'}">${hm(Math.abs(diff))} ${diff >= 0 ? '더' : '덜'}</b> 했어요.`;
  let tip = '';
  if (!noB && A.rate != null && B.rate != null && A.rate < B.rate - 10) tip = '공부 시간에 비해 할 일 완료율이 떨어졌어요. 하루에 담는 할 일 수를 줄여 보세요.';
  else if (!noB && A.studied < B.studied) tip = `공부한 날이 ${B.studied - A.studied}일 줄었어요. 짧게라도 매일 앉는 게 먼저예요.`;
  else if (!noB && diff > 0) tip = '지난달보다 잘하고 있어요. 이 흐름을 이어 가요 👍';
  box.innerHTML = `<div class="seg small" id="monSeg"><button data-m="cur" class="${monMode === 'cur' ? 'on' : ''}">이번 달</button><button data-m="prev" class="${monMode === 'prev' ? 'on' : ''}">지난달</button></div>
    <p class="mon-head">${head}</p>
    <table class="mon-t"><thead><tr><th></th><th>${la}</th><th>${lb}</th></tr></thead><tbody>
    ${row('공부시간', hm(A.total), hm(B.total), A.total, B.total)}
    ${row('하루 평균', hm(A.avg), hm(B.avg), A.avg, B.avg)}
    ${row('공부한 날', `${A.studied}/${A.days}일`, `${B.studied}/${B.days}일`, A.studied, B.studied)}
    ${row('목표 달성', `${A.hit}일`, `${B.hit}일`, A.hit, B.hit)}
    ${row('할 일 완료율', A.rate == null ? '-' : A.rate + '%', B.rate == null ? '-' : B.rate + '%', A.rate, B.rate)}
    ${row('내일로 미룸', `${A.mv}번`, `${B.mv}번`, A.mv, B.mv, true)}
    ${row('가장 많이 한 날', md(A.best), md(B.best))}
    </tbody></table>${tip ? `<p class="insight">${tip}</p>` : ''}`;
  box.querySelectorAll('#monSeg button').forEach(b => b.onclick = () => { monMode = b.dataset.m; renderMonthCard(d); });
  setTLDR('monBody', noB ? `${la} ${hm(A.total)}` : `${la} ${hm(A.total)} · ${lb} 대비 ${diff >= 0 ? '+' : '-'}${hm(Math.abs(diff))}`);
}

// ---- 3) 시간표보다 늦게 시작한 기록: 칸마다 같은 과목을 실제로 시작한 시각 - 계획 시각 (최근 30일)
function lateStats(d) {
  const H = d.habits, end = d.period.end, T = ttSaved(), now = nowMin5(); if (!H) return null;
  const L = [];
  Object.entries(T).forEach(([day, rows]) => {
    if (day > end || day < addDays(end, -30) || !rows || !rows.length) return;
    const B = (H.blocksByDay[day] || []).slice().sort((a, b) => a.s - b.s);
    if (!B.length) return;
    rows.forEach(r => {
      if (day === end && r.s > now) return;
      const b = B.find(x => x.subject === r.sub && x.e > r.s - 30 && x.s < r.e); if (!b) return;   // 그 칸 안에 같은 과목을 시작했을 때만
      L.push({ day, sub: r.sub, late: Math.max(0, b.s - r.s), early: b.s < r.s, first: r === rows[0] });
    });
  });
  if (L.length < 3) return { n: L.length };
  const avg = Math.round(L.reduce((a, x) => a + x.late, 0) / L.length), onTime = L.filter(x => x.late <= 10).length;
  const byWd = {}; L.forEach(x => { const w = wdOf(x.day); (byWd[w] = byWd[w] || []).push(x.late); });
  const W = [...WD].map(w => ({ w, n: (byWd[w] || []).length, v: byWd[w] ? Math.round(byWd[w].reduce((a, b) => a + b, 0) / byWd[w].length) : null }));
  const firsts = L.filter(x => x.first), fAvg = firsts.length ? Math.round(firsts.reduce((a, x) => a + x.late, 0) / firsts.length) : null;
  const rest = L.filter(x => !x.first), rAvg = rest.length ? Math.round(rest.reduce((a, x) => a + x.late, 0) / rest.length) : null;
  const bySub = {}; L.forEach(x => (bySub[x.sub] = bySub[x.sub] || []).push(x.late));
  const worstSub = Object.entries(bySub).filter(([, v]) => v.length >= 2).map(([k, v]) => [k, Math.round(v.reduce((a, b) => a + b, 0) / v.length)]).sort((a, b) => b[1] - a[1])[0];
  return { n: L.length, avg, onTime: Math.round(onTime / L.length * 100), W, fAvg, rAvg, worstSub, days: new Set(L.map(x => x.day)).size };
}
function lateHtml(d) {
  const S = lateStats(d); if (!S) return '';
  if (S.n < 3) return `<div class="late"><div class="subhead">⏰ 늦게 시작한 기록</div><p class="insight" style="margin:0">내 시간표를 넣고 3칸 넘게 공부하면, 계획보다 몇 분 늦게 앉는지 보여 줘요.</p></div>`;
  const mx = Math.max(10, ...S.W.map(x => x.v || 0)), worst = S.W.filter(x => x.v != null && x.n >= 2).sort((a, b) => b.v - a.v)[0];
  const tips = [];
  if (S.fAvg != null && S.rAvg != null && S.fAvg - S.rAvg >= 15) tips.push(`첫 칸이 평균 <b>${hm(S.fAvg)}</b> 늦어요. 다음 칸은 ${hm(S.rAvg)}라, 아침 시작이 가장 큰 문제예요. 첫 칸을 ${hm(Math.min(60, Math.round(S.fAvg / 10) * 10))} 늦게 잡거나 짧은 과목으로 시작해 보세요.`);
  if (worst && worst.v >= 20) tips.push(`<b>${worst.w}요일</b>에 가장 많이 늦어요 (평균 ${hm(worst.v)}).`);
  if (S.worstSub && S.worstSub[1] >= 20) tips.push(`<b>${esc(S.worstSub[0])}</b> 칸은 평균 ${hm(S.worstSub[1])} 늦게 시작해요.`);
  if (!tips.length) tips.push(S.avg <= 10 ? '계획한 시각에 거의 맞춰 앉고 있어요 👍' : '조금씩 늦는 편이에요. 시작 5분 전에 알림을 맞춰 보세요.');
  return `<div class="late"><div class="subhead">⏰ 늦게 시작한 기록 <small>최근 30일 · ${S.n}칸</small></div>
    <div class="gb-text"><span>평균 <b>${hm(S.avg)}</b> 늦게 시작</span><span>제시간(10분 안) <b>${S.onTime}%</b></span></div>
    <div class="late-w">${S.W.map(x => `<div><b class="trk"><i style="height:${x.v == null ? 0 : Math.max(4, x.v / mx * 100)}%" class="${x.v >= 30 ? 'bad' : x.v != null && x.v <= 10 ? 'good' : ''}"></i></b><span>${x.w}</span><small>${x.v == null ? '-' : hm(x.v)}</small></div>`).join('')}</div>
    <p class="insight" style="margin:6px 0 0">${tips.join(' ')}</p></div>`;
}
const _renderExec = renderExec;
renderExec = function (d) {
  _renderExec(d);
  try { const box = $('execBody'); if (box) box.insertAdjacentHTML('beforeend', lateHtml(d)); } catch (e) { console.error(e); }
};

// ---- 4) 교재 단원당 걸린 시간 추이 (주마다 중간값)
function unitTrend(d, b) {
  const H = d.habits, B = books(), per = {};
  (b.log || []).filter(l => l.n > 0).forEach(l => per[l.date] = 1);
  const W = {};
  Object.keys(per).sort().forEach(day => {
    const sub = ((H && H.byDay[day]) || {})[b.sub] || 0;
    const n = B.filter(x => x.sub === b.sub).reduce((a, x) => a + (x.log || []).filter(l => l.date === day).reduce((s, l) => s + l.n, 0), 0);
    if (!sub || !n) return;
    const def = UNIT_MIN[b.unit] || 30;
    const wk = addDays(day, -WD.indexOf(wdOf(day))); (W[wk] = W[wk] || []).push(Math.min(def * 2, Math.max(def / 3, sub / n)));   // 과목 시간엔 다른 공부도 섞여서 기본값의 1/3~2배 안으로
  });
  const pts = Object.keys(W).sort().map(wk => ({ wk, v: Math.round(median(W[wk])) }));
  return pts;
}
function unitTrendHtml(d) {
  const R = books().map(b => ({ b, P: unitTrend(d, b) })).filter(x => x.P.length);
  if (!R.length) return '';
  const U = b => b.unit === 'Day' || b.unit === 'Unit' ? b.unit : (UNITS[b.unit] || ['', b.unit])[1] || b.unit;
  return `<div class="ut"><div class="subhead">⏱ 단원당 걸린 시간 <small>주마다 · 그날 과목 시간 ÷ 한 단원 수</small></div>
    ${R.map(({ b, P }) => {
      if (P.length < 2) return `<div class="ut-row"><div class="ut-h"><span><i class="dot" style="background:${subjectColor(b.sub)}"></i> ${esc(b.name)}</span><span>1${U(b)} 약 <b>${hm(P[0].v)}</b></span></div><div class="ut-note">2주 넘게 쌓이면 줄어드는지 보여 줘요</div></div>`;
      const a = P[0].v, z = P[P.length - 1].v, ch = a ? Math.round((z - a) / a * 100) : 0;
      return `<div class="ut-row"><div class="ut-h"><span><i class="dot" style="background:${subjectColor(b.sub)}"></i> ${esc(b.name)}</span><span>${hm(a)} → <b>${hm(z)}</b> ${ch ? `<em class="${ch < 0 ? 'up' : 'down'}">${ch < 0 ? '▼' : '▲'}${Math.abs(ch)}%</em>` : ''}</span></div>
        ${spark(P.map(x => x.v), { label: `${b.name} 단원당 시간` })}
        <div class="ut-note">${ch <= -15 ? '익숙해져서 빨라지고 있어요 👍' : ch >= 15 ? '뒤로 갈수록 어려워지거나 집중이 흩어졌을 수 있어요.' : '비슷한 속도를 지키고 있어요.'} (${P.length}주)</div></div>`;
    }).join('')}</div>`;
}
const _renderBooks = renderBooks;
renderBooks = function (d) {
  _renderBooks(d);
  try { const box = $('bookBody'); if (box) box.insertAdjacentHTML('beforeend', unitTrendHtml(d)); } catch (e) { console.error(e); }
};

// ---- 5) 1년 공부 잔디: 지난 달 기록은 바뀌지 않으니 폰에 모아 둠(ypx-year, 백업 안 함)
let yearBusy = false;
function yearMap(d) {
  const Y = xGet('ypx-year', {}), M = Object.assign({}, Y);
  Object.values(monthCache).forEach(m => Object.assign(M, m));
  Object.assign(M, d.wide || {}); M[d.period.end] = actOf(d, d.period.end);
  return M;
}
async function yearFill(d, from) {   // 받아 둔 기록 앞쪽 달을 하나씩 받아 옴
  if (yearBusy || DEMO) return; yearBusy = true;
  try {
    const have = d.wideStart || HISTORY_START, Y = xGet('ypx-year', {}), got = new Set(Object.keys(Y).map(k => k.slice(0, 7)));
    const months = []; for (let m = from.slice(0, 7); m + '-01' < have; m = addDays(m + '-01', 32).slice(0, 7)) if (!got.has(m)) months.push(m);
    for (const ym of months) {
      try { const m = await fetchMonth(ym); const Z = xGet('ypx-year', {}); Object.assign(Z, m); if (!Object.keys(m).length) Z[ym + '-01'] = Z[ym + '-01'] || 0; xSet('ypx-year', Z); } catch { break; }
      if (data) renderYear(data, true);
    }
  } finally { yearBusy = false; }
}
const yrOn = () => location.hash === '#calendar' || (typeof t5Here === 'function' && t5Here('stats', 'cal'));
function renderYear(d, noFetch) {
  const box = $('yearBody'); if (!box) return;
  // (12-21 속도) 같은 기록으로 이미 그렸으면 다시 안 그림: 탭을 바꿀 때 render가 여러 번 불려도 1년 칸 371개를 한 번만 만듦
  const sig = d.period.end + ':' + (d.wideStart || '') + ':' + (localStorage.getItem('ypx-year') || '').length;
  if (renderYear._d === d && box.dataset.sig === sig && box.firstChild) return;
  const end = d.period.end, M = yearMap(d);
  const start = addDays(end, -364), s0 = addDays(start, -WD.indexOf(wdOf(start)));
  const weeks = []; for (let w = s0; w <= end; w = addDays(w, 7)) weeks.push(w);
  const known = day => M[day] != null || day >= (d.wideStart || HISTORY_START);
  let total = 0, studied = 0, run = 0, best = { n: 0 }, runFrom = null;
  const MON = {};
  for (let x = start; x <= end; x = addDays(x, 1)) {
    const m = M[x] || 0; total += m; if (m) studied++;
    if (m) { if (!run) runFrom = x; run++; if (run > best.n) best = { n: run, a: runFrom, z: x }; } else run = 0;
    const ym = x.slice(0, 7); MON[ym] = (MON[ym] || 0) + m;
  }
  let cur = 0; for (let x = end; M[x] > 0 || (x === end && !(M[x] > 0) && M[addDays(x, -1)] > 0); x = addDays(x, -1)) { if (M[x] > 0) cur++; if (cur > 400) break; }
  const bm = Object.entries(MON).sort((a, b) => b[1] - a[1])[0];
  const mdy = x => `${+x.slice(5, 7)}/${+x.slice(8)}`;
  const cols = weeks.map(w => `<div class="yr-c">${[0, 1, 2, 3, 4, 5, 6].map(i => { const x = addDays(w, i); if (x > end || x < start) return '<i class="off"></i>'; const m = M[x] || 0, k = known(x);
    return `<i class="${k ? '' : 'unk'}${x === end ? ' now' : ''}" style="${k ? `background:var(--c${level(m)})` : ''}" title="${mdy(x)} ${k ? hm(m) : '기록 없음'}"></i>`; }).join('')}</div>`).join('');
  const mlab = weeks.map((w, i) => { const x = addDays(w, 6), prev = i ? addDays(weeks[i - 1], 6) : null; return `<span>${!prev || x.slice(5, 7) !== prev.slice(5, 7) ? `${+x.slice(5, 7)}월` : ''}</span>`; }).join('');
  const unkFrom = (() => { for (let x = start; x <= end; x = addDays(x, 1)) if (known(x)) return x; return end; })();
  box.innerHTML = `<div class="mini-tiles yr-tiles"><div><div class="k">1년 동안</div><div class="v">${Math.round(total / 60).toLocaleString()}시간</div></div><div><div class="k">공부한 날</div><div class="v">${studied}일</div></div><div><div class="k">지금 연속</div><div class="v">${cur}일</div></div><div><div class="k">가장 긴 연속</div><div class="v">${best.n}일</div>${best.n ? `<div class="s">${mdy(best.a)} ~ ${mdy(best.z)}</div>` : ''}</div></div>
    <div class="yr-wrap" id="yrWrap"><div class="yr-m">${mlab}</div><div class="yr-g">${cols}</div></div>
    <div class="cal-legend"><span>적음</span>${[0, 1, 2, 3, 4, 5].map(i => `<i style="background:var(--c${i})"></i>`).join('')}<span>많음</span>${unkFrom > start ? '<span style="margin-left:10px"><i class="unk-l"></i> 아직 안 받은 날</span>' : ''}</div>
    <p class="insight">${bm && bm[1] ? `가장 많이 한 달은 <b>${+bm[0].slice(5)}월 ${hm(bm[1])}</b>이에요. ` : ''}${best.n >= 7 ? `${mdy(best.a)}부터 <b>${best.n}일</b> 동안 하루도 안 쉬었어요.` : ''}${unkFrom > start ? (yearBusy ? ' 지난 기록을 받아 오는 중이에요…' : ` 빈 칸은 앱이 아직 못 받은 날이에요 (${mdy(unkFrom)}부터 있어요).`) : ''}</p>`;
  const wrap = $('yrWrap'); if (wrap) wrap.scrollLeft = wrap.scrollWidth;
  setTLDR('yearBody', `1년 ${Math.round(total / 60)}시간 · ${studied}일 · 최장 ${best.n}일 연속`);
  renderYear._d = d; box.dataset.sig = sig;
  if (!noFetch && unkFrom > start && yrOn()) yearFill(d, start);
}
window.addEventListener('hashchange', () => { if (yrOn() && data) renderYear(data); });

// (12-21 속도) 1년 그림은 기록 › 달력을 볼 때만 그림. 앱을 켤 때 홈에서 미리 그리지 않음(달력을 열면 hashchange·t5Apply가 그림)
function renderStats11(d) {
  [renderMonthCard, d2 => { if (yrOn()) renderYear(d2); }].forEach(f => { try { f(d); } catch (e) { console.error(e); } });
}
const _renderMore_s11 = renderMore;
renderMore = function (d) { _renderMore_s11(d); renderStats11(d); };
