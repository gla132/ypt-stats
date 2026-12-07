// 앱 계산 숫자 ↔ 열품타 기록 대조 (node tools/check_numbers.js <폴더>)
// 폴더에 열품타 MCP 응답을 그대로 저장해 둔다(진짜 기록이니 저장소에 넣지 말 것):
//   trend.json      study_trend(시작일~끝일)
//   timelines.json  study_full_timelines(같은 기간)
//   me.json         me_all({})            (오늘 숫자)
//   group.json      groups_all(첫 그룹, 같은 기간)  (없어도 됨: 시작·종료 시각만 건너뜀)
// 앱의 진짜 계산 코드(js/ypt-api.js, js/timetable.js)를 그대로 돌려서 숫자를 비교하고,
// 틀린 곳이 있으면 목록을 찍고 1로 끝난다.
const fs = require('fs'), path = require('path'), vm = require('vm');
const dir = process.argv[2];
if (!dir) { console.error('사용법: node tools/check_numbers.js <폴더>'); process.exit(2); }
const rd = f => { const p = path.join(dir, f); return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : null; };
const trend = rd('trend.json'), tls = rd('timelines.json'), me = rd('me.json') || {}, grp = rd('group.json');
if (!trend || !tls) { console.error('trend.json, timelines.json 이 필요해요'); process.exit(2); }

const store = {};
const ctx = {
  console, URLSearchParams, Date, Math, JSON, Promise,
  location: { search: '' },
  document: { querySelectorAll: () => [], getElementById: () => null, addEventListener() {} },
  window: { addEventListener() {} }, addEventListener() {}, SET: {},
  localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => store[k] = String(v), removeItem: k => delete store[k] },
  fetch: () => { throw new Error('대조 중엔 인터넷을 쓰지 않아요'); },
};
vm.createContext(ctx);
const root = path.join(__dirname, '..');
for (const f of ['js/ypt-api.js', 'js/timetable.js']) vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx, { filename: f });

const days = tls.days || [];
const end = days.length ? days[days.length - 1].date : trend.end_date;
const n = days.length;
vm.runInContext(`raw = ${JSON.stringify({ at: Date.now(), end, me, tls, wide: trend, prev30: null, todos: null })};
  raw.ypDays = ypDaysFrom(${JSON.stringify(grp)});
  var __st = statsFor(${n});`, ctx);
const st = vm.runInContext('__st', ctx);

const bad = [], ok = [], note = [];
const check = (what, app, ypt) => (app === ypt ? ok : bad).push(`${what}: 앱 ${app} / 열품타 ${ypt}`);
// 기간 합계는 열품타가 초 단위로 더한 뒤 반올림해서, 날짜별 숫자를 더한 값과 1분 차이 날 수 있음 → 1분은 참고로만
const near = (what, app, ypt) => Math.abs(app - ypt) <= 1 ? (app === ypt ? ok : note).push(`${what}: 앱 ${app} / 열품타 ${ypt} (열품타 반올림 차이)`) : check(what, app, ypt);
const day10 = d => String(d).slice(0, 10);
const hhmm = m => m == null ? '-' : `${String(Math.floor(((m + 300) % 1440) / 60)).padStart(2, '0')}:${String((m + 300) % 60).padStart(2, '0')}`;

// 1) 하루 공부 시간
const ypDaily = {}; (trend.daily || []).forEach(d => ypDaily[day10(d.date)] = d.study_minutes || 0);
st.period.daily.forEach(d => check(`${d.date} 하루 공부`, d.minutes, ypDaily[d.date] || 0));
// 2) 기간 합계
near(`${st.period.start}~${st.period.end} 합계`, st.period.total, trend.total_study_minutes);
// 3) 기간 과목별
const ypSub = {}; (trend.subjects || []).forEach(s => ypSub[s.subject] = s.study_minutes);
new Set([...Object.keys(ypSub), ...st.period.subjects.map(s => s.subject)]).forEach(k =>
  near(`기간 과목 ${k}`, (st.period.subjects.find(s => s.subject === k) || {}).minutes || 0, ypSub[k] || 0));
// 4) 날짜별 과목 (열품타가 날짜별 과목을 준 날만)
days.forEach(d => {
  const ys = (d.subjects || []).filter(s => s.study_minutes > 0);
  if (!ys.length) return;
  const app = (st.period.daily.find(x => x.date === d.date) || {}).bySubject || {}, hab = (st.habits.byDay || {})[d.date] || {};
  ys.forEach(s => { check(`${d.date} ${s.subject}`, app[s.subject] || 0, s.study_minutes); check(`${d.date} ${s.subject}(달력·연속일)`, hab[s.subject] || 0, s.study_minutes); });
});
// 5) 시작·종료 시각 (그룹 기록 = 열품타 화면 기준)
const g = grp && (grp.members || []).find(m => m.is_me);
if (g) (g.daily || []).forEach(x => {
  const d = st.period.daily.find(y => y.date === day10(x.date));
  if (!d || !d.minutes || !x.started_at) return;
  check(`${d.date} 시작`, hhmm(d.first), x.started_at); check(`${d.date} 종료`, hhmm(d.last), x.stopped_at);
});
// 6) 가장 긴 집중
check('기간 최장 집중', st.period.longest_focus, Math.max(0, ...days.map(d => d.longest_focus_minutes || 0)));
// 7) 오늘
const td = me.full_timeline_of_the_day || {};
if (td.date === end) {
  check('오늘 공부', st.today.minutes, (me.realtime || {}).study_minutes_so_far || td.study_minutes || 0);
  check('오늘 최장 집중', st.today.longest_focus, td.longest_focus_minutes || 0);
}
// 8) 이번 주(월요일부터)
check('이번 주 합계', st.week.total, Object.keys(ypDaily).filter(k => k >= st.week.start && k <= end).reduce((a, k) => a + ypDaily[k], 0));

console.log(`맞음 ${ok.length}개, 틀림 ${bad.length}개, 1분 반올림 차이 ${note.length}개`);
note.forEach(x => console.log('  · ' + x));
bad.forEach(x => console.log('  ✗ ' + x));
if (process.argv.includes('-v')) ok.forEach(x => console.log('  ✓ ' + x));
process.exit(bad.length ? 1 : 0);
