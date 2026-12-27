// 습관 분석·추천 시간표·내 시간표
// ---- 공부 습관 분석 (최근 30일 기록 전체)
function median(a) { if (!a.length) return null; const b = a.slice().sort((x, y) => x - y), m = b.length >> 1; return b.length % 2 ? b[m] : Math.round((b[m - 1] + b[m]) / 2); }
function analyzeHabits(days, ypDays) {
  const subjHour = {}, subjTotal = {}, hourTotal = Array(24).fill(0), sessions = [], pairs = [], firsts = [], lasts = [], lunch = Array(24).fill(0);
  const byDay = {}, blocksByDay = {}, focusByDay = {}, longGaps = [], idles = [], perDay = [];
  days.forEach(day => {
    const bs = cleanBlocks(day.timeline).sort((a, b) => Date.parse(a.start) - Date.parse(b.start));
    if (!bs.length) return;
    const base = Date.parse(day.date + 'T05:00:00+09:00');
    const yp = ypDays[day.date];
    byDay[day.date] = {}; blocksByDay[day.date] = bs.map(b => ({ s: Math.round((Date.parse(b.start) - base) / 60e3), e: Math.round((Date.parse(b.end) - base) / 60e3), subject: b.subject, m: b.minutes }));
    byDay[day.date] = daySubj(day);
    focusByDay[day.date] = focusRuns(bs).map(r => { const s = Math.round((r.startMs - base) / 60e3); return { s, e: s + r.minutes }; });   // 1분 안에 이어진 기록은 한 번의 집중
    const bl = blocksByDay[day.date], span = Math.max(...bl.map(b => b.e)) - Math.min(...bl.map(b => b.s));
    const sleep = bs.reduce((a, b, i) => { if (!i) return a; const g = Math.round((Date.parse(b.start) - Date.parse(bs[i - 1].end)) / 60e3); return g >= SLEEP_GAP ? a + g : a; }, 0);   // 취침(5시간+)은 빈 시간에서 뺌
    idles.push(Math.max(0, span - bs.reduce((a, b) => a + b.minutes, 0) - sleep)); perDay.push(bs.filter(b => b.minutes >= 10).length);
    firsts.push(yp ? yp.first : Math.floor((Date.parse(bs[0].start) - base) / 60e3));
    lasts.push(yp ? yp.last : Math.floor((Math.max(...bs.map(b => Date.parse(b.end))) - base) / 60e3));
    bs.forEach((b, i) => {
      sessions.push(b.minutes);
      subjTotal[b.subject] = (subjTotal[b.subject] || 0) + b.minutes;
      let t = Date.parse(b.start), left = b.minutes;
      while (left > 0) { const take = Math.min(60 - new Date(t).getUTCMinutes(), left), h = kstHour(t); (subjHour[b.subject] = subjHour[b.subject] || Array(24).fill(0))[h] += take; hourTotal[h] += take; left -= take; t += take * 60e3; }
      if (i > 0) {
        const gap = Math.round((Date.parse(b.start) - Date.parse(bs[i - 1].end)) / 60e3);
        if (gap >= 3 && gap < SLEEP_GAP) { pairs.push({ gap, next: b.minutes }); if (gap >= 30) { lunch[kstHour(Date.parse(bs[i - 1].end))]++; longGaps.push(Math.round((Date.parse(bs[i - 1].end) - base) / 60e3)); } }
      }
    });
  });
  if (!sessions.length) return null;
  // 쉬는 시간 길이별로, 쉰 다음 공부를 얼마나 오래 했는지
  const buckets = [{ k: '5~15분', lo: 3, hi: 15, rec: 10 }, { k: '15~30분', lo: 15, hi: 30, rec: 20 }, { k: '30~60분', lo: 30, hi: 60, rec: 40 }, { k: '1시간 이상', lo: 60, hi: 1e9, rec: 60 }]
    .map(b => { const xs = pairs.filter(p => p.gap >= b.lo && p.gap < b.hi).map(p => p.next); return Object.assign(b, { n: xs.length, avg: xs.length ? Math.round(xs.reduce((a, c) => a + c, 0) / xs.length) : 0 }); });
  const okB = buckets.filter(b => b.n >= 2 && b.lo < 60);
  const bestBreak = okB.length ? okB.sort((a, b) => b.avg - a.avg)[0] : null;
  const good = sessions.filter(x => x >= 10);
  const med = median(good.length ? good : sessions);
  const autoFocus = Math.min(90, Math.max(40, Math.round(med * 1.1 / 10) * 10)), focusLen = SET.focusGoal || autoFocus;
  const order = [...Array(24)].map((_, i) => (i + DAY_START) % 24);
  const best3 = (() => { let b = 0, bi = 0; order.forEach((h, i) => { if (i > 21) return; const v = hourTotal[h] + hourTotal[order[i + 1]] + hourTotal[order[i + 2]]; if (v > b) { b = v; bi = i; } }); return order[bi]; })();
  const subjBest = {};
  Object.entries(subjHour).forEach(([k, arr]) => { const tot = subjTotal[k] || 1; subjBest[k] = { hour: arr.indexOf(Math.max(...arr)), share: arr.map(v => v / tot) }; });
  const mealHour = Math.max(...lunch) > 0 ? lunch.indexOf(Math.max(...lunch)) : null;
  // 식사 시각 추정: 오래 쉰(30분+) 시작 시각 중 점심(11~2시)·저녁(5~8시) 대
  const inH = (m, a, b) => { const h = (Math.floor(m / 60) + DAY_START) % 24; return h >= a && h < b; };
  const r10 = v => v == null ? null : Math.round(v / 10) * 10;
  const lunchAt = r10(median(longGaps.filter(m => inH(m, 11, 14)))), dinnerAt = r10(median(longGaps.filter(m => inH(m, 17, 20))));
  return { idleMed: median(idles), sessPerDay: perDay.length ? Math.round(perDay.reduce((a, b) => a + b, 0) / perDay.length * 10) / 10 : 0, lunchAt, dinnerAt, byDay, blocksByDay, focusByDay, subjHour, subjTotal, hourTotal, focusLen, autoFocus, med, buckets, bestBreak, startMed: median(firsts), endMed: median(lasts), best3, subjBest, mealHour, days: firsts.length };
}

