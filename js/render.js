// 화면 그리기: 오늘·통계·목표·리포트·할 일
// ---- 화면 그리기
function render(d) {
  const t = d.today, p = d.period;
  $('title').textContent = d.nickname ? `${d.nickname}님의 공부 통계` : '열품타 통계';
  const up = new Date(d.updated_at);
  $('updated').textContent = `${up.getHours()}:${String(up.getMinutes()).padStart(2, '0')} 업데이트` + (d.demo ? ' · 데모 데이터' : '');

  // 오늘
  const td = new Date(t.date + 'T00:00:00');
  $('todayLabel').textContent = `오늘 ${td.getMonth() + 1}/${td.getDate()}`;
  countUp($('todayTotal'), t.minutes);
  const live = $('live');
  live.hidden = !t.is_studying;
  live.textContent = t.is_studying ? `${t.current_subject || ''} 공부 중` : '';
  if (t.usual_by_now) {
    const diff = t.minutes - t.usual_by_now;
    $('todayCmp').innerHTML = `평소 이 시간엔 ${hm(t.usual_by_now)} · ` +
      (diff >= 0 ? `<b class="up">▲ ${hm(diff)} 더</b>` : `<b class="down">▼ ${hm(-diff)} 덜</b>`);
  } else {
    $('todayCmp').textContent = t.longest_focus ? `최장 집중 ${hm(t.longest_focus)}` : '';
  }
  // 오늘 타임라인 띠 (05시 ~ 다음날 05시)
  const strip = $('strip'); strip.innerHTML = '';
  const dayStart = new Date(t.date + 'T05:00:00+09:00').getTime(), span = 24 * 3600e3;
  t.blocks.forEach(b => {
    const s = (new Date(b.start).getTime() - dayStart) / span, e = (new Date(b.end).getTime() - dayStart) / span;
    const i = document.createElement('i');
    i.style.left = `${Math.max(0, s) * 100}%`;
    i.style.width = `max(2px, ${(Math.min(1, e) - Math.max(0, s)) * 100}%)`;
    i.style.background = subjectColor(b.subject);
    i.title = `${b.subject} ${hm(b.minutes)}`;
    strip.appendChild(i);
  });
  // 지금 공부 중이면 아직 기록에 안 들어간 시간을 지금 시각까지 이어서 표시
  if (t.is_studying && !d.demo) {
    const recorded = t.blocks.reduce((x, b) => x + b.minutes, 0), extra = t.minutes - recorded;
    if (extra > 0) {
      const now = Date.now(), s0 = (now - extra * 60e3 - dayStart) / span, e0 = (now - dayStart) / span;
      const i = document.createElement('i');
      i.style.left = `${Math.max(0, s0) * 100}%`; i.style.width = `max(2px, ${(Math.min(1, e0) - Math.max(0, s0)) * 100}%)`;
      i.style.background = subjectColor(t.current_subject || '기타'); i.style.animation = 'pulse 1.4s ease-in-out infinite';
      i.title = `${t.current_subject || ''} 공부 중 ${hm(extra)}`;
      strip.appendChild(i);
    }
  }
  $('todayChips').innerHTML = t.subjects.length
    ? t.subjects.map(s => `<span><i class="dot" style="background:${subjectColor(s.subject)}"></i>${s.subject} ${hm(s.minutes)}</span>`).join('')
    : '<span>아직 오늘 기록이 없어요</span>';

  // 요약 타일
  $('kTotal').innerHTML = tileHM(p.total) + (d.compare ? `<div style="font-size:12px;font-weight:500;margin-top:2px">${deltaHtml(p.total, d.compare.prevTotal)}</div>` : '');
  $('kAvg').innerHTML = tileHM(p.daily_avg);
  $('kDays').innerHTML = `${p.days_studied}<small>/${p.days}일</small>` + (p.streak > 1 ? ` <small>· ${p.streak}일 연속</small>` : '');
  $('kFocus').innerHTML = tileHM(p.longest_focus);

  // 일별
  const every = p.days > 14 ? 5 : p.days > 7 ? 2 : 1;
  dailyCombo($('dailyWrap'), $('dailyTip'), p, every);
  $('dailyLegend').innerHTML = p.subjects.map(x => `<span><i class="dot" style="background:${subjectColor(x.subject)}"></i>${x.subject}</span>`).join('') + '<span><i class="lg-line e"></i>종료 시각</span><span><i class="lg-line s"></i>시작 시각</span>';
  $('dailySub').textContent = `${p.start.slice(5).replace('-', '/')} ~ ${p.end.slice(5).replace('-', '/')}`;
  $('dailyInsight').innerHTML = p.best_day
    ? `가장 많이 한 날은 <b>${p.best_day.label}(${p.best_day.weekday}) ${hm(p.best_day.minutes)}</b>, 공부한 날 평균은 <b>${hm(p.studied_avg)}</b>이에요.`
    : '이 기간에는 기록이 없어요.';
  $('dailyTable').innerHTML = '<tr><th>날짜</th><th>시작</th><th>종료</th><th>공부시간</th></tr>' +
    p.daily.slice().reverse().map(x => `<tr><td>${x.label} (${x.weekday})</td><td>${x.first == null ? '-' : tclock(x.first)}</td><td>${x.last == null ? '-' : tclock(x.last)}</td><td>${hm(x.minutes)}</td></tr>`).join('');

  // 과목
  const st = p.subjects.reduce((a, s) => a + s.minutes, 0);
  $('subjSub').textContent = `${p.subjects.length}과목`;
  const stTot = p.subjects.reduce((a, x) => a + x.minutes, 0) || 1;
  $('subjStack').innerHTML = p.subjects.map(s => `<i style="flex:${s.minutes};background:${subjectColor(s.subject)}" title="${s.subject}">${s.minutes / stTot >= 0.1 ? `<span>${esc(s.subject)}</span>` : ''}</i>`).join('');
  $('subjRows').innerHTML = p.subjects.length ? p.subjects.map((s, k) => `
    <div class="row${openSubject === s.subject ? ' open' : ''}" data-s="${esc(s.subject)}"><i class="dot" style="background:${subjectColor(s.subject)}"></i>
      <span>${s.subject} <span style="color:var(--mute);font-size:12px">${s.days}일</span></span>
      <span class="t">${hm(s.minutes)}</span><span class="p">${Math.round(s.minutes / st * 100)}%</span></div>
    <div class="subj-chart chartwrap" id="sc-${k}" ${openSubject === s.subject ? '' : 'hidden'}><div class="tip"></div></div>`).join('')
    : '<div class="empty">기록이 없어요</div>';
  const drawSubject = (name, k) => {
    const box = $(`sc-${k}`), ev = p.days > 14 ? 5 : p.days > 7 ? 2 : 1;
    barChart(box, box.querySelector('.tip'), p.daily.map((x, i) => ({
      v: x.bySubject[name] || 0, tick: (i % ev === 0 || i === p.daily.length - 1) ? x.label : '',
      tip: `${x.label} (${x.weekday}) ${esc(name)} <b>${hm(x.bySubject[name] || 0)}</b>`,
    })), { h: 180, color: subjectColor(name), label: `${name} 일별 공부시간`, thead: ['날짜', '공부시간'] });
  };
  p.subjects.forEach((s, k) => { if (openSubject === s.subject) drawSubject(s.subject, k); });
  document.querySelectorAll('#subjRows .row').forEach((row, k) => row.onclick = () => {
    const name = p.subjects[k].subject, box = $(`sc-${k}`), open = box.hidden;
    document.querySelectorAll('#subjRows .subj-chart').forEach(b => b.hidden = true);
    document.querySelectorAll('#subjRows .row').forEach(r => r.classList.remove('open'));
    openSubject = open ? null : name;
    if (open) { box.hidden = false; row.classList.add('open'); drawSubject(name, k); }
  });

  // 시간대 (05시부터 시작)
  const order = [...Array(24)].map((_, i) => (i + 5) % 24);
  const hmax = Math.max(...p.hours);
  barChart($('hourWrap'), $('hourTip'), order.map(h => ({
    v: p.hours[h], dim: p.hours[h] < hmax * 0.5,
    tick: h % 6 === 5 ? ampm(h) : '',
    tip: `${ampm(h)}~${ampm((h + 1) % 24)} <b>${hm(p.hours[h])}</b>`,
  })), { h: 220, label: '시간대별 공부량 막대 그래프', thead: ['시간대', '공부시간'] });
  if (hmax > 0) {
    // 연속 3시간 합이 가장 큰 구간 = 집중 시간대
    let best = 0, bi = 0;
    order.forEach((h, i) => { if (i > 21) return; const s = p.hours[h] + p.hours[order[i + 1]] + p.hours[order[i + 2]]; if (s > best) { best = s; bi = i; } });
    $('hourInsight').innerHTML = `가장 많이 공부하는 시간대는 <b>${ampm(order[bi])} ~ ${ampm((order[bi] + 3) % 24)}</b>예요.`;
  } else $('hourInsight').textContent = '';

  // 요일
  const wmax = Math.max(...p.weekday_avg.map(w => w.minutes));
  barChart($('wdWrap'), $('wdTip'), p.weekday_avg.map(w => ({
    v: w.minutes, dim: w.minutes < wmax, tick: w.weekday, tip: `${w.weekday}요일 평균 <b>${hm(w.minutes)}</b>`,
  })), { h: 200, label: '요일별 평균 막대 그래프', thead: ['요일', '평균'] });

  // 랭킹, 디데이
  const r = d.ranking || {};
  const pct = x => x ? `상위 ${Math.max(0.1, x.rank / x.total * 100).toFixed(1)}%` : '';
  $('rAll').textContent = r.overall ? `${r.overall.rank.toLocaleString()}위` : '-';
  $('rAllSub').textContent = pct(r.overall);
  $('rCatK').textContent = r.category_name ? `${r.category_name} 순위` : '분야 순위';
  $('rCat').textContent = r.category ? `${r.category.rank.toLocaleString()}위` : '-';
  $('rCatSub').textContent = pct(r.category);
  renderGoals(d);
  renderReport(d);
  renderSubjGoals(d);
  renderRest(d);
  renderDday(d);
  loadTodos(d);
  renderTodoChips(d);
  renderPlan(d);
  renderDiag(d);
  renderTimetable(d);
  renderMyTt(d);
  renderExec(d);
  renderFocusChallenge(d);
  renderCheer(d);
  renderStreaks(d);
  renderNight(d);
  renderSlump(d);
  renderSparks(d);
  if (typeof renderExtras === 'function') try { renderExtras(d); } catch (e) { console.error(e); }
  renderKeys(d);
  renderTLDRs(d);
  renderHome(d);
  renderCompare(d);
  renderCalendar(d);
  loadGroups(d);
}

