// 연속 공부일·지난 기간 대비·달력
// ---- 과목별 연속 공부일 배지
const BADGES = [[30, '🏆', '30일'], [14, '🥇', '2주'], [7, '🥈', '1주'], [3, '🥉', '3일']];
function streaksFor(d) {
  const H = d.habits; if (!H) return [];
  const end = d.period.end, subs = subjList(d);
  return subs.map(sub => {
    const on = dt => (H.byDay[dt] || {})[sub] >= 10 || (dt === end && (d.today.subjects || []).some(x => x.subject === sub && x.minutes >= 10));
    // 오늘은 아직 안 끝났으니, 오늘 안 했으면 어제부터 셈
    let cur = 0, dt = on(end) ? end : addDays(end, -1);
    for (let k = 0; k < 90 && (on(dt) || isRest(dt)); k++) { if (on(dt)) cur++; dt = addDays(dt, -1); }
    let best = 0, run = 0;
    for (let i = 29; i >= 0; i--) { const x = addDays(end, -i); if (on(x)) { run++; best = Math.max(best, run); } else if (!isRest(x)) run = 0; }
    const badge = BADGES.find(b => cur >= b[0]), next = BADGES.slice().reverse().find(b => cur < b[0]);
    return { sub, cur, best, badge, next, todayDone: on(end) };
  }).sort((a, b) => b.cur - a.cur);
}
function renderStreaks(d) {
  const L = streaksFor(d);
  if (!L.length) { $('streakBody').innerHTML = '<div class="empty">기록이 부족해요.</div>'; return; }
  const top = L[0];
  $('streakBody').innerHTML = L.map(x => {
    const r = x.next ? x.cur / x.next[0] : 1;
    return `<div class="goalrow"><div class="gr-top"><span><i class="dot" style="background:${subjectColor(x.sub)}"></i> ${esc(x.sub)} <b>${x.cur ? '🔥 ' + x.cur + '일 연속' : '연속 기록 없음'}</b>${x.badge ? ` <span class="badge">${x.badge[1]} ${x.badge[2]}</span>` : ''}</span>
      <span style="color:var(--mute);font-size:12px">최고 ${x.best}일</span></div>
      <div class="gb-track"><i style="width:${Math.min(100, r * 100)}%;background:${subjectColor(x.sub)}"></i></div>
      <div class="gb-text"><span>${x.next ? `${x.next[1]} ${x.next[2]} 배지까지 ${x.next[0] - x.cur}일` : '최고 배지 달성!'}</span><span>${x.todayDone ? '오늘 ✓' : '오늘 아직'}</span></div></div>`;
  }).join('') + `<div class="gb-text" style="margin-top:8px"><span>하루 10분 넘게 하면 그 과목 공부한 날로 쳐요 · 🥉3일 🥈1주 🥇2주 🏆30일</span></div>`;
}

// ---- 내 성장 기록: 쌓은 시간 · 공부한 날 · 최고 기록 · 가장 긴 집중 (연속일·배지는 renderStreaks)
function renderGrowth(d) {
  const box = $('growTiles'); if (!box) return;
  const w = d.wide || {}, H = d.habits, md = x => `${+x.slice(5, 7)}/${+x.slice(8)}`;
  const keys = Object.keys(w).filter(k => w[k] > 0).sort(), total = keys.reduce((a, k) => a + w[k], 0);
  const best = keys.slice().sort((a, b) => w[b] - w[a])[0];
  let lf = { m: 0, day: null };
  if (H) Object.entries(H.focusByDay).forEach(([day, bl]) => bl.forEach(b => { if (b.e - b.s > lf.m) lf = { m: b.e - b.s, day }; }));
  if ((d.today.longest_focus || 0) > lf.m) lf = { m: d.today.longest_focus, day: d.period.end };
  const ft = (k, v, s) => `<div><div class="k">${k}</div><div class="v">${v}</div>${s ? `<div class="s">${s}</div>` : ''}</div>`;
  setTLDR('growTiles', total ? `${keys[0] ? md(keys[0]) + '부터 ' : ''}${hm(total)}을 쌓았어요. 한 칸씩 늘어나는 중이에요.` : '');
  box.innerHTML = [
    ft('쌓은 시간', hm(total), keys[0] ? `${md(keys[0])}부터` : ''),
    ft('공부한 날', `${keys.length}일`, keys.length ? `하루 평균 ${hm(Math.round(total / keys.length))}` : ''),
    ft('가장 많이 한 날', best ? hm(w[best]) : '-', best ? `${md(best)} (${wdOf(best)})` : ''),
    ft('가장 긴 집중', lf.m ? hm(lf.m) : '-', lf.day ? `${md(lf.day)} (최근 30일)` : ''),
  ].join('');
}