let ttOffset = 0;
function ttSaved() { return JSON.parse(localStorage.getItem('yp-tt') || '{}'); }
// 담은 시간표와 실제 기록 비교: 과목별 시간을 채웠는지(실행률) + 정한 시간대에 했는지(시간 지킴)
function execFor(d, day) {
  const plan = ttSaved()[day]; if (!plan || !plan.length) return null;
  const H = d.habits, blocks = (H && H.blocksByDay[day]) || [], actual = Object.assign({}, (H && H.byDay[day]) || {});
  if (day === d.period.end) (d.today.subjects || []).forEach(x => actual[x.subject] = Math.max(actual[x.subject] || 0, x.minutes));
  const planBy = {}; plan.forEach(r => planBy[r.sub] = (planBy[r.sub] || 0) + (r.e - r.s));
  const total = Object.values(planBy).reduce((a, b) => a + b, 0) || 1;
  const done = Object.entries(planBy).reduce((a, [k, v]) => a + Math.min(v, actual[k] || 0), 0);
  const onTime = plan.reduce((a, r) => a + blocks.filter(b => b.subject === r.sub).reduce((x, b) => x + Math.max(0, Math.min(r.e, b.e) - Math.max(r.s, b.s)), 0), 0);
  return { day, total, done, rate: done / total, onTime: Math.min(1, onTime / total), planBy, actual };
}
// 지난 실행률: 내 시간표 카드 아래에 날짜 칩으로 (누르면 과목별 자세히)
let exSel = null;
function renderExec(d) {
  const box = $('execBody'); if (!box) return;
  const days = Object.keys(ttSaved()).filter(x => x < d.period.end).sort().reverse().slice(0, 7);
  const L = days.map(x => execFor(d, x)).filter(Boolean).reverse();
  if (!L.length) { box.innerHTML = ''; return; }
  const avg = Math.round(L.reduce((a, x) => a + x.rate, 0) / L.length * 100);
  if (!L.some(x => x.day === exSel)) exSel = null;
  const S = L.find(x => x.day === exSel);
  box.innerHTML = `<div class="subhead">지난 실행률 <small>평균 ${avg}% · 누르면 자세히</small></div>
    <div class="ex-days">${L.map(x => { const p = Math.round(x.rate * 100); return `<button class="ex-d${x.day === exSel ? ' on' : ''}" data-exd="${x.day}"><span>${+x.day.slice(5, 7)}/${+x.day.slice(8)} ${wdOf(x.day)}</span><b class="${p >= 80 ? 'up' : p < 50 ? 'down' : ''}">${p}%</b><i><em style="width:${Math.min(100, p)}%"></em></i></button>`; }).join('')}</div>
    ${S ? `<div class="ex-det"><b>${hm(S.done)}</b> / ${hm(S.total)} · 시간 지킴 ${Math.round(S.onTime * 100)}%<br>${Object.entries(S.planBy).map(([k, v]) => `<i class="dot" style="background:${subjectColor(k)}"></i> ${esc(k)} ${hm(Math.min(v, S.actual[k] || 0))}/${hm(v)}`).join(' · ')}</div>` : ''}`;
  box.querySelectorAll('[data-exd]').forEach(b => b.onclick = () => { exSel = exSel === b.dataset.exd ? null : b.dataset.exd; renderExec(d); });
}
// 내 시간표 한 칸의 실제: 그 시간 안에 같은 과목을 한 시간 (오늘, 시작한 칸만)
function slotExec(r, act, now) {
  if (r.s >= now) return null;
  const until = Math.min(r.e, now), plan = until - r.s;
  const ov = b => Math.max(0, Math.min(until, b.e) - Math.max(r.s, b.s));
  const same = act.filter(b => b.subject === r.sub).reduce((a, b) => a + ov(b), 0), other = act.filter(b => b.subject !== r.sub).reduce((a, b) => a + ov(b), 0);
  return { plan, same, other, live: r.e > now, rate: plan ? same / plan : 0 };
}
// 추천 시간표: 평소 시작~끝 시각 안에서, 집중 길이만큼 공부하고 효과 좋았던 만큼 쉼. 과목은 그 과목이 잘 되던 시간대에 배치.
// 식사 시간: 설정에서 정한 시각, '자동'이면 내 기록에서 오래 쉬던 시각, 없으면 12:30·6:30
function mealsFor(H) {
  const M = SET.meals || SET_DEFAULT.meals, m5 = clk => ((clk - DAY_START * 60) % 1440 + 1440) % 1440, out = [];
  [['b', '아침', 480, null], ['l', '점심', 750, H && H.lunchAt], ['d', '저녁', 1110, H && H.dinnerAt]].forEach(([k, name, def, auto]) => {
    const c = M[k] || SET_DEFAULT.meals[k]; if (!c.on) return;
    const s0 = c.at ? m5(c.at) : auto != null ? auto : m5(def);
    out.push({ k, name, s: s0, e: s0 + (c.len || 60), auto: !c.at && auto != null });
  });
  return out.sort((a, b) => a.s - b.s);
}
function buildTimetable(d, offset) {
  const H = d.habits; if (!H) return null;
  const tday = addDays(d.period.end, offset);
  if (isRest(tday) && !(SET.lightDay === tday)) return { day: tday, rows: [], restDay: true, isToday: offset === 0, studied: 0, target: 0, meals: [], wakeM: 0, sleepM: 0 };
  const g = Object.assign({}, goals(), { daily: dayGoal(d, addDays(d.period.end, offset)) }), { alloc } = allocFor(d, g.daily);
  const left = Object.assign({}, alloc), isToday = offset === 0;
  // 오늘: 오늘 목표에서 이미 한 시간을 빼고, 과목도 이미 한 만큼 뺌
  const target = isToday ? Math.max(0, g.daily - d.today.minutes) : g.daily;
  if (isToday) (d.today.subjects || []).forEach(x => { if (x.subject in left) left[x.subject] = Math.max(0, left[x.subject] - x.minutes); });
  // 과목 배분 합이 목표보다 적으면 남는 시간을 평소 비율대로 더 나눠 줌
  let short = target - Object.values(left).reduce((x, y) => x + y, 0);
  const tot = Object.keys(left).reduce((x, k) => x + (H.subjTotal[k] || 0), 0) || 1;
  if (short > 0) Object.keys(left).forEach(k => left[k] += Math.round(short * (H.subjTotal[k] || 0) / tot / 10) * 10);
  const L = H.focusLen, B = SET.ttBreak || (H.bestBreak ? H.bestBreak.rec : 10);
  // 기상·취침·식사 (모두 '오전 5시부터 몇 분' 단위로)
  const m5 = clk => ((clk - DAY_START * 60) % 1440 + 1440) % 1440;
  const wakeM = m5(SET.wake * 60), sleepM = m5(SET.sleep * 60) || 1440;
  const earliest = wakeM + 30, latest = Math.max(earliest + 120, sleepM - 30);   // 일어나서 30분 준비, 자기 전 30분은 비움
  const meals = mealsFor(H);
  let t = Math.max(earliest, Math.round((H.startMed != null ? H.startMed : 600) / 10) * 10);
  if (typeof examStartFor === 'function') { const x = examStartFor(d); if (x != null && x < t) t = Math.max(earliest, x); }   // 시험 시간 적응: 매주 30분씩 일찍
  let end = Math.min(latest, Math.max(t + 180, Math.round((H.endMed != null ? H.endMed : t + 720) / 10) * 10));
  const mealIn = (a, b2) => meals.filter(m => m.s < b2 && m.e > a).reduce((x, m) => x + Math.min(b2, m.e) - Math.max(a, m.s), 0);
  // 평소 시간대로는 목표를 못 채우면 일찍 시작하고(기상 후 30분부터), 그래도 모자라면 늦게 끝냄(취침 30분 전까지)
  const nS = Math.ceil(target / L), needOf = (a, b2) => target + Math.max(0, nS - 1) * B + Math.floor(Math.max(0, nS - 1) / 3) * Math.max(0, Math.max(B, 30) - B) + mealIn(a, b2) + 20;
  const usual = t, usualEnd = end;
  if (end - t < needOf(t, end)) t = Math.max(earliest, Math.floor((end - needOf(t, end)) / 10) * 10);
  if (end - t < needOf(t, end)) end = Math.min(latest, t + needOf(t, end));
  let fromNow = false;
  if (isToday) {   // 오늘은 지금 시각부터
    const nowMin = Math.floor(((Date.now() + 9 * 3600e3) % 86400e3) / 60e3 - DAY_START * 60 + 1440) % 1440;
    const nowR = Math.ceil(nowMin / 10) * 10;
    if (nowR > t) { t = nowR; fromNow = true; }
    if (end - t < needOf(t, end)) end = Math.min(latest, t + needOf(t, end));
  }
  const earlier = usual - t, later = end - usualEnd;
  const rows = []; let studied = 0, count = 0;
  const hourOf = m => (Math.floor(m / 60) + DAY_START) % 24;
  const pushRest = (s0, e0, label) => { if (e0 - s0 >= 5) rows.push({ s: s0, e: e0, rest: true, icon: '☕', label: label || `쉬기 ${hm(e0 - s0)}`, why: '' }); };
  while (t + 20 <= end && studied < target) {
    const inMeal = meals.find(m => t >= m.s && t < m.e);
    if (inMeal) {   // 식사 시간 = 긴 쉬는 시간 (첫 공부 전이면 식사 뒤부터 시작)
      if (!rows.length) { t = inMeal.e; continue; }
      if (rows.length && rows[rows.length - 1].rest && !rows[rows.length - 1].meal) rows.pop();
      rows.push({ s: Math.max(t, inMeal.s), e: inMeal.e, rest: true, meal: true, icon: '🍚', label: `${inMeal.name} ${hm(inMeal.e - Math.max(t, inMeal.s))}`, why: '식사가 긴 쉬는 시간이에요' });
      t = inMeal.e; count = 0; continue;
    }
    const nm = meals.filter(m => m.s > t).sort((x, y) => x.s - y.s)[0], room = nm ? nm.s - t : 1e9;
    if (room < 20) { pushRest(t, nm.s, `쉬기 ${hm(nm.s - t)} · 곧 ${nm.name}`); t = nm.s; continue; }
    const h = hourOf(t);
    let cand = Object.keys(left).filter(k => left[k] >= 20);
    const score = k => ((H.subjBest[k] && H.subjBest[k].share[h]) || 0) * 3 + left[k] / Math.max(1, target) + (rows.length && rows[rows.length - 1].sub === k ? -1 : 0);
    if (!cand.length) {   // 과목별 남은 시간이 잘게 남으면, 잘 되는 과목에 몰아서 마저 채움
      const all = Object.keys(left); if (!all.length || target - studied < 20) break;
      const k = all.sort((x, y) => score(y) - score(x))[0]; left[k] = target - studied; cand = [k];
    }
    const sub = cand.sort((x, y) => score(y) - score(x))[0];
    const len = Math.min(L, left[sub], target - studied, end - t, room);
    if (len < 20) break;
    const bh = H.subjBest[sub] ? H.subjBest[sub].hour : null;
    rows.push({ s: t, e: t + len, sub, why: bh === h ? `${sub}${jo(sub, '은/는')} ${ampm(h)}대에 가장 많이 했어요` : bh != null ? `${sub}${jo(sub, '이/가')} 잘 되는 시간: ${ampm(bh)}대` : '' });
    left[sub] -= len; studied += len; t += len; count++;
    if (t + 20 <= end && studied < target) {
      const nm2 = meals.filter(m => m.e > t).sort((x, y) => x.s - y.s)[0];
      // 쉬고 나서 20분도 못 하고 밥이면, 그냥 밥 먹을 때까지 쉼
      if (nm2 && nm2.s - t < B + 20) { pushRest(t, nm2.s, `쉬기 ${hm(nm2.s - t)} · 곧 ${nm2.name}`); t = Math.max(t, nm2.s); continue; }
      const br = count % 3 === 0 ? Math.max(B, 30) : B;
      pushRest(t, t + br, count % 3 === 0 ? `길게 쉬기 ${hm(br)} · 3교시마다` : '');
      t += br;
    }
  }
  while (rows.length && rows[rows.length - 1].rest) rows.pop();
  if (rows.length) rows.push({ s: sleepM, e: sleepM, rest: true, sleep: true, icon: '🌙', label: `취침 ${tclock(sleepM)}`, why: `공부는 ${tclock(rows[rows.length - 1].e)}에 끝나요` });
  return { day: addDays(d.period.end, offset), rows, studied, L, B, earlier, usual, target, isToday, fromNow, later, meals, wakeM, sleepM };
}