// ---- 2) 목표
function goals() { return Object.assign({ daily: 360, weekly: 2520 }, JSON.parse(localStorage.getItem('yp-goals') || '{}')); }
function goalRow(label, now, goal, extra) {
  const r = goal ? now / goal : 0, done = r >= 1;
  return `<div class="goalrow"><div class="gr-top"><span>${label} <b>${hm(now)}</b> / ${hm(goal)}</span><span>${done ? '<b class="up">달성 ✓</b>' : Math.round(r * 100) + '%'}</span></div>
    <div class="gb-track"><i class="${done ? 'done' : ''}" style="width:${Math.min(100, r * 100)}%"></i></div>${extra ? `<div class="gb-text"><span>${extra}</span></div>` : ''}</div>`;
}
function renderGoals(d) {
  renderGoalsMain(d);
  // 도전과제(집중·할 일·교시·이번 달·순위)도 목표 카드 안에 함께
  const C = challengesFor(d), order = ['timetable', 'pattern', 'todo', 'calendar', 'rank'];
  const extra = order.filter(k => C[k]).map(k => `<div class="goalrow">${chBar(C[k], 'row')}</div>`).join('');
  const H = d.habits, sel = (key, opts) => `<select data-k="${key}">${opts.map(([v, t]) => `<option value="${v}" ${String(SET[key]) === String(v) ? 'selected' : ''}>${t}</option>`).join('')}</select>`;
  const on = k => (SET.chOff || []).includes(k) ? '' : 'checked';
  const row = (k, t, d2, ctl) => `<div class="set-row"><div><div>${t}</div>${d2 ? `<div class="d">${d2}</div>` : ''}</div><span style="display:flex;gap:8px;align-items:center">${ctl || ''}${k ? `<input type="checkbox" class="sw" data-ch="${k}" ${on(k)} aria-label="${t} 보이기">` : '<span style="width:44px"></span>'}</span></div>`;
  $('goalBody').insertAdjacentHTML('beforeend', `<div class="subhead" style="display:flex;justify-content:space-between"><span>도전과제</span><a href="#" id="chEdit">도전과제 바꾸기</a></div>${extra || '<div class="empty">켜 둔 도전과제가 없어요.</div>'}
    <div id="chForm" ${chFormOpen ? '' : 'hidden'} style="margin-top:8px">
      ${row('timetable', '오늘 내 시간표 실행', '내 시간표에 넣은 만큼', '')}
      ${row('pattern', '집중 횟수', '목표 집중 길이 이상 이어 간 횟수', sel('focusCount', [1, 2, 3, 4, 5, 6, 8].map(n => [n, `하루 ${n}번`])))}
      ${row(null, '목표 집중 길이', H ? `자동 = 추천 ${hm(H.autoFocus)}` : '자동 = 추천', sel('focusGoal', [[0, '자동'], [30, '30분'], [40, '40분'], [50, '50분'], [60, '60분'], [70, '70분'], [80, '80분'], [90, '90분']]))}
      ${row('todo', '할 일 완료', '최근 7일 할 일 중', sel('todoRate', [[50, '50%'], [60, '60%'], [70, '70%'], [80, '80%'], [90, '90%'], [100, '100%']]))}
      ${row('calendar', '이번 달 공부', '자동 = 하루 목표 × 이번 달 일수', sel('monthGoal', [[0, '자동'], ...[60, 80, 100, 120, 150, 180, 200, 250].map(h => [h, h + '시간'])]))}
      ${row('rank', '순위', '분야 순위 기준', sel('rankTop', [[5, '상위 5%'], [10, '상위 10%'], [20, '상위 20%'], [30, '상위 30%'], [50, '상위 50%']]))}
    </div>`);
  $('chEdit').onclick = e => { e.preventDefault(); chFormOpen = !chFormOpen; $('chForm').hidden = !chFormOpen; };
  $('chForm').querySelectorAll('select').forEach(x => x.onchange = () => { saveSet({ [x.dataset.k]: Number(x.value) }); if (raw) show(); });
  $('chForm').querySelectorAll('input[data-ch]').forEach(x => x.onchange = () => {
    const off = (SET.chOff || []).filter(k => k !== x.dataset.ch); if (!x.checked) off.push(x.dataset.ch); saveSet({ chOff: off }); if (raw) show();
  });
}
let chFormOpen = false;
function renderGoalsMain(d) {
  const g = goals(), t = d.today, w = d.week, p = d.period;
  // 오늘 (위 큰 카드)
  const dg = dayGoal(d, t.date), r = dg ? t.minutes / dg : 0;
  $('goalToday').hidden = !dg;
  $('goalTodayFill').style.width = `${Math.min(100, r * 100)}%`;
  $('goalTodayFill').className = r >= 1 ? 'done' : '';
  $('goalTodayText').innerHTML = `<span>${SET.lightDay === t.date && dg < g.daily ? '🌱 가벼운 ' : ''}오늘 목표 ${hm(dg)}</span><span>${r >= 1 ? '달성 ✓' : `${hm(dg - t.minutes)} 남음 · ${Math.round(r * 100)}%`}</span>`;
  // 목표 카드
  const hit = p.daily.filter(x => dayGoal(d, x.date) && x.minutes >= dayGoal(d, x.date)).length;
  const weekLeft = 7 - w.days, need = g.weekly - w.total;
  if (p.days === 1) {   // '오늘'은 하루 기록만
    if (isRest(p.end)) { $('goalBody').innerHTML = '<div class="empty">오늘은 쉬는 날이에요 🌿 푹 쉬어야 내일 더 오래 앉아 있을 수 있어요.</div>'; return; }
    $('goalBody').innerHTML = goalRow('오늘', t.minutes, dg, t.minutes >= dg ? '오늘 목표 달성!' : `오늘 남은 ${hm(dg - t.minutes)}` + (t.usual_by_now != null ? ` · 평소 이 시간엔 ${hm(t.usual_by_now)}` : ''));
    return;
  }
  $('goalBody').innerHTML =
    (isRest(p.end) ? '<div class="gb-text"><span>오늘은 쉬는 날 🌿</span></div>' : goalRow('오늘', t.minutes, dg)) +
    goalRow('이번 주', w.total, g.weekly, need > 0 ? (weekLeft ? `남은 ${weekLeft}일 동안 하루 ${hm(Math.ceil(need / weekLeft))}씩 하면 달성` : `${hm(need)} 부족`) : '이번 주 목표 달성!') +
    `<div class="gb-text"><span>${p.days === 1 ? '오늘' : `선택한 ${p.days}일 중`} 하루 목표 달성</span><span><b style="color:var(--ink)">${hit}일</b></span></div>`;
}
$('goalEdit').onclick = null;
const oldGoalEdit = e => {
  e.preventDefault();
  const g = goals(), f = $('goalForm');
  $('gDayH').value = Math.floor(g.daily / 60); $('gDayM').value = g.daily % 60; $('gWeekH').value = Math.round(g.weekly / 60);
  f.hidden = !f.hidden;
};
$('goalSave').onclick = () => {
  const n = id => Math.max(0, Number($(id).value) || 0);
  localStorage.setItem('yp-goals', JSON.stringify({ daily: n('gDayH') * 60 + n('gDayM'), weekly: n('gWeekH') * 60 }));
  $('goalForm').hidden = true;
  if (data) render(data);
};