// ---- 1) 지난 기간 대비
function deltaHtml(now, prev, noPct) {
  const diff = now - prev;
  if (!prev && !now) return '<span class="delta same">-</span>';
  if (!diff) return '<span class="delta same">변화 없음</span>';
  const pct = prev && !noPct ? ` (${diff > 0 ? '+' : ''}${Math.round(diff / prev * 100)}%)` : '';
  return `<span class="delta ${diff > 0 ? 'up' : 'down'}">${diff > 0 ? '▲' : '▼'} ${hm(Math.abs(diff))}${pct}</span>`;
}
function renderCompare(d) {
  if (!$('cmpBody')) return;   // 지난 기간 대비는 리포트 회고 안으로 합침
  const c = d.compare, p = d.period;
  $('cmpTitle').textContent = p.days === 1 ? '어제 대비' : p.days === 7 ? '지난주 대비' : `이전 ${p.days}일 대비`;
  if (!c) { $('cmpBody').innerHTML = '<div class="empty">이전 기간 기록이 없어요.</div>'; return; }
  const md = x => `${+x.slice(5, 7)}/${+x.slice(8)}`;
  $('cmpBody').innerHTML = `<div class="cmp-big"><span class="now">${hm(p.total)}</span>${deltaHtml(p.total, c.prevTotal)}
      <span class="was">이전 ${md(c.prevStart)}~${md(c.prevEnd)}: ${hm(c.prevTotal)}</span></div>` +
    c.subjects.map(s => `<div class="cmp-row"><i class="dot" style="background:${subjectColor(s.subject)}"></i><span>${esc(s.subject)}</span>
      <span>${hm(s.now)}</span>${deltaHtml(s.now, s.prev, true)}</div>`).join('');
}

