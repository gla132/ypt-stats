// 열품타 연결과 통계 계산
// ---- 열품타에서 직접 받아오기 (키는 이 기기에만 저장)
const MCP = 'https://yeolpumta.com/ai/mcp/';
const KST = 9 * 3600e3, DAY_START = 5;
const WD = '월화수목금토일';
const DEMO = new URLSearchParams(location.search).has('demo');
['7', '14', '30'].forEach(n => localStorage.removeItem(`yp-cache-${n}`));   // 예전 버전 캐시 정리

function getKey() { return localStorage.getItem('yp-key') || ''; }

async function rpc(key, method, params) {
  const res = await fetch(`${MCP}?user_key=${encodeURIComponent(key)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Accept': 'application/json, text/event-stream' },
    body: JSON.stringify({ jsonrpc: '2.0', id: Date.now() % 100000, method, params }),
  });
  if (res.status === 429) throw new Error('열품타 요청이 너무 많아요. 잠시 후 다시 시도해 주세요.');
  if (!res.ok) throw new Error(`열품타 서버 오류 (${res.status})`);
  const body = await res.json();
  if (body.error) {
    if (/invalid_key/.test(body.error.message || '')) { const e = new Error('열품타 키가 올바르지 않아요.'); e.badKey = true; throw e; }
    throw new Error(`열품타 오류: ${body.error.message}`);
  }
  return body.result || {};
}

async function tool(key, name, args) {
  const r = await rpc(key, 'tools/call', { name, arguments: args });
  const c = (r.content || [])[0];
  if (c && c.type === 'text') { try { return JSON.parse(c.text); } catch { return {}; } }
  return r;
}

// 열품타 기준 '오늘' (새벽 5시 전이면 어제), YYYY-MM-DD
const isoDay = ms => new Date(ms).toISOString().slice(0, 10);
const studyToday = () => isoDay(Date.now() + KST - DAY_START * 3600e3);
const addDays = (d, n) => isoDay(Date.parse(d + 'T00:00:00Z') + n * 86400e3);
const wdOf = d => WD[(new Date(d + 'T00:00:00Z').getUTCDay() + 6) % 7];
const kstHour = ms => new Date(ms + KST).getUTCHours();

function cleanBlocks(tl) {
  return (tl || []).filter(b => b.type === 'study' && b.start_at && b.duration_min > 0).map(b => {
    const s = Date.parse(b.start_at), m = Math.round(b.duration_min);
    return { subject: b.subject || '기타', start: b.start_at, end: b.end_at || new Date(s + m * 60e3).toISOString(), minutes: m };
  });
}

// 열품타처럼 1분 안에 다시 시작한 기록은 한 번의 집중으로 묶음 (과목이 바뀌어도). 열품타 '최장 집중'과 같은 계산
function focusRuns(bs) {
  const out = [];
  bs.slice().sort((a, b) => Date.parse(a.start) - Date.parse(b.start)).forEach(b => {
    const s = Date.parse(b.start), L = out[out.length - 1];
    if (L && s - L.endMs <= 60e3) { L.minutes += b.minutes; L.endMs = Math.max(L.endMs, s + b.minutes * 60e3); }
    else out.push({ startMs: s, endMs: s + b.minutes * 60e3, minutes: b.minutes });
  });
  return out;
}
// 하루 과목별 분: 열품타가 준 과목 합계를 먼저 씀 (블록마다 반올림된 분을 더하면 1분씩 어긋남). 없으면(오늘) 타임라인으로
function daySubj(day) {
  const o = {};
  ((day && day.subjects) || []).forEach(x => { if (x.study_minutes > 0) o[x.subject || '기타'] = x.study_minutes; });
  if (Object.keys(o).length) return o;
  cleanBlocks(day && day.timeline).forEach(b => o[b.subject] = (o[b.subject] || 0) + b.minutes);
  return o;
}

// 공부 사이 5시간 넘게 빈 시간은 쉬는 시간이 아니라 취침으로 보고 휴식 통계에서 뺌 (Yoon 요청 2026-12-08)
const SLEEP_GAP = 300;

function buildStats(me, trend, tls, nDays, endDay, extra = {}) {
  const startDay = addDays(endDay, -(nDays - 1));
  const per = {};
  (trend.daily || []).forEach(d => per[String(d.date).slice(0, 10)] = d.study_minutes || 0);
  const daily = [...Array(nDays)].map((_, i) => {
    const d = addDays(startDay, i);
    return { date: d, label: `${+d.slice(5, 7)}/${+d.slice(8)}`, weekday: wdOf(d), minutes: per[d] || 0 };
  });
  const subjects = (trend.subjects || []).map(s => ({ subject: s.subject || '기타', minutes: s.study_minutes || 0, days: s.days_studied || 0 }))
    .sort((a, b) => b.minutes - a.minutes);

  const hours = Array(24).fill(0), blocks = [], runs = [], runsByDay = [], dayInfo = {}, gaps = [], sleeps = [];
  let ypLongest = 0; const ypDays_ = new Set();
  (tls.days || []).forEach(d => {
    const bs = cleanBlocks(d.timeline);
    blocks.push(...bs); runs.push(...focusRuns(bs)); runsByDay.push([d.date, focusRuns(bs)]);
    // 열품타가 그날 최장 집중을 주면 그 값을 씀 (열품타는 손으로 넣은 기록을 집중에서 뺌). 없으면(오늘) 타임라인 계산
    if (d.longest_focus_minutes != null) { ypLongest = Math.max(ypLongest, d.longest_focus_minutes || 0); ypDays_.add(d.date); }
    if (!bs.length) return;
    const base = Date.parse(d.date + 'T05:00:00+09:00'), sub = daySubj(d);
    const rawStudy = (d.timeline || []).filter(b => b.type === 'study' && b.start_at).map(b => {
      const s0 = Date.parse(b.start_at); return { s: s0, e: b.end_at ? Date.parse(b.end_at) : s0 + (b.duration_min || 0) * 60e3 };
    });
    const sorted = bs.slice().sort((x, y) => Date.parse(x.start) - Date.parse(y.start));
    for (let j = 1; j < sorted.length; j++) {
      const from = Date.parse(sorted[j - 1].end), to = Date.parse(sorted[j].start), m = Math.round((to - from) / 60e3);
      if (m >= SLEEP_GAP) sleeps.push({ date: d.date, from: Math.floor((from - base) / 60e3), to: Math.floor((to - base) / 60e3), minutes: m });
      else if (m >= 1) gaps.push({ date: d.date, from: Math.floor((from - base) / 60e3), to: Math.floor((to - base) / 60e3), minutes: m, hour: kstHour(from) });
    }
    dayInfo[d.date] = {
      bySubject: sub,
      // 0분짜리 기록까지 포함해 열품타처럼 첫 시작·마지막 종료를 잡음
      first: Math.floor((Math.min(...rawStudy.map(b => b.s)) - base) / 60e3),
      last: Math.floor((Math.max(...rawStudy.map(b => b.e)) - base) / 60e3),
    };
  });
  daily.forEach(d => Object.assign(d, dayInfo[d.date] || { bySubject: {}, first: null, last: null }));
  const yp = extra.ypDays || {};
  daily.forEach(d => { if (yp[d.date] && d.minutes) { d.first = yp[d.date].first; d.last = yp[d.date].last; } });   // 열품타 기준 시각이 있으면 그걸 사용
  blocks.forEach(b => {
    let t = Date.parse(b.start), left = b.minutes;
    while (left > 0) {
      const room = 60 - new Date(t).getUTCMinutes(), take = Math.min(room, left);
      hours[kstHour(t)] += take; left -= take; t += take * 60e3;
    }
  });
  const runsNoYp = runsByDay.filter(x => !ypDays_.has(x[0])).flatMap(x => x[1]);
  const longest = Math.max(ypLongest, ...runsNoYp.map(r => r.minutes));   // 열품타 최장 집중과 같게

  const wsum = Array(7).fill(0), wcnt = Array(7).fill(0);
  daily.forEach(d => { const i = WD.indexOf(d.weekday); wsum[i] += d.minutes; wcnt[i]++; });
  const weekday_avg = [...WD].map((w, i) => ({ weekday: w, minutes: wcnt[i] ? Math.round(wsum[i] / wcnt[i]) : 0 }));

  let streak = 0;
  for (let i = daily.length - 1; i >= 0; i--) {
    if (daily[i].minutes > 0) streak++;
    else if (i === daily.length - 1) continue;
    else break;
  }
  const total = daily.reduce((a, d) => a + d.minutes, 0), studied = daily.filter(d => d.minutes > 0).length;

  // 넓은 범위 일별 (달력·주간 목표·지난 기간 비교용)
  const wide = {};
  ((extra.wide || {}).daily || []).forEach(d => wide[String(d.date).slice(0, 10)] = d.study_minutes || 0);
  daily.forEach(d => { if (!(d.date in wide)) wide[d.date] = d.minutes; });
  const sumWide = (a, b) => { let t = 0; for (let d = a; d <= b; d = addDays(d, 1)) t += wide[d] || 0; return t; };

  // 1) 지난 기간 대비
  const prevEnd = addDays(startDay, -1), prevStart = addDays(startDay, -nDays);
  let compare = null;
  if (extra.prev) {
    const prevSub = {};
    (extra.prev.subjects || []).forEach(s => prevSub[s.subject || '기타'] = s.study_minutes || 0);
    const names = [...new Set([...subjects.map(s => s.subject), ...Object.keys(prevSub)])];
    compare = {
      prevStart, prevEnd,
      prevTotal: extra.prev.total_study_minutes != null ? extra.prev.total_study_minutes : sumWide(prevStart, prevEnd),
      subjects: names.map(n => ({ subject: n, now: (subjects.find(s => s.subject === n) || {}).minutes || 0, prev: prevSub[n] || 0 }))
        .sort((a, b) => b.now - a.now || b.prev - a.prev),
    };
  }

  // 2) 이번 주 (월요일부터)
  const weekStart = addDays(endDay, -WD.indexOf(wdOf(endDay)));
  const week = { start: weekStart, total: sumWide(weekStart, endDay), days: WD.indexOf(wdOf(endDay)) + 1 };

  week.subjects = {};
  daily.filter(x => x.date >= weekStart).forEach(x => Object.entries(x.bySubject).forEach(([k, v]) => week.subjects[k] = (week.subjects[k] || 0) + v));
  week.lastWeekSame = sumWide(addDays(weekStart, -7), addDays(endDay, -7));
  week.daily = daily.filter(x => x.date >= weekStart);
  week.recent14 = Math.round(sumWide(addDays(endDay, -13), endDay) / 14);

  // 쉬는 시간 (공부 블록 사이 빈 시간)
  const gh = Array(24).fill(0);
  gaps.forEach(g => gh[g.hour]++);
  const gapDays = new Set(gaps.map(g => g.date)).size;
  const rest = {
    count: gaps.length,
    total: gaps.reduce((a, g) => a + g.minutes, 0),
    long: gaps.filter(g => g.minutes >= 30).length,
    longest: gaps.slice().sort((a, b) => b.minutes - a.minutes)[0] || null,
    avg: gaps.length ? Math.round(gaps.reduce((a, g) => a + g.minutes, 0) / gaps.length) : 0,
    per_day: daily.filter(x => x.first != null).length ? Math.round(gaps.reduce((a, g) => a + g.minutes, 0) / daily.filter(x => x.first != null).length) : 0,
    hours: gh,
    sleep: { count: sleeps.length, total: sleeps.reduce((a, g) => a + g.minutes, 0), list: sleeps },   // 5시간 넘는 빈 시간 = 취침 (위 숫자엔 안 넣음)
  };

  // 5) 집중 패턴
  const studiedDays = daily.filter(d => d.first != null);
  const avg = a => a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : null;
  const focus = {
    sessions: runs.length,
    avg_session: avg(runs.map(b => b.minutes)),
    sessions_per_day: studiedDays.length ? Math.round(runs.length / studiedDays.length * 10) / 10 : 0,
    long_sessions: runs.filter(b => b.minutes >= 60).length,
    avg_first: avg(studiedDays.map(d => d.first)),
    avg_last: avg(studiedDays.map(d => d.last)),
    avg_span: avg(studiedDays.map(d => d.last - d.first)),
  };

  const rt = me.realtime || {}, tday = me.full_timeline_of_the_day || {};
  const tBlocks = cleanBlocks(tday.timeline), tsub = {};
  tBlocks.forEach(b => tsub[b.subject] = (tsub[b.subject] || 0) + b.minutes);
  if (rt.is_studying && rt.current_subject) {   // 진행 중인 공부 시간도 과목에 더함
    const rec = tBlocks.reduce((x, b) => x + b.minutes, 0), extra = (rt.study_minutes_so_far || 0) - rec;
    if (extra > 0) tsub[rt.current_subject] = (tsub[rt.current_subject] || 0) + extra;
  }
  const rk = me.ranking_individual || me.ranking || {};
  const rp = p => p && p.rank ? { rank: p.rank, total: p.total_users } : null;

  return {
    updated_at: new Date().toISOString(),
    premium_status: me.premium_status || trend.premium_status,
    nickname: (me.profile || {}).nickname,
    today: {
      date: tday.date || endDay,
      minutes: rt.study_minutes_so_far || tday.study_minutes || (me.study || {}).total_study_minutes || 0,
      is_studying: !!rt.is_studying, current_subject: rt.current_subject,
      usual_by_now: (rt.recent_paces || {}).average_minutes_at_this_time,
      longest_focus: tday.longest_focus_minutes || 0, blocks: tBlocks.map(b => ({ minutes: b.minutes })),
      subjects: Object.entries(tsub).map(([subject, minutes]) => ({ subject, minutes })).sort((a, b) => b.minutes - a.minutes),
      blocks: tBlocks,
    },
    period: {
      days: nDays, start: startDay, end: endDay, total,
      daily_avg: Math.round(total / nDays), studied_avg: studied ? Math.round(total / studied) : 0,
      days_studied: studied, streak, longest_focus: longest,
      best_day: total ? daily.reduce((a, b) => b.minutes > a.minutes ? b : a) : null,
      daily, subjects, hours, weekday_avg,
    },
    ranking: { overall: rp(rk.overall), category: rp(rk.category_ranking), category_name: rk.category },
    compare, week, focus, wide, rest, wideStart: (extra.wide || {}).start_date || null,
    profileSubjects: ((me.profile || {}).subjects || []).filter(x => !x.archived).map(x => x.name),
    todos: me.todos || null,
    groups: (me.groups || []).filter(g => g.group_id).map(g => ({ id: g.group_id, name: g.group_name, nick: g.my_nickname_in_group, members: g.member_count })),
    ddays: (me.d_days || []).filter(d => !d.is_past).map(d => ({ title: d.title, date: d.target_date, left: d.days_remaining })),
  };
}

// 한 번에 30일(+그 이전 기간)을 받아 두고, 7일/14일/30일은 여기서 잘라서 계산 → 탭을 바꿔도 다시 받지 않음
const MAXD = 30;
const HISTORY_START = '2026-10-01';   // 달력·추세용 기록은 이 날짜부터 받아 둠
let raw = null;   // { at, me, tls, wide, prev30, end, todos, groupsDemo }

async function fetchRaw() {
  if (DEMO) {
    const r = await (await fetch('demo.json')).json();
    demoGroups = r.groups || [];
    return {
      at: Date.now(), end: (r.full_timeline_today || {}).date || r.date_range.end,
      me: { profile: r.profile, realtime: r.realtime, full_timeline_of_the_day: r.full_timeline_today, study: r.study_summary,
        ranking: r.ranking, d_days: r.d_days, premium_status: r.premium_status, groups: (r.groups || []).map(g => g.group_info) },
      tls: r.timelines || {}, wide: r.wide_trend || {}, prev30: null, todos: r.todos, demo: true,
      ypDays: ypDaysFrom((r.groups || [])[0] && r.groups[0].detail),
    };
  }
  const key = getKey();
  if (!key) { const e = new Error('키 필요'); e.badKey = true; throw e; }
  // 오늘 날짜는 열품타가 알려 주는 날짜를 그대로 씀 (오전 5시 기준)
  const me = await tool(key, 'me_all', {});
  const end = (me.full_timeline_of_the_day || {}).date || (me.study || {}).start_date || studyToday();
  const start = addDays(end, -(MAXD - 1));
  const prevStart = addDays(start, -MAXD), prevEnd = addDays(start, -1);
  const wideStart = [prevStart, end.slice(0, 8) + '01', HISTORY_START].sort()[0];   // 10월 1일부터 항상 함께 받음
  const gid = ((me.groups || []).find(g => g.group_id) || {}).group_id;
  const pmFirst = addDays(end.slice(0, 8) + '01', -1).slice(0, 8) + '01';   // 지난달 1일: 이번 달 회고에서 과목끼리 비교하려고 함께 받음
  const [tls, wide, prev30, meRange, grp, old] = await Promise.all([
    tool(key, 'study_full_timelines', { start_date: start, end_date: end }),
    tool(key, 'study_trend', { start_date: wideStart, end_date: end }),
    tool(key, 'study_trend', { start_date: prevStart, end_date: prevEnd }),
    tool(key, 'me_all', { start_date: start, end_date: end }).catch(() => ({})),   // 30일치 할 일
    gid ? tool(key, 'groups_all', { group_id: gid, start_date: start, end_date: end }).catch(() => null) : null,   // 열품타 기준 시작·종료 시각
    pmFirst < start ? tool(key, 'study_full_timelines', { start_date: pmFirst, end_date: addDays(start, -1) }).catch(() => null) : null,
  ]);
  return { at: Date.now(), end, me, tls, wide, prev30, todos: meRange.todos || null, ypDays: ypDaysFrom(grp), old: old && old.days ? { days: old.days.map(x => ({ date: x.date, sub: subjMinutes(x) })) } : null };
}
// 하루 타임라인 → 과목별 분 (오래된 날은 과목 합계만 저장해 폰 저장 공간을 아낌)
function subjMinutes(day) { return daySubj(day); }

// 열품타가 기록한 그날의 시작·종료 시각 ("12:27", "00:49") → 오전 5시 기준 분
function ypDaysFrom(grp) {
  const me = grp && (grp.members || []).find(m => m.is_me), out = {};
  if (!me) return out;
  const toMin = t => { if (!t) return null; const [h, m] = t.split(':').map(Number); let v = h * 60 + m - DAY_START * 60; if (v < 0) v += 1440; return v; };
  (me.daily || []).forEach(x => { const s = toMin(x.started_at); let e = toMin(x.stopped_at); if (e != null && s != null && e < s) e += 1440;   // 새벽 5시 정각에 끝나면 0분이 되므로 하루 끝(1440)으로
    if (s != null && e != null) out[String(x.date).slice(0, 10)] = { first: s, last: e }; });
  return out;
}

function subjectsFrom(dayList) {
  const m = {}, dcount = {};
  dayList.forEach(day => {
    Object.entries(daySubj(day)).forEach(([k, v]) => { m[k] = (m[k] || 0) + v; dcount[k] = (dcount[k] || 0) + 1; });
  });
  return Object.keys(m).map(k => ({ subject: k, study_minutes: m[k], days_studied: dcount[k] }));
}

function statsFor(nDays) {
  const r = raw, end = r.end, start = addDays(end, -(nDays - 1));
  const prevStart = addDays(start, -nDays), prevEnd = addDays(start, -1);
  const allDays = r.tls.days || [];
  const inRange = (d, a, b) => d >= a && d <= b;
  const tdays = allDays.filter(d => inRange(d.date, start, end));
  const wideDaily = (r.wide.daily || []);
  const trend = {
    daily: wideDaily.filter(d => inRange(String(d.date).slice(0, 10), start, end)),
    subjects: subjectsFrom(tdays),
  };
  let prev = null;
  const prevTotal = wideDaily.filter(d => inRange(String(d.date).slice(0, 10), prevStart, prevEnd)).reduce((a, d) => a + (d.study_minutes || 0), 0);
  if (nDays < MAXD) prev = { subjects: subjectsFrom(allDays.filter(d => inRange(d.date, prevStart, prevEnd))), total_study_minutes: prevTotal };
  else if (r.prev30) prev = { subjects: r.prev30.subjects || [], total_study_minutes: r.prev30.total_study_minutes };
  if (r.demo && nDays >= MAXD) prev = null;   // 데모 파일엔 이전 30일 과목 기록이 없음
  const me = Object.assign({}, r.me, { todos: r.todos });
  const st = buildStats(me, trend, { days: tdays }, nDays, end, { prev, wide: r.wide, ypDays: r.ypDays || {} });
  st.updated_at = new Date(r.at).toISOString();
  if (r.demo) st.demo = true;
  st.habits = analyzeHabits(allDays, r.ypDays || {});
  // 30일보다 오래된 날(지난달 초)은 과목 합계만: 이번 달 회고·연속일 계산에 씀
  ((r.old && r.old.days) || []).forEach(x => { if (!st.habits.byDay[x.date]) st.habits.byDay[x.date] = x.sub; });
  return st;
}

// 달력: 다른 달은 필요할 때만 받아옴
const monthCache = {};
const monthPending = {};
function fetchMonth(ym) {
  if (monthCache[ym]) return Promise.resolve(monthCache[ym]);
  return monthPending[ym] || (monthPending[ym] = fetchMonthNow(ym).finally(() => delete monthPending[ym]));
}
async function fetchMonthNow(ym) {
  if (DEMO) return {};
  const first = ym + '-01', last = addDays(addDays(first, 32).slice(0, 8) + '01', -1);
  const t = await tool(getKey(), 'study_trend', { start_date: first, end_date: last < studyToday() ? last : studyToday() });
  const m = {};
  (t.daily || []).forEach(d => m[String(d.date).slice(0, 10)] = d.study_minutes || 0);
  return (monthCache[ym] = m);
}

// 6) 그룹: 화면을 먼저 그리고 나중에 받아옴 (5분 캐시)
let demoGroups = null, groupCache = { at: 0, list: null };
async function loadGroups(d) {
  const body = $('groupBody');
  if (!d.groups.length) { body.innerHTML = '<div class="empty">가입한 그룹이 없어요.</div>'; if (typeof renderRival === 'function') renderRival(null, d); return; }
  try {
    let list;
    if (DEMO) list = demoGroups.map(g => g.detail);
    else if (groupCache.list && Date.now() - groupCache.at < 300e3) list = groupCache.list;
    else {
      const end = studyToday(), ws = addDays(end, -WD.indexOf(wdOf(end)));
      list = await Promise.all(d.groups.map(g => tool(getKey(), 'groups_all', { group_id: g.id, start_date: ws, end_date: end }).catch(() => null)));
      groupCache = { at: Date.now(), list };
    }
    body.innerHTML = list.map((g, i) => g && renderGroup(g, d.groups[i], d)).filter(Boolean).join('') || '<div class="empty">그룹 정보를 못 받아왔어요.</div>';
    if (typeof renderRival === 'function') renderRival(list, d);
  } catch (e) {
    body.innerHTML = '<div class="empty">그룹 정보를 못 받아왔어요.</div>';
    if (typeof renderRival === 'function') renderRival(null, d);
  }
}

function renderGroup(g, info, d) {
  // 내 시간은 개인 기록(이번 주 합계)으로, 다른 사람은 그룹 기록으로 비교해 순위를 다시 계산
  const all = g.members || [];
  if (!all.some(m => m.is_me)) return '';
  const mine = d.week.total;
  const others = all.filter(m => !m.is_me).map(m => ({ name: m.name, min: m.total_study_minutes || 0 }));
  const rank = others.filter(m => m.min > mine).length + 1;
  const above = others.filter(m => m.min > mine).sort((a, b) => a.min - b.min)[0];
  const topMin = Math.max(mine, ...others.map(m => m.min));
  const avgAll = Math.round((others.reduce((a, m) => a + m.min, 0) + mine) / all.length);
  const pct = v => `${Math.round((v || 0) / Math.max(1, topMin) * 100)}%`;
  return `<div class="grp">
    <div class="g-name">${esc(g.group_name || info.name)}</div>
    <div class="g-sub">${all.length}명 중 <b style="color:var(--ink)">${rank}위</b></div>
    <div class="g-track"><i style="width:${pct(mine)}"></i></div>
    <div class="g-line"><span>나 ${hm(mine)}</span><span>1위 ${hm(topMin)}</span></div>
    ${(() => { const by = d.autoQuiz || {}, ws = d.week && d.week.start; const m = ws ? Object.entries(by).filter(([k]) => k >= ws).reduce((t, [, o]) => t + o.minutes, 0) : 0;
      return m ? `<div class="g-line g-app" style="color:var(--mute);margin-top:2px"><span>⏱ 내 시간에 앱 기록 ${hm(m)} 포함 · 열품타 그룹엔 안 올라가요</span></div>` : ''; })()}
    <div class="g-line" style="color:var(--mute);margin-top:2px"><span>그룹 평균 ${hm(avgAll)}</span><span>${rank === 1 ? '내가 1위예요!' : above ? `한 단계 위까지 ${hm(above.min - mine)}` : ''}</span></div>
  </div>`;
}
const esc = t => String(t || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