// ---- 주간 리포트
function renderReport(d) {
  const w = d.week, g = goals(), md = x => `${+x.slice(5, 7)}/${+x.slice(8)}`;
  const lines = [];
  if (d.period.days === 1) {   // '오늘'을 고르면 오늘 하루 기록으로
    const t = d.today, day = d.period.daily[d.period.daily.length - 1] || {}, yest = d.wide[addDays(d.period.end, -1)] || 0;
    $('reportTitle').textContent = '오늘 리포트'; $('reportSub').textContent = md(d.period.end);
    lines.push(`오늘 <b>${hm(t.minutes)}</b> 공부했어요.` + (t.usual_by_now != null ? ` 평소 이 시간까지는 ${hm(t.usual_by_now)}였어요.` : '') + (yest ? ` 어제는 하루 동안 ${hm(yest)}였어요.` : ''));
    if (t.subjects.length) lines.push('과목별로 ' + t.subjects.map(x => `${esc(x.subject)} <b>${hm(x.minutes)}</b>`).join(', ') + '이에요.');
    if (day.first != null) lines.push(`<b>${tclock(day.first)}</b>에 시작했고, 가장 길게 집중한 건 <b>${hm(t.longest_focus)}</b>이에요.` + (t.is_studying ? ` 지금 ${esc(t.current_subject || '')} 공부 중이에요.` : day.last != null ? ` 마지막 기록은 ${tclock(day.last)}예요.` : ''));
    const tg = dayGoal(d, d.period.end);
    if (isRest(d.period.end)) lines.push('오늘은 쉬는 날이에요 🌿');
    else if (tg) lines.push(t.minutes >= tg ? `오늘 목표 ${hm(tg)}을 <b class="up">달성</b>했어요!` : `오늘 목표까지 <b>${hm(tg - t.minutes)}</b> 남았어요.`);
    $('reportBody').innerHTML = lines.map(l => `<p>${l}</p>`).join('') + reviewBlock(d);
    bindReview(d);
    return;
  }
  $('reportTitle').textContent = '이번 주 리포트';
  $('reportSub').textContent = `${md(w.start)} ~ ${md(d.period.end)}`;
  const diff = w.total - w.lastWeekSame;
  lines.push(`이번 주 <b>${w.days}일 동안 ${hm(w.total)}</b> 공부했어요. ` +
    (w.lastWeekSame ? `지난주 같은 요일까지(${hm(w.lastWeekSame)})보다 ${diff >= 0 ? `<b class="up">${hm(diff)} 더</b>` : `<b class="down">${hm(-diff)} 덜</b>`} 했어요.` : ''));
  const best = w.daily.slice().sort((a, b) => b.minutes - a.minutes)[0];
  if (best && best.minutes) lines.push(`가장 많이 한 날은 <b>${best.weekday}요일(${best.label}) ${hm(best.minutes)}</b>이에요.`);
  const subj = Object.entries(w.subjects).sort((a, b) => b[1] - a[1]);
  if (subj.length) lines.push(`이번 주는 <b>${esc(subj[0][0])}</b>에 가장 많은 시간(${hm(subj[0][1])})을 썼어요.` +
    (subj.length > 1 ? ` 가장 적게 한 과목은 <b>${esc(subj[subj.length - 1][0])}</b>(${hm(subj[subj.length - 1][1])})예요.` : ''));
  const f = d.focus;
  if (f && f.avg_first != null) lines.push(`평균적으로 <b>${tclock(f.avg_first)}</b>에 시작해서 <b>${tclock(f.avg_last)}</b>에 끝내고, 한 번 앉으면 평균 <b>${hm(f.avg_session)}</b> 집중했어요.`);
  // 다음 주 추천: 이번 주 공부한 날 평균 x 6일, 최근 2주 평균 x 7 중 큰 값에 5% 더, 30분 단위
  const studiedDays = w.daily.filter(x => x.minutes).length;
  const pace = Math.max(studiedDays ? w.total / studiedDays * 6 : 0, d.week.recent14 * 7);
  const rec = Math.ceil(pace * 1.05 / 30) * 30;
  if (rec) lines.push(`다음 주 목표로 <b>${hm(rec)}</b>(하루 약 ${hm(Math.round(rec / 7))})을 추천해요.` +
    (g.weekly !== rec ? ` <button class="btn" id="recApply">주간 목표로 설정</button>` : ' <span style="color:var(--mute)">(지금 주간 목표와 같아요)</span>'));
  $('reportBody').innerHTML = lines.map(l => `<p>${l}</p>`).join('') + reviewBlock(d);
  bindReview(d);
  if ($('recApply')) $('recApply').onclick = () => {
    localStorage.setItem('yp-goals', JSON.stringify(Object.assign(goals(), { weekly: rec })));
    render(data);
  };
}