// ---- 공부 패턴 진단: 습관 분석(최근 30일) + 공부 패턴 요약. 줄을 누르면 아래 자세한 카드로
function renderDiag(d) {
  const box = $('diagBody'); if (!box) return;
  const H = d.habits, f = d.focus || {}, r = d.rest, p = d.period;
  if (!H) { box.innerHTML = '<div class="empty">분석할 기록이 아직 부족해요.</div>'; return; }
  const span = p.days === 1 ? '오늘' : `${p.days}일`;
  // 요일: 최근 4주(오늘 빼고) 요일별 평균 → 개선 계획과 같은 기준
  const w = d.wide || {}, byWd = {};
  [...Array(28)].map((_, i) => addDays(p.end, -1 - i)).forEach(x => (byWd[wdOf(x)] = byWd[wdOf(x)] || []).push(w[x] || 0));
  const wd = Object.entries(byWd).map(([k, v]) => ({ weekday: k, minutes: Math.round(v.reduce((a, b) => a + b, 0) / v.length) })).sort((a, b) => b.minutes - a.minutes);
  const LV = levelFor(d);
  const rows = [
    ['🕐', '공부 시간대', H.startMed != null ? `${tclock(H.startMed)} ~ ${tclock(H.endMed)}` : '-', f.sessions ? `${span} 평균 ${tclock(f.avg_first)} 시작 · ${tclock(f.avg_last)} 끝` : '평소 시작~끝 (중간값)', 'secHour'],
    ['🔥', '가장 잘 되는 시간', `${ampm(H.best3)} ~ ${ampm((H.best3 + 3) % 24)}`, '공부량이 가장 많은 3시간', 'secHour'],
    ['🎯', '집중', `한 번에 보통 ${hm(H.med)}`, `${f.sessions ? `${span} 하루 ${f.sessions_per_day}번 앉음 · ` : ''}${LV ? `지금 Lv.${LV.lv} (${hm(LV.L)})` : `추천 ${hm(H.autoFocus)}`}`, 'secFc'],
    ['☕', '쉬는 시간', r && r.count ? `하루 ${hm(r.per_day)} 비어요` : '빈 시간이 적어요', `추천 쉬는 시간 ${H.bestBreak ? H.bestBreak.k : '10분 안팎'}`, 'secRest'],
    wd.length >= 2 ? ['📅', '요일', `${wd[0].weekday}요일 가장 많이`, `평균 ${hm(wd[0].minutes)} · 가장 적은 ${wd[wd.length - 1].weekday}요일 ${hm(wd[wd.length - 1].minutes)}`, 'secWd'] : null,
  ].filter(Boolean);
  const order = [...Array(24)].map((_, i) => (i + DAY_START) % 24);
  const heat = Object.keys(H.subjBest).sort((a, b) => (H.subjTotal[b] || 0) - (H.subjTotal[a] || 0)).map(k => {
    const arr = H.subjHour[k], mx = Math.max(...arr) || 1;
    return `<div class="hb-row"><i class="dot" style="background:${subjectColor(k)}"></i><span>${esc(k)}</span>
      <div class="hb-bar" title="${esc(k)}: ${ampm(H.subjBest[k].hour)}대에 가장 많이">${order.map(h => `<i style="background:${subjectColor(k)};opacity:${arr[h] ? 0.15 + 0.85 * arr[h] / mx : 0.06}"></i>`).join('')}</div></div>`;
  }).join('');
  box.innerHTML = rows.map(([ic, k, v, s, to]) => `<button class="dg-row" data-to="${to}"><span class="dg-ic">${ic}</span><span class="dg-t"><span class="dg-k">${k}</span><b>${v}</b><span class="dg-s">${s}</span></span><span class="dg-go">›</span></button>`).join('') +
    `<div class="subhead">과목별로 공부한 시간대 (진할수록 많이, 5 AM → 다음날 5 AM)</div>${heat}
    <div class="gb-text" style="font-size:10px">${[5, 11, 17, 23, 5].map(h => `<span>${ampm(h)}</span>`).join('')}</div>
    ${improveHtml(d)}`;
  box.querySelectorAll('.dg-row').forEach(b => b.onclick = () => { const t = $(b.dataset.to); if (t) window.scrollTo({ top: t.getBoundingClientRect().top + scrollY - 70, behavior: 'smooth' }); });
}