// ---- 3) 월간 달력
let calMonth = null, calSel = null;
function level(m) { return !m ? 0 : m < 120 ? 1 : m < 240 ? 2 : m < 360 ? 3 : m < 480 ? 4 : 5; }
// 달력: 받아 둔 기록 안에 있는 달은 바로 그리고, 없는 달은 먼저 빈 칸을 그린 뒤 받아 오면 채움.
// 여러 번 빠르게 넘겨도 마지막으로 고른 달만 그려지도록 순번(calToken)으로 확인.
let calToken = 0;
function renderCalendar(d) {
  const today = d.period.end;
  if (!calMonth) calMonth = today.slice(0, 7);
  const ym = calMonth, first = ym + '-01', token = ++calToken;
  const covered = d.wideStart && d.wideStart <= first;
  if (covered || monthCache[ym] || DEMO) {
    drawCal(d, ym, Object.assign({}, d.wide, monthCache[ym] || {}), false);
  } else {
    drawCal(d, ym, d.wide, true);
    fetchMonth(ym).then(m => { if (token === calToken) drawCal(d, ym, Object.assign({}, d.wide, m), false); })
      .catch(() => { if (token === calToken) $('calSum').textContent = '이 달 기록을 못 받아왔어요.'; });
  }
  // 한 달 전도 미리 받아 둠 (넘길 때 기다리지 않게)
  const prevYm = addDays(first, -1).slice(0, 7);
  if (!DEMO && !(d.wideStart && d.wideStart <= prevYm + '-01') && !monthCache[prevYm]) fetchMonth(prevYm).catch(() => {});
}
function drawCal(d, ym, map, pending) {
  const today = d.period.end, first = ym + '-01';
  const g = goals(), lead = WD.indexOf(wdOf(first));
  const nextMonth = addDays(first, 32).slice(0, 8) + '01', ndays = (Date.parse(nextMonth) - Date.parse(first)) / 86400e3;
  let html = '<span></span>'.repeat(lead), total = 0, studied = 0, hit = 0;
  const MK = typeof calMarks === 'function' ? calMarks(d) : {}, dd0 = (d.ddays || [])[0], ddM = dd0 && dd0.date ? String(dd0.date).slice(0, 7) : '';
  const dd = typeof t5SchOn === 'function' && !t5SchOn('marks') ? null : dd0;   // ⚙️ 보기 설정에서 디데이를 끄면 위 요약에서도 뺌
  for (let i = 0; i < ndays; i++) {
    const day = addDays(first, i), m = pending ? 0 : (map[day] || 0), fut = day > today;
    const dg = dayGoal(d, day), rest = isRest(day);
    total += m; if (m) studied++; if (dg && m >= dg) hit++;
    html += `<button class="l${level(m)}${fut ? ' future' : ''}${calSel === day ? ' sel' : ''}" data-d="${day}" ${fut ? 'disabled' : ''} style="background:var(--c${level(m)})" aria-label="${i + 1}일 ${hm(m)}${rest ? ' 쉬는 날' : ''}">${i + 1}${dg && m >= dg ? '<span class="ok">✓</span>' : rest && !m ? '<span class="ok rest">🌿</span>' : ''}${MK[day] ? `<span class="mk">${MK[day].dday ? '🎯' : ''}${MK[day].score ? '📝' : ''}</span>` : ''}</button>`;
  }
  $('calTitle').textContent = `${+ym.slice(0, 4)}년 ${+ym.slice(5)}월`;
  $('calSum').textContent = pending ? '기록 불러오는 중…' : ym > today.slice(0, 7) ? (dd && ddM === ym ? `🎯 ${dd.title || '디데이'} ${+String(dd.date).slice(8, 10)}일 · D-${dd.left}` : dd ? `앞으로 올 달 · 디데이까지 D-${dd.left}` : '앞으로 올 달') : `총 ${hm(total)} · ${studied}일 공부 · 목표 ${hit}일${dd ? ` · D-${dd.left}` : ''}`;
  $('calGrid').innerHTML = html;
  $('calGrid').style.opacity = pending ? 0.5 : 1;
  $('calNext').disabled = ym >= (ddM > today.slice(0, 7) ? ddM : today.slice(0, 7));   // 디데이가 있으면 그 달까지 넘겨 볼 수 있음
  $('calGrid').onclick = e => {
    const b = e.target.closest('button');
    if (!b || b.disabled || pending) return;
    calSel = b.dataset.d;
    $('calGrid').querySelectorAll('button').forEach(x => x.classList.toggle('sel', x === b));
    const m = map[calSel] || 0;
    $('calDetail').innerHTML = `<div class="dd-head"><b>${+calSel.slice(5, 7)}/${+calSel.slice(8)} (${wdOf(calSel)})</b><b>${hm(m)}</b></div>` +
      (isRest(calSel) ? '<div class="dd-time cd-rest">쉬는 날 🌿</div>' : dayGoal(d, calSel) ? `<div class="dd-time">${m >= dayGoal(d, calSel) ? '하루 목표 달성 ✓' : `목표까지 ${hm(dayGoal(d, calSel) - m)} 부족`}</div>` : '') +
      (typeof calDetailMore === 'function' ? calDetailMore(d, calSel) : '');
  };
}
$('calPrev').onclick = () => { calMonth = addDays(calMonth + '-01', -1).slice(0, 7); if (data) renderCalendar(data); };
$('calNext').onclick = () => { calMonth = addDays(calMonth + '-01', 32).slice(0, 7); if (data) renderCalendar(data); };