// ---- 과목별 주간 목표
function subjGoals() { return JSON.parse(localStorage.getItem('yp-subj-goals') || '{}'); }
function subjList(d) { return [...new Set([...d.profileSubjects, ...d.period.subjects.map(s => s.subject), ...Object.keys(subjGoals())])]; }
function renderSubjGoals(d) {
  const sg = subjGoals(), list = subjList(d), w = d.week;
  if (d.period.days === 1) {   // '오늘'을 고르면 하루 목표로 (주간 목표 ÷ 7, 없으면 추천 배분)
    const { alloc } = allocFor(d), ts = {}; (d.today.subjects || []).forEach(x => ts[x.subject] = x.minutes);
    const rows = list.map(n => ({ n, goal: sg[n] ? Math.round(sg[n] / 7 / 10) * 10 : alloc[n] || 0, from: sg[n] ? '주간 목표 ÷ 7' : '추천 배분' })).filter(x => x.goal > 0);
    $('sgTitle').textContent = '과목별 오늘 목표';
    $('sgBody').innerHTML = rows.length ? rows.map(({ n, goal, from }) => {
      const now = ts[n] || 0, r = now / goal, done = r >= 1;
      return `<div class="goalrow"><div class="gr-top"><span><i class="dot" style="background:${subjectColor(n)}"></i> ${esc(n)} <b>${hm(now)}</b> / ${hm(goal)} <span style="color:var(--mute);font-size:11px">${from}</span></span>
        <span>${done ? '<b class="up">달성 ✓</b>' : `${hm(goal - now)} 남음`}</span></div>
        <div class="gb-track"><i style="width:${Math.min(100, r * 100)}%;background:${subjectColor(n)}"></i></div></div>`;
    }).join('') : '<div class="empty">오늘 목표를 정할 기록이 없어요.</div>';
    return;
  }
  $('sgTitle').textContent = '과목별 주간 목표';
  const set = list.filter(n => sg[n]);
  if (!set.length) {
    $('sgBody').innerHTML = '<div class="empty">아직 과목별 목표가 없어요. "목표 바꾸기"에서 과목마다 이번 주 목표 시간을 정해 보세요.</div>';
    return;
  }
  const leftDays = 7 - w.days;
  $('sgBody').innerHTML = set.map(n => {
    const now = w.subjects[n] || 0, goal = sg[n], r = now / goal, done = r >= 1;
    return `<div class="goalrow"><div class="gr-top"><span><i class="dot" style="background:${subjectColor(n)}"></i> ${esc(n)} <b>${hm(now)}</b> / ${hm(goal)}</span>
      <span>${done ? '<b class="up">달성 ✓</b>' : `${Math.round(r * 100)}%${leftDays ? ` · 하루 ${hm(Math.ceil((goal - now) / leftDays))}씩` : ''}`}</span></div>
      <div class="gb-track"><i style="width:${Math.min(100, r * 100)}%;background:${subjectColor(n)}"></i></div></div>`;
  }).join('');
}
$('sgEdit').onclick = e => {
  e.preventDefault();
  if (!data) return;
  const f = $('sgForm'), sg = subjGoals();
  f.innerHTML = subjList(data).map(n => `<label><i class="dot" style="background:${subjectColor(n)}"></i> ${esc(n)} <input type="number" min="0" max="168" inputmode="numeric" data-s="${esc(n)}" value="${sg[n] ? Math.round(sg[n] / 60) : ''}" placeholder="0">시간 / 주</label>`).join('') +
    '<button class="btn primary" id="sgSave">저장</button>';
  f.hidden = !f.hidden;
  $('sgSave').onclick = () => {
    const out = {};
    f.querySelectorAll('input').forEach(i => { const v = Number(i.value) || 0; if (v > 0) out[i.dataset.s] = v * 60; });
    localStorage.setItem('yp-subj-goals', JSON.stringify(out));
    f.hidden = true;
    render(data);
  };
};