function renderTimetable(d) {
  document.querySelectorAll('#ttSeg button').forEach(b => b.classList.toggle('on', +b.dataset.t === ttOffset));
  const T = buildTimetable(d, ttOffset);
  if (T && T.restDay) { $('ttBody').innerHTML = `<div class="empty">${['오늘', '내일', '모레'][ttOffset]}은 쉬는 날이에요 🌿 푹 쉬고 다음 날 다시 달려요.<br><a href="#settings">쉬는 날 바꾸기</a></div>`; return; }
  if (T && T.isToday && T.target === 0) { $('ttBody').innerHTML = `<div class="empty">오늘 목표 ${hm(dayGoal(d, d.period.end))}을 이미 채웠어요 🎉 내일 시간표를 확인해 보세요.</div>`; return; }
  if (!T || !T.rows.length) { $('ttBody').innerHTML = '<div class="empty">시간표를 만들 기록이 부족해요.</div>'; return; }
  const md = x => `${+x.slice(5, 7)}/${+x.slice(8)} (${wdOf(x)})`;
  $('ttBody').innerHTML = `<div class="gb-text" style="margin-bottom:6px"><span>${md(T.day)} · 공부 ${hm(T.studied)} · 한 번에 ${hm(T.L)} 공부, ${hm(T.B)} 쉬기</span></div>` +
    (T.isToday ? `<p class="insight" style="margin:0 0 8px">${SET.lightDay === T.day ? '🌱 가벼운 계획 · ' : ''}오늘 목표 ${hm(dayGoal(d, T.day))} 중 <b>${hm(data.today.minutes)}</b> 했어요. 남은 <b>${hm(T.target)}</b>을 ${T.fromNow ? '지금부터' : '평소 시작 시각부터'} 채우는 시간표예요.${T.later > 0 ? ` 평소보다 ${hm(T.later)} 늦게 끝나요.` : ''}${T.studied < T.target ? ` 새벽 4시 전까지는 ${hm(T.studied)}만 넣을 수 있어요.` : ''}</p>` : '') +
    (!T.isToday && T.earlier > 0 ? `<p class="insight" style="margin:0 0 8px">평소엔 ${tclock(T.usual)}쯤 시작해요. 하루 목표 ${hm(dayGoal(d, T.day))}을 채우려면 <b>${hm(T.earlier)} 일찍</b> 시작하는 걸로 짰어요.</p>` : '') +
    `<div class="gb-text" style="margin:-2px 0 8px"><span>⏰ 기상 ${tclock(T.wakeM)} · ${T.meals.map(m => `🍚 ${m.name} ${tclock(m.s)}${m.auto ? '(내 기록)' : ''}`).join(' · ')} · 🌙 취침 ${tclock(T.sleepM)} · <a href="#settings">바꾸기</a></span></div>` +
    (T.studied < T.target ? `<p class="insight" style="margin:0 0 8px">기상·취침·식사 시간을 빼면 ${hm(T.studied)}까지만 넣을 수 있어요.</p>` : '') +
    (() => { const TD = T.isToday && typeof ttTodoMap === 'function' ? ttTodoMap(d, T.rows) : []; return T.rows.map((r, i) => r.rest
      ? `<div class="tt-row rest${r.meal ? ' meal' : ''}${r.sleep ? ' sleep' : ''}"><span class="tm"><b>${tclock(r.s)}</b>${r.sleep ? '' : `<br><small>~ ${tclock(r.e)}</small>`}</span><span>${r.icon || '☕'} ${r.label}${r.why ? ` <span class="rs">· ${r.why}</span>` : ''}</span></div>`
      : `<div class="tt-row"><span class="tm"><b>${tclock(r.s)}</b><br><small>~ ${tclock(r.e)}</small></span><span><div class="sub"><i class="dot" style="background:${subjectColor(r.sub)}"></i>${esc(r.sub)} ${hm(r.e - r.s)}</div>${TD[i] ? `<div class="tt-todo">→ ${esc(TD[i])}</div>` : ''}${r.why ? `<div class="rs">${esc(r.why)}</div>` : ''}</span></div>`).join(''); })();
  const saved = ttSaved()[T.day];
  $('ttSave').textContent = saved ? '내 시간표에 다시 넣기' : '내 시간표에 넣기';
  $('ttSave').onclick = () => { fillMyTt(d, T); window.scrollTo({ top: $('myTtBody').closest('section').offsetTop - 10, behavior: 'smooth' }); };
  $('ttCopy').onclick = async () => {
    const text = `[${md(T.day)} 시간표]\n` + T.rows.map(r => `${tclock(r.s)}~${tclock(r.e)} ${r.rest ? (r.icon || '') + ' ' + r.label : `${r.sub} ${hm(r.e - r.s)}`}`).join('\n');
    try { await navigator.clipboard.writeText(text); $('ttCopy').textContent = '복사됨 ✓'; } catch { prompt('아래 내용을 복사하세요', text); }
    setTimeout(() => $('ttCopy').textContent = '시간표 복사', 1500);
  };
}
document.querySelectorAll('#ttSeg button, #myTtSeg button').forEach(b => b.onclick = () => { ttOffset = +b.dataset.t; if (data) { renderTimetable(data); renderMyTt(data); renderTLDRs(data); } });