// ---- 쉬는 시간 분석
function renderRest(d) {
  const r = d.rest, ft = (k, v, sub) => `<div><div class="k">${k}</div><div class="v">${v}</div>${sub ? `<div class="s">${sub}</div>` : ''}</div>`;
  if (!r || !r.count) { $('restBody').innerHTML = '<div class="empty" style="grid-column:1/-1">공부 사이 빈 시간이 없어요.</div>'; $('restInsight').textContent = ''; $('restBuckets').innerHTML = ''; $('restWrap').querySelectorAll('svg').forEach(x => x.remove()); return; }
  const L = r.longest, ld = L ? d.period.daily.find(x => x.date === L.date) : null;
  $('restBody').innerHTML = [
    ft('하루 평균 빈 시간', hm(r.per_day), '첫 공부 ~ 마지막 공부 사이'),
    ft('한 번 쉴 때 평균', hm(r.avg), `총 ${r.count}번 끊김`),
    ft('30분 넘게 쉰 횟수', `${r.long}번`, `빈 시간 합계 ${hm(r.total)}`),
    ft('가장 길게 쉰 구간', hm(L.minutes), ld ? `${ld.label} ${tclock(L.from)} ~ ${tclock(L.to)}` : ''),
  ].join('');
  const order = [...Array(24)].map((_, i) => (i + 5) % 24), mx = Math.max(...r.hours);
  barChart($('restWrap'), $('restTip'), order.map(h => ({
    v: r.hours[h] * 60, dim: r.hours[h] < mx, tick: h % 6 === 5 ? ampm(h) : '',
    tip: `${ampm(h)}대에 <b>${r.hours[h]}번</b> 끊김`,
  })), { h: 170, label: '시간대별 공부가 끊긴 횟수', count: true, thead: ['시간대', '끊긴 횟수'] });
  const topH = order.reduce((a, h) => r.hours[h] > r.hours[a] ? h : a, order[0]);
  const H = d.habits, bk = H ? H.buckets.filter(b => b.n) : [];
  $('restBuckets').innerHTML = bk.length ? `<div class="subhead">쉬는 시간과 그다음 집중 (최근 30일)</div><p class="insight" style="margin-top:0">${bk.map(b => `${b.k} 쉬면 다음 공부 평균 <b>${hm(b.avg)}</b> (${b.n}번)`).join('<br>')}</p>` : '';
  $('restInsight').innerHTML = `공부가 가장 자주 끊기는 때는 <b>${ampm(topH)} ~ ${ampm((topH + 1) % 24)}</b>예요 (${r.hours[topH]}번). 빈 시간은 열품타에 기록되지 않은 시간이라 꼭 쉰 시간은 아닐 수 있어요.`;
}

// ---- 디데이 플래너
function renderDday(d) {
  const dd = (d.ddays || [])[0];
  $('ddayCard').hidden = !dd;
  if (!dd) return;
  const target = Number(localStorage.getItem('yp-dday-target') || 0), left = Math.max(1, dd.left);
  const pace = d.week.recent14, proj = pace * left;
  let html = `<div class="cmp-big"><span class="now">${esc(dd.title || '')} D-${dd.left}</span><span class="was">${dd.date}</span></div>`;
  html += `<div class="gb-text" style="font-size:13px"><span>최근 2주 하루 평균</span><b style="color:var(--ink)">${hm(pace)}</b></div>`;
  html += `<div class="gb-text" style="font-size:13px"><span>이 속도면 디데이까지</span><b style="color:var(--ink)">약 ${Math.round(proj / 60).toLocaleString()}시간</b></div>`;
  if (target) {
    const need = Math.ceil(target / left), r = proj / target;
    html += `<div class="gb-text" style="font-size:13px"><span>목표 ${target / 60}시간을 채우려면 하루</span><b style="color:var(--ink)">${hm(need)}</b></div>`;
    html += `<div class="goalrow" style="margin-top:10px"><div class="gr-top"><span>지금 속도로 목표의</span><span>${Math.round(r * 100)}%</span></div><div class="gb-track"><i class="${r >= 1 ? 'done' : ''}" style="width:${Math.min(100, r * 100)}%"></i></div>
      <div class="gb-text"><span>${r >= 1 ? '지금처럼만 하면 목표를 채워요!' : `하루 ${hm(need - pace)}씩 더 하면 목표를 채워요.`}</span></div></div>`;
  } else html += '<p class="insight">"목표 바꾸기"에서 디데이까지 채울 공부시간을 정하면 하루에 필요한 시간을 계산해 드려요.</p>';
  $('ddayBody').innerHTML = html;
}
$('ddEdit').onclick = e => { e.preventDefault(); $('ddH').value = Math.round(Number(localStorage.getItem('yp-dday-target') || 0) / 60) || ''; $('ddForm').hidden = !$('ddForm').hidden; };
$('ddSave').onclick = () => { localStorage.setItem('yp-dday-target', String((Number($('ddH').value) || 0) * 60)); $('ddForm').hidden = true; if (data) render(data); };