// ---- 내 시간표: 추천을 넣거나 직접 칸을 만들고 고침 (기기에 저장, 실행률 비교에 씀)
function saveTt(day, rows) {
  const all = ttSaved();
  all[day] = (rows || []).slice().sort((a, b) => a.s - b.s);   // 빈 배열 = 일부러 비운 날 (틀 자동 넣기 안 함)
  Object.keys(all).filter(k => data && k < addDays(data.period.end, -400)).forEach(k => delete all[k]);
  localStorage.setItem('yp-tt', JSON.stringify(all));
}
// 평일·주말 시간표 틀
function ttTpl() { return JSON.parse(localStorage.getItem('yp-tt-tpl') || '{}'); }
const dayType = day => '토일'.includes(wdOf(day)) ? 'weekend' : 'weekday';
function fillMyTt(d, T) {
  T = T || buildTimetable(d, ttOffset);
  if (!T) return;
  saveTt(T.day, T.rows.filter(r => !r.rest).map(r => ({ s: r.s, e: r.e, sub: r.sub })));
  renderMyTt(d); renderTimetable(d); renderExec(d);
}
const toHHMM = m => { const t = (m + DAY_START * 60) % 1440; return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`; };
const fromHHMM = v => { const [h, mi] = v.split(':').map(Number); return ((h * 60 + mi) - DAY_START * 60 + 1440) % 1440; };
let clearArm = 0;
function renderMyTt(d) {
  const day = addDays(d.period.end, ttOffset), tpl = ttTpl(), tt = tpl[dayType(day)];
  // 아직 아무것도 안 정한 날이면 평일·주말 틀을 자동으로 넣음
  if (ttSaved()[day] === undefined && SET.tplAuto && tt && tt.length && !isRest(day)) saveTt(day, tt);
  const rows = (ttSaved()[day] || []).slice().sort((a, b) => a.s - b.s);
  const md = x => `${+x.slice(5, 7)}/${+x.slice(8)} (${wdOf(x)})`;
  document.querySelectorAll('#myTtSeg button').forEach(b => b.classList.toggle('on', +b.dataset.t === ttOffset));
  const total = rows.reduce((a, r) => a + Math.max(0, r.e - r.s), 0), g = { daily: dayGoal(d, day) };
  $('myTtSub').textContent = md(day);
  setTLDR('myTtBody', rows.length ? `${rows.length}칸 · 공부 ${hm(total)}${g.daily ? ` (하루 목표의 ${Math.round(total / g.daily * 100)}%)` : ''}` : '');
  // 계획 / 실제 막대 (오늘은 실제 기록도 함께)
  const H = d.habits, act = ttOffset === 0 && H ? (H.blocksByDay[day] || []) : [];
  if (rows.length) {
    const lo = Math.max(0, Math.floor((Math.min(...rows.map(r => r.s), ...act.map(b => b.s)) - 30) / 60) * 60);
    const hi = Math.min(1440, Math.ceil((Math.max(...rows.map(r => r.e), ...act.map(b => b.e)) + 30) / 60) * 60);
    const X = m => ((m - lo) / (hi - lo) * 100).toFixed(2) + '%', W = (a, b) => ((b - a) / (hi - lo) * 100).toFixed(2) + '%';
    const bar = (list, k, pl) => `<div class="tt-strip${pl ? ' plan' : ''}"><span>${k}</span><div>${list.map((b, i) => `<i ${pl ? `data-i="${i}" ` : ''}style="left:${X(b.s)};width:${W(b.s, !pl && b.m != null ? Math.min(b.e, b.s + b.m) : b.e)};background:${subjectColor(b.sub || b.subject)}"></i>`).join('')}</div></div>`;
    const ticks = []; for (let m = lo; m <= hi; m += (hi - lo > 720 ? 180 : 120)) ticks.push(m);
    $('myTtStrip').innerHTML = bar(rows, '계획', true) + (ttOffset === 0 ? bar(act, '실제') : '') +
      `<div class="tt-strip ax"><span></span><div>${ticks.map(m => `<em style="left:${X(m)}">${tclock(m).replace(':00', '')}</em>`).join('')}</div></div>` +
      (typeof bindTtDrag === 'function' ? '<div class="tt-hint">계획 막대를 끌면 옮겨지고, 양 끝을 끌면 길이가 바뀌어요</div>' : '');
    if (typeof bindTtDrag === 'function') bindTtDrag(d, day, rows, lo, hi);
  } else $('myTtStrip').innerHTML = '';
  const subs = subjList(d);
  const opts = cur => subs.map(k => `<option ${k === cur ? 'selected' : ''}>${esc(k)}</option>`).join('');
  let html = '';
  const TDm = ttOffset === 0 && typeof ttTodoMap === 'function' ? ttTodoMap(d, rows) : [];
  const nowM = nowMin5(), EX = ttOffset === 0 ? execFor(d, day) : null;
  if (EX && rows.some(r => r.s < nowM)) html += `<div class="mt-sum"><span>오늘 실행률 <b>${Math.round(EX.rate * 100)}%</b> · 시간 지킴 ${Math.round(EX.onTime * 100)}%</span><span>${hm(EX.done)} / ${hm(EX.total)}</span></div>`;
  rows.forEach((r, i) => {
    if (i > 0 && r.s > rows[i - 1].e) { const ml = mealsFor(d.habits).find(m => m.s < r.s && m.e > rows[i - 1].e); html += `<div class="mt-gap">${ml ? '🍚' : '☕'} 쉬기 ${hm(r.s - rows[i - 1].e)}${ml ? ` · ${ml.name}` : ''}</div>`; }
    if (i > 0 && r.s < rows[i - 1].e) html += `<div class="mt-gap warn">⚠️ 앞 칸과 ${hm(rows[i - 1].e - r.s)} 겹쳐요</div>`;
    html += `<div class="mt-row" style="border-left-color:${subjectColor(r.sub)}" data-i="${i}">
      <input type="time" step="600" value="${toHHMM(r.s)}" data-f="s" aria-label="시작"><span class="tl">~</span><input type="time" step="600" value="${toHHMM(r.e)}" data-f="e" aria-label="끝">
      <select data-f="sub" aria-label="과목">${opts(r.sub)}</select><button data-del="${i}" aria-label="칸 지우기">✕</button></div>${(() => { const X = ttOffset === 0 ? slotExec(r, act, nowM) : null; if (!X || X.plan < 5) return ''; const p = Math.round(X.rate * 100); return `<div class="mt-x"><span>${X.live ? '진행 중 · ' : ''}계획 ${hm(X.plan)} → 실제 <b>${hm(X.same)}</b></span><b class="${p >= 80 ? 'up' : p < 50 ? 'down' : ''}">${p}%</b>${X.other >= 5 ? `<small>다른 과목 ${hm(X.other)}</small>` : ''}</div>`; })()}${TDm[i] ? `<div class="mt-todo" style="border-left-color:${subjectColor(r.sub)}">→ ${esc(TDm[i])}</div>` : ''}`;
  });
  $('myTtBody').innerHTML = html || `<div class="empty">아직 ${md(day)} 시간표가 없어요.<br>"추천 시간표 넣기"로 채우거나 "＋ 칸 추가"로 직접 만들어 보세요.</div>`;
  const upd = (i, f, v) => {
    const L = rows.map(x => Object.assign({}, x));
    if (f === 'sub') L[i].sub = v; else L[i][f] = fromHHMM(v);
    if (L[i].e <= L[i].s) L[i].e = Math.min(1440, L[i].s + 50);
    saveTt(day, L); renderMyTt(d); renderExec(d);
  };
  $('myTtBody').querySelectorAll('.mt-row').forEach(row => {
    const i = +row.dataset.i;
    row.querySelectorAll('[data-f]').forEach(inp => inp.onchange = () => { if (inp.value) upd(i, inp.dataset.f, inp.value); });
  });
  $('myTtBody').querySelectorAll('button[data-del]').forEach(b => b.onclick = () => { const L = rows.slice(); L.splice(+b.dataset.del, 1); saveTt(day, L); renderMyTt(d); renderExec(d); });
  $('myTtAdd').onclick = () => {
    const last = rows[rows.length - 1], L = (d.habits && d.habits.focusLen) || 50, brk = SET.ttBreak || 10;
    const s0 = last ? last.e + brk : Math.round(((d.habits && d.habits.startMed) || 600) / 10) * 10;
    const s = Math.min(1380, s0), sub = subs.find(k => !rows.some(r => r.sub === k)) || subs[0] || '공부';
    saveTt(day, [...rows, { s, e: Math.min(1440, s + L), sub }]); renderMyTt(d); renderExec(d);
  };
  $('myTtFill').textContent = rows.length ? (clearArm === 2 ? '덮어쓸까요? 한 번 더' : '추천으로 바꾸기') : '추천 시간표 넣기';
  $('myTtFill').onclick = () => { if (rows.length && clearArm !== 2) { clearArm = 2; renderMyTt(d); setTimeout(() => { clearArm = 0; if (data) renderMyTt(data); }, 3000); return; } clearArm = 0; fillMyTt(d); };
  const TN = { weekday: '평일', weekend: '주말' };
  $('myTtTpl').innerHTML = `<span>틀로 저장:</span>${['weekday', 'weekend'].map(k => `<button class="btn" data-tpls="${k}" ${rows.length ? '' : 'disabled'}>${TN[k]}${tpl[k] ? ' ✓' : ''}</button>`).join('')}
    ${tt ? `<button class="btn" data-tpluse="1">${TN[dayType(day)]} 틀 넣기</button>` : ''}
    <span style="margin-left:auto;display:flex;align-items:center;gap:6px">틀 자동 넣기 <input type="checkbox" class="sw" id="tplAuto" ${SET.tplAuto ? 'checked' : ''} aria-label="틀 자동 넣기"></span>`;
  $('myTtTpl').querySelectorAll('[data-tpls]').forEach(b => b.onclick = () => {
    const t = ttTpl(); t[b.dataset.tpls] = rows.map(r => ({ s: r.s, e: r.e, sub: r.sub })); localStorage.setItem('yp-tt-tpl', JSON.stringify(t)); renderMyTt(d);
  });
  const use = $('myTtTpl').querySelector('[data-tpluse]'); if (use) use.onclick = () => { saveTt(day, tt); renderMyTt(d); renderExec(d); };
  $('tplAuto').onchange = e => saveSet({ tplAuto: e.target.checked });
  $('myTtClear').hidden = !rows.length;
  $('myTtClear').textContent = clearArm === 1 ? '정말 비울까요?' : '비우기';
  $('myTtClear').onclick = () => { if (clearArm !== 1) { clearArm = 1; renderMyTt(d); setTimeout(() => { clearArm = 0; if (data) renderMyTt(data); }, 3000); return; } clearArm = 0; saveTt(day, []); renderMyTt(d); renderExec(d); };
}


// ---- 집중 도전과제: 목표 집중 길이 이상 이어 간 횟수 (공부 패턴 안에서 목표 횟수 설정)
function focusCountFor(d) {
  const H = d.habits; if (!H) return null;
  const p = d.period, L = H.focusLen;
  const dates = [...Array(p.days)].map((_, i) => addDays(p.end, i - p.days + 1));
  const per = dates.map(x => ({ date: x, n: (H.focusByDay[x] || []).filter(b => b.e - b.s >= L).length }));
  const cur = per.reduce((a, x) => a + x.n, 0), goal = SET.focusCount * p.days;
  return { L, per, cur, goal, hitDays: per.filter(x => x.n >= SET.focusCount).length };
}
// ---- 집중 레벨업: 30분부터 90분까지 7단계. 최근 7일 중 4일 하루 목표 횟수를 채우면 다음 단계로
const LEVELS = [30, 40, 50, 60, 70, 80, 90], LV_NEED = 4;
function levelFor(d) {
  const H = d.habits; if (!H) return null;
  const L = H.focusLen, end = d.period.end, lv = Math.max(1, LEVELS.filter(v => v <= L).length), next = LEVELS.find(v => v > L) || null;
  const days7 = [...Array(7)].map((_, i) => addDays(end, -i));
  const hit = days7.filter(x => (H.focusByDay[x] || []).filter(b => b.e - b.s >= L).length >= SET.focusCount).length;
  const cool = SET.focusStepAt && SET.focusStepAt > addDays(end, -7) ? addDays(SET.focusStepAt, 7) : null;   // 올리거나 '나중에' 누른 뒤 7일은 쉬기
  return { lv, L, next, hit: Math.min(hit, LV_NEED), need: LV_NEED, ready: !!next && hit >= LV_NEED && !cool, cool, max: !next };
}
function renderFocusChallenge(d) {
  const FC = focusCountFor(d), box = $('fcBody'); if (!box) return;
  if (!FC) { box.innerHTML = '<div class="empty">기록이 부족해요.</div>'; return; }
  const H = d.habits, C = challengesFor(d).pattern, LV = levelFor(d), md = x => `${+x.slice(5, 7)}/${+x.slice(8)}`;
  setTLDR('fcBody', `Lv.${LV.lv} · ${hm(LV.L)} 이상 집중 하루 ${SET.focusCount}번. ` + (LV.max ? '최고 단계예요! 🏆' : LV.ready ? '레벨업 준비 완료! 🎉' : `다음 단계까지 ${LV.need - LV.hit}일 남았어요.`));
  const mx = Math.max(SET.focusCount, ...FC.per.map(x => x.n)) || 1, step = FC.per.length > 14 ? 5 : FC.per.length > 7 ? 2 : 1;
  const opts = (arr, cur) => arr.map(([v, t]) => `<option value="${v}" ${String(cur) === String(v) ? 'selected' : ''}>${t}</option>`).join('');
  const log = (SET.focusLog || []).slice(-1)[0];
  box.innerHTML = `<div class="lv-track" role="img" aria-label="집중 레벨 ${LV.lv}단계, 7단계 중">${LEVELS.map((v, i) => `<span class="${i + 1 < LV.lv ? 'done' : i + 1 === LV.lv ? 'cur' : ''}"><b>Lv.${i + 1}</b>${v === 60 ? '1시간' : v + '분'}</span>`).join('')}</div>
    <div class="goalrow" style="margin-top:10px">
      <div class="gr-top"><span>${LV.max ? '🏆 최고 단계예요' : `다음 단계 <b>Lv.${LV.lv + 1} (${hm(LV.next)})</b>까지`}</span><span>${LV.max ? '' : `최근 7일 중 <b>${LV.hit}/${LV.need}일</b>`}</span></div>
      ${LV.max ? '' : `<div class="gb-track"><i class="${LV.hit >= LV.need ? 'done' : ''}" style="width:${LV.hit / LV.need * 100}%"></i></div>
      <div class="gb-text"><span>하루 ${SET.focusCount}번 채운 날이 ${LV.need}일이 되면 올릴 수 있어요${LV.cool ? ` · 다음 제안은 ${md(LV.cool)}부터` : ''}</span></div>`}
    </div>
    ${LV.ready ? `<div class="step"><span>💪 최근 7일 중 ${LV.hit}일이나 해냈어요. <b>${hm(LV.next)}</b>으로 올려 볼까요?</span><span style="display:flex;gap:4px;flex-shrink:0"><button class="btn" data-lv="up">올리기</button><button class="btn" data-lv="no">나중에</button></span></div>` : ''}
    ${log ? `<div class="gb-text" style="margin-top:6px"><span>${md(log.at)}에 ${hm(log.from)} → ${hm(log.to)}으로 올렸어요</span></div>` : ''}
    ${C ? `<div class="goalrow" style="margin-top:12px">${chBar(C, 'row')}</div>` : ''}
    <div class="fc-chart" role="img" aria-label="날짜별 ${hm(FC.L)} 이상 집중 횟수, 점선은 하루 목표 ${SET.focusCount}번">
      <div class="fc-goal" style="bottom:${SET.focusCount / mx * 100}%"><span>목표 ${SET.focusCount}번</span></div>
      ${FC.per.map((x, i) => `<div class="fc-col" title="${md(x.date)} ${x.n}번"><i class="${x.n >= SET.focusCount ? 'ok' : ''}" style="height:${x.n / mx * 100}%">${x.n && FC.per.length <= 14 ? `<b>${x.n}</b>` : ''}</i><em>${i % step === 0 || i === FC.per.length - 1 ? md(x.date) : ''}</em></div>`).join('')}
    </div>
    <div class="gb-text"><span>하루 목표를 채운 날 ${FC.hitDays}/${FC.per.length}일</span><span>초록 = 목표 달성</span></div>
    <div class="set-row"><div><div>집중 길이 (레벨)</div><div class="d">${H ? `자동 = 추천 ${hm(H.autoFocus)}` : ''}</div></div><select id="fcLen">${opts([[0, '자동'], ...LEVELS.map((v, i) => [v, `Lv.${i + 1} ${hm(v)}`])], SET.focusGoal)}</select></div>
    <div class="set-row"><div><div>하루 목표 횟수</div><div class="d">이 길이 이상 이어 간 공부를 하루 몇 번</div></div><select id="fcCnt">${opts([1, 2, 3, 4, 5, 6, 8].map(n => [n, n + '번']), SET.focusCount)}</select></div>`;
  $('fcLen').onchange = e => { saveSet({ focusGoal: Number(e.target.value) }); show(); };
  $('fcCnt').onchange = e => { saveSet({ focusCount: Number(e.target.value) }); show(); };
  box.querySelectorAll('[data-lv]').forEach(b => b.onclick = () => {
    const up = b.dataset.lv === 'up' && LV.next;
    saveSet(Object.assign({ focusStepAt: d.period.end }, up ? { focusGoal: LV.next, focusLog: [...(SET.focusLog || []), { at: d.period.end, from: LV.L, to: LV.next }].slice(-10) } : {}));
    animate(); show();
  });
}

// ---- 개선 계획: 최근 30일 하루 평균과 하루 목표의 차이를, 무엇을 바꾸면 메울 수 있는지 숫자로
function improvePlan(d) {
  const H = d.habits, w = d.wide || {}, end = d.period.end, goal = goals().daily;
  if (!H || !goal) return null;
  const dates = [...Array(30)].map((_, i) => addDays(end, -1 - i)), vals = dates.map(x => w[x] || 0);
  const avg = Math.round(vals.reduce((a, b) => a + b, 0) / 30), gap = goal - avg;
  const L = H.focusLen, B = SET.ttBreak || (H.bestBreak ? H.bestBreak.rec : 10), steps = [];
  // 1) 쉬는 날 줄이기
  const zero = vals.filter(v => v < 30).length;
  if (zero >= 3) steps.push({ t: `공부 안 한 날 줄이기`, d: `최근 30일 중 ${zero}일은 30분도 못 했어요. 이런 날을 절반으로 줄이면`, gain: Math.round(zero / 2 * (avg * 30 / Math.max(1, 30 - zero)) / 30) });
  // 2) 빈 시간 줄이기
  if (H.idleMed >= 60) steps.push({ t: '공부 사이 빈 시간 줄이기', d: `첫 공부부터 마지막 공부 사이에 하루 ${hm(H.idleMed)}이 비어요. 쉬는 시간을 ${H.bestBreak ? H.bestBreak.k : '15~30분'}으로 끊어서 빈 시간을 1/3 줄이면`, gain: Math.round(H.idleMed / 3 / 10) * 10 });
  // 3) 한 번 앉는 시간 늘리기
  if (H.med < L) steps.push({ t: `한 번에 ${hm(L)} 이어 가기`, d: `지금은 한 번에 보통 ${hm(H.med)}이에요. 하루 ${H.sessPerDay}번 앉을 때 ${hm(L - H.med)}씩만 더 이어 가면`, gain: Math.round((L - H.med) * H.sessPerDay / 10) * 10 });
  // 4) 일찍 시작하기
  if (H.startMed != null && H.startMed > 360) steps.push({ t: '1시간 일찍 시작하기', d: `평소 ${tclock(H.startMed)}에 시작해요. ${tclock(H.startMed - 60)}에 시작해 한 교시를 더 하면`, gain: Math.round(60 * L / (L + B) / 10) * 10 });
  // 5) 약한 요일 채우기
  const byWd = {}; dates.forEach((x, i) => { (byWd[wdOf(x)] = byWd[wdOf(x)] || []).push(vals[i]); });
  const wdAvg = Object.entries(byWd).map(([k, v]) => [k, Math.round(v.reduce((a, b) => a + b, 0) / v.length)]).sort((a, b) => a[1] - b[1]);
  if (wdAvg.length >= 7 && wdAvg[0][1] < avg * 0.7) steps.push({ t: `${wdAvg[0][0]}요일 챙기기`, d: `${wdAvg[0][0]}요일 평균이 ${hm(wdAvg[0][1])}으로 가장 적어요. ${wdAvg[0][0]}요일을 평균만큼만 해도`, gain: Math.round((avg - wdAvg[0][1]) / 7 / 10) * 10 });
  steps.sort((a, b) => b.gain - a.gain);
  const pick = [], acc = { v: 0 };
  steps.forEach(s => { if (s.gain >= 10 && (acc.v < gap || pick.length < 2) && pick.length < 4) { pick.push(s); acc.v += s.gain; } });
  return { avg, goal, gap, steps: pick, sum: acc.v, L };
}
function improveHtml(d) {
  const P = improvePlan(d); if (!P) return '';
  if (P.gap <= 0) return `<div class="subhead">앞으로 목표를 채우려면</div><p class="insight" style="margin-top:0">최근 30일 하루 평균 <b>${hm(P.avg)}</b>으로 하루 목표 ${hm(P.goal)}을 이미 넘고 있어요. 지금 흐름을 지키면서 집중 횟수를 하나씩 늘려 봐요.</p>`;
  return `<div class="subhead">앞으로 목표를 채우려면</div>
    <p class="insight" style="margin-top:0">최근 30일 하루 평균은 <b>${hm(P.avg)}</b>, 하루 목표는 ${hm(P.goal)}예요. 하루 <b>${hm(P.gap)}</b>이 더 필요해요.</p>
    ${P.steps.map((s, i) => `<div class="imp"><span class="no">${i + 1}</span><div><b>${s.t}</b> <span class="gain">+${hm(s.gain)}/일</span><div class="rs">${s.d} 하루 약 ${hm(s.gain)} 늘어요.</div></div></div>`).join('')}
    <p class="insight">${P.sum >= P.gap ? `이 ${P.steps.length}가지를 하면 하루 약 <b>${hm(P.sum)}</b>이 늘어서 목표를 채울 수 있어요. 한 번에 다 하기보다 1번부터 일주일씩 바꿔 봐요.` : `이 ${P.steps.length}가지로 하루 약 <b>${hm(P.sum)}</b>이 늘어요. 남은 ${hm(P.gap - P.sum)}은 목표를 조금 낮추거나 주말에 나눠 채우는 걸 추천해요.`}</p>`;
}