// ---- 열품타 할 일 (선택한 기간)
async function loadTodos(d) {
  const t = d.todos, p = d.period;
  if (!t) { $('todoBody').innerHTML = '<div class="empty">할 일을 못 받아왔어요.</div>'; return; }
  renderTodos(d, { items: (t.items || []).filter(x => { const dt = String(x.date || '').slice(0, 10); return !dt || (dt >= p.start && dt <= p.end); }) });
}
function renderTodos(d, t) {
  lastTodos = t;
  const items = ((t && t.items) || []).filter(x => !todoSubj || (x.subject || '기타') === todoSubj);
  $('todoSub').textContent = d.period.days === 1 ? '오늘' : `${d.period.days}일`;
  if (!items.length) { $('todoBody').innerHTML = `<div class="empty">이 기간에 열품타에 적은 ${todoSubj ? esc(todoSubj) + ' ' : ''}할 일이 없어요.</div>`; return; }
  const isDone = x => /^(done|completed|complete)$/i.test(x.status || '');
  const done = items.filter(isDone).length, r = done / items.length;
  const bySub = {};
  items.forEach(x => { const k = x.subject || '기타'; (bySub[k] = bySub[k] || { n: 0, done: 0, plan: 0 }); bySub[k].n++; if (isDone(x)) bySub[k].done++; bySub[k].plan += x.duration || 0; });
  const actual = {}; d.period.subjects.forEach(s => actual[s.subject] = s.minutes);
  let html = `<div class="goalrow"><div class="gr-top"><span>완료 <b>${done}</b> / ${items.length}개</span><span>${Math.round(r * 100)}%</span></div>
    <div class="gb-track"><i class="${r >= 1 ? 'done' : ''}" style="width:${r * 100}%"></i></div></div>`;
  html += '<div class="subhead">과목별 (할 일 완료 · 계획 시간 → 실제 공부시간)</div>' + Object.entries(bySub).sort((a, b) => b[1].n - a[1].n).map(([k, v]) =>
    `<div class="cmp-row"><i class="dot" style="background:${subjectColor(k)}"></i><span>${esc(k)} <span style="color:var(--mute);font-size:12px">${v.done}/${v.n}개</span></span>
      <span style="color:var(--mute)">${v.plan ? '계획 ' + hm(v.plan) : ''}</span><span>${hm(actual[k] || 0)}</span></div>`).join('');
  const sorted = items.slice().sort((a, b) => isDone(a) - isDone(b));
  html += '<div class="subhead">할 일 목록</div>' + sorted.map(x => `<div class="todo-item${isDone(x) ? ' done' : ''}">
      <span class="ck">${isDone(x) ? '✓' : '○'}</span><span class="tt"><i class="dot" style="background:${subjectColor(x.subject || '기타')};margin-right:5px"></i>${esc(x.title)}</span>
      <span class="dt">${String(x.date || '').slice(5, 10).replace('-', '/')}${x.plan_start_at ? ' ' + x.plan_start_at : ''}</span></div>`).join('') +
    '';
  $('todoBody').innerHTML = html;
  moreify($('todoBody'), '.todo-item', 'todos');
}

// ---- 접기/펼치기 (상태는 기기에 저장)
document.querySelectorAll('section[data-col]').forEach(sec => {
  const key = 'yp-col-' + sec.dataset.col, h = sec.querySelector('h2');
  const btn = document.createElement('button');
  btn.className = 'chev'; btn.setAttribute('aria-label', '접기/펼치기'); btn.textContent = '▼';
  h.querySelector('small') ? h.querySelector('small').after(btn) : h.appendChild(btn);
  if (localStorage.getItem(key) === '1') sec.classList.add('collapsed');
  h.addEventListener('click', e => {
    if (e.target.closest('a, input')) return;
    sec.classList.toggle('collapsed');
    localStorage.setItem(key, sec.classList.contains('collapsed') ? '1' : '0');
    if (!sec.classList.contains('collapsed') && data) render(data);   // 펼칠 때 그래프 크기 다시 계산
  });
});

