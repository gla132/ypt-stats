// 🔗 저절로 된 일 (2026-12-21 Yoon 고름: 홈 카드 B안 + 22·23·24·26·28)
// 설정에서 켜고 끄지 않고 앱이 알아서 함. 한 일은 홈 '🔗 저절로 된 일' 카드에만 보이고 거기서 되돌림.
// - 24 퀴즈 단원 통과 → 오늘 할 일의 그 단원 퀴즈 줄 체크 + 다음 단원 한 세트를 오늘 할 일에
// - 26 컨디션 '😫 힘듦' → 그날 목표·시간표를 가벼운 계획으로 (컨디션을 바꾸면 저절로 원래대로)
// - 28 교재·강의가 2일치 넘게 밀리면 마감은 그대로 두고 남은 날에 하루 분량을 다시 나눔
// - 22 열품타 하루 합계와 과목 합(또는 최장 집중)이 다르면 ⚠️ 한 줄
// - 23 앱 오류(auto-err.js가 모음) 'N개 · 복사'
// 화면 위치에 묶이지 않게 저장 키만 봄: yp-plan, yp-books(plan), yp-lec(per), yp-mood, gq2-state*, SET.lightDay
// 저장: yp-auto-log [{id, day, k, t 글, tag, u 되돌릴 값, x 되돌림}] 14일 · yp-auto-st {qz, lec, skip, mood, ack}
const AU_LOG = 'yp-auto-log', AU_ST = 'yp-auto-st';
const auLog = () => xGet(AU_LOG, []), auSt = () => Object.assign({ qz: null, lec: {}, skip: {}, mood: null, ack: '' }, xGet(AU_ST, {}));
function auAdd(L, day, k, t, tag, u) {
  L.push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), day, k, t, tag, u });
}
function auSave(L, S) {
  const last = L.reduce((a, x) => x.day > a ? x.day : a, ''), cut = addDays(last && last < studyToday() ? last : studyToday(), -14);   // 예시 데이터(옛 날짜)에서도 지우지 않게
  xSet(AU_LOG, L.filter(x => x.day >= cut).slice(-80));
  Object.keys(S.skip).forEach(k => { if (S.skip[k] < cut) delete S.skip[k]; });
  xSet(AU_ST, S);
}

// ---- 24) 퀴즈 단원 통과
const AU_QZ = [
  { st: 'gq2-state', cat: '문법', ids: [...Array(21)].map((_, i) => 'U' + i), nm: id => (typeof QZ_GICHUL !== 'undefined' && QZ_GICHUL[id] ? QZ_GICHUL[id][0] : '') },
  { st: 'gq2-state-cat-logic', cat: '논리', ids: [...Array(8)].map((_, i) => 'L' + (i + 1)), nm: () => '' },
  { st: 'gq2-state-cat-reading', cat: '독해', ids: [...Array(8)].map((_, i) => 'R' + (i + 1)), nm: () => '' },
];
const auPassed = st => { const p = (xGet(st, {}) || {}).progress || {}; return Object.keys(p).filter(id => p[id] && p[id].passed); };
const auHasUnit = (title, id) => new RegExp(`(^|[^A-Za-z0-9])${id}(?![0-9])`).test(title || '');
function auQuiz(d, L, S) {
  const end = d.period.end, now = {};
  AU_QZ.forEach(B => { now[B.st] = auPassed(B.st); });
  if (!S.qz) { S.qz = now; return false; }   // 처음엔 지금 상태만 기억 (예전에 통과한 단원으로 할 일을 건드리지 않음)
  let ch = false;
  const P = myPlan();
  AU_QZ.forEach(B => {
    const seen = new Set(S.qz[B.st] || []), fresh = now[B.st].filter(id => !seen.has(id));
    fresh.forEach(id => {
      // 오늘 할 일 중 그 단원 퀴즈 줄 체크 (기출 TEST처럼 책으로 푸는 건 안 건드림)
      (P[end] || []).forEach(x => {
        if (x.done || !/퀴즈|학습기|세트/.test(x.title) || /TEST/i.test(x.title)) return;
        const nm = B.nm(id);
        if (!(auHasUnit(x.title, id) || (nm && x.title.includes(nm) && x.title.includes(B.cat)))) return;
        x.done = true; ch = true;
        auAdd(L, end, 'qzc', x.title, '퀴즈 통과로 체크', { day: end, title: x.title });
      });
      // 다음 단원(아직 통과 안 한 첫 단원) 한 세트를 오늘 할 일에
      const i = B.ids.indexOf(id), nx = B.ids.slice(i + 1).find(u => !now[B.st].includes(u));
      if (i < 0 || !nx) return;
      const there = [end, addDays(end, 1)].some(day => (P[day] || []).some(x => auHasUnit(x.title, nx) && /퀴즈|학습기|세트/.test(x.title)));
      if (there) return;
      const title = `영어 학습기 · ${B.cat} ${nx}${B.nm(nx) ? ' ' + B.nm(nx) : ''} 한 세트`;
      P[end] = P[end] || []; P[end].push({ title, subject: B.cat, done: false, auto: 'qz' }); ch = true;
      auAdd(L, end, 'qza', title, `${id} 통과 → 다음 단원`, { day: end, title });
    });
  });
  S.qz = now;
  if (ch) savePlan(P);
  return ch;
}

// ---- 26) 컨디션 힘듦 → 가벼운 계획
function auMood(d, L, S) {
  const end = d.period.end, m = ((typeof moods === 'function' ? moods() : {})[end] || {}).m;
  const mine = L.find(x => x.k === 'mood' && x.day === end && !x.x);
  if (m !== 1) {   // 컨디션을 바꾸면 앱이 낮춘 목표를 저절로 원래대로
    if (mine && SET.lightDay === end) { saveSet(mine.u.prev); mine.x = 1; return true; }
    return false;
  }
  if (SET.lightDay === end || S.skip['mood'] === end || mine) return false;
  const g = dayGoal(d, end); if (!g) return false;   // 쉬는 날
  const sl = typeof slumpFor === 'function' ? slumpFor(d) : null;
  const light = Math.min(g, sl ? sl.light : Math.max(60, Math.round(g * 0.6 / 10) * 10));
  if (light >= g) return false;
  const prev = { lightDay: SET.lightDay || '', lightGoal: SET.lightGoal || 0 };
  saveSet({ lightDay: end, lightGoal: light });
  auAdd(L, end, 'mood', `오늘 목표 ${hm(g)} → ${hm(light)}`, '컨디션 😫', { prev });
  return true;
}

// ---- 28) 교재·강의 밀림 → 남은 날에 다시 나누기
function auBooks(d, L, S) {
  if (typeof bookBehind !== 'function' || typeof bkReplan !== 'function') return false;
  const end = d.period.end, B = books(); let ch = false;
  B.forEach(b => {
    if (S.skip['b:' + b.id] === end) return;
    const Lg = bookBehind(d, b);
    if (!Lg || !Lg.per2) return;   // 마감이 이미 지난 교재는 직접 고르게 (진도표 알림 그대로)
    const old = JSON.parse(JSON.stringify(b.plan));
    bkReplan(b, end); ch = true;
    auAdd(L, end, 'book', `${b.name} 하루 ${unitN(b.unit, Lg.base)} → ${unitN(b.unit, Lg.per2)}`, `${Lg.lag}일치 밀림 · 마감 ${xMd(b.due)} 그대로`, { id: b.id, plan: old });
  });
  if (ch) saveBooks(B);
  return ch;
}
function auLecDue(from, need) { let x = from, c = isRest(from) ? 0 : 1; while (c < need && c < 400) { x = addDays(x, 1); if (!isRest(x)) c++; } return x; }
function auLec(d, L, S) {
  if (typeof LEC_DATA === 'undefined' || typeof studyDays !== 'function') return false;
  const end = d.period.end, Lc = Object.assign({ on: [], done: {}, per: {}, log: [] }, xGet('yp-lec', {})), C = LEC_DATA.C;
  let ch = false, chS = false;
  (Lc.on || []).forEach(k => {
    const c = C[k]; if (!c) return;
    const tot = c.rows.length, done = Lc.done[k] || 0, per = Lc.per[k] || 1;
    const tn = (Lc.log || []).filter(l => l.date === end && l.k === k).reduce((a, l) => a + l.n, 0), before = done - tn;
    let b = S.lec[k];
    // 기준(언제부터 하루 몇 강, 언제 끝)이 없거나 직접 하루 강 수를 바꿨으면 오늘부터 다시 잡음
    if (!b || b.per !== per || before < b.d0) { S.lec[k] = { from: end, d0: before, per, due: auLecDue(end, Math.ceil((tot - before) / per)) }; chS = true; return; }
    if (done >= tot || b.from >= end || S.skip['l:' + k] === end) return;
    const expect = Math.min(tot, b.d0 + per * studyDays(b.from, addDays(end, -1))), lag = (expect - before) / per;
    if (lag <= 2) return;
    const dl = b.due >= end ? studyDays(end, b.due) : 0;
    if (!dl) { S.lec[k] = null; chS = true; return; }   // 예정한 날이 지났으면 기준만 다시
    const per2 = Math.min(4, Math.ceil((tot - before) / dl));
    if (per2 <= per) return;
    const oldB = Object.assign({}, b);
    Lc.per[k] = per2; S.lec[k] = { from: end, d0: before, per: per2, due: b.due }; ch = true;
    auAdd(L, end, 'lec', `${c.prof} ${c.name.split(' : ')[0]} 하루 ${per}강 → ${per2}강`, `${Math.floor(lag)}일치 밀림 · ${xMd(b.due)}쯤 끝 그대로`, { k, per, base: oldB });
  });
  if (ch) xSet('yp-lec', Lc);
  return ch || chS;
}

// 다른 파일(feat-link.js)이 덧붙이는 자동 동작: AU_MORE = 돌릴 함수, AU_UNDO = 종류별 되돌리기
const AU_MORE = [], AU_UNDO = {};

// ---- 되돌리기
function auUndo(id) {
  const L = auLog(), S = auSt(), x = L.find(y => y.id === id); if (!x || x.x) return;
  const P = myPlan();
  if (x.k === 'qzc') { const y = (P[x.u.day] || []).find(z => z.title === x.u.title); if (y) { y.done = false; savePlan(P); } }
  else if (x.k === 'qza') { if (P[x.u.day]) { P[x.u.day] = P[x.u.day].filter(z => !(z.title === x.u.title && !z.done)); if (!P[x.u.day].length) delete P[x.u.day]; savePlan(P); } }
  else if (x.k === 'mood') { saveSet(x.u.prev); S.skip['mood'] = x.day; }
  else if (x.k === 'book') { const B = books(), b = B.find(z => z.id === x.u.id); if (b) { b.plan = x.u.plan; saveBooks(B); } S.skip['b:' + x.u.id] = x.day; }
  else if (x.k === 'lec') { const Lc = xGet('yp-lec', {}); if (Lc.per) { Lc.per[x.u.k] = x.u.per; xSet('yp-lec', Lc); } S.lec[x.u.k] = x.u.base; S.skip['l:' + x.u.k] = x.day; }
  else if (AU_UNDO[x.k]) AU_UNDO[x.k](x, S);
  x.x = 1; auSave(L, S);
  if (data) render(data);
}

// ---- 22) 숫자 스스로 점검: 지난 7일(오늘 빼고) 열품타 하루 합계 vs 과목 합 · 최장 집중
function auNumCheck() {
  const r = typeof raw !== 'undefined' && raw; if (!r || r.demo || !r.tls || !r.wide) return [];
  const tot = {}; (r.wide.daily || []).forEach(x => { tot[String(x.date).slice(0, 10)] = x.study_minutes || 0; });
  const out = [];
  (r.tls.days || []).forEach(day => {
    if (!day || day.date >= r.end || day.date < addDays(r.end, -7)) return;
    const sub = Object.values(daySubj(day)).reduce((a, b) => a + b, 0), t = tot[day.date];
    if (t != null && (sub || t) && Math.abs(t - sub) > 2) out.push({ day: day.date, what: '하루 합계', la: '하루 합계', lb: '과목 합', a: t, b: sub });
    const runs = focusRuns(cleanBlocks(day.timeline)), mx = runs.reduce((a, x) => Math.max(a, x.minutes), 0), yl = day.longest_focus_minutes || 0;
    if (yl && mx - yl > 2) out.push({ day: day.date, what: '최장 집중', la: '열품타 최장 집중', lb: '앱 계산', a: yl, b: mx });
  });
  return out;
}
const auNumSig = N => N.map(x => `${x.day}:${x.what}:${x.a}:${x.b}`).join('|');

// ---- 카드
const AU_KIND = { qzc: '✏️', qza: '➡️', mood: '🌱', book: '📚', lec: '📺' };
function auErrs() { const w = Date.now() - 7 * 864e5; return xGet('yp-err', []).filter(e => e && e.t >= w); }
async function auCopy(btn, text) {
  try { await navigator.clipboard.writeText(text); btn.textContent = '복사됨 ✓'; } catch { prompt('아래 내용을 복사하세요', text); }
}
function auRender(d) {
  let box = $('secAuto');
  if (!box) {
    const hc = $('homeCard'); if (!hc) return;
    hc.insertAdjacentHTML('afterend', '<section class="card au-card" id="secAuto" hidden><h2>🔗 저절로 된 일 <small id="auCount"></small></h2><div id="auBody"></div></section>');
    box = $('secAuto');
  }
  const end = d.period.end, L = auLog().filter(x => x.day === end && !x.x), S = auSt();
  const N = auNumCheck(), sig = auNumSig(N), E = auErrs();
  const rows = L.map(x => `<div class="au-row"><span class="au-i">${AU_KIND[x.k] || '🔗'}</span><div class="au-t">${esc(x.t)}<small>${esc(x.tag || '')}</small></div><button class="btn au-b" data-auu="${x.id}">${x.k === 'qza' ? '빼기' : '되돌리기'}</button></div>`);
  if (N.length && sig !== S.ack) rows.push(`<div class="au-row warn"><span class="au-i">⚠️</span><div class="au-t">열품타 숫자가 서로 안 맞아요<small>${N.slice(0, 2).map(x => `${xMd(x.day)} ${x.la} ${hm(x.a)} · ${x.lb} ${hm(x.b)}`).join(' / ')}${N.length > 2 ? ` 외 ${N.length - 2}개` : ''}</small></div><span class="au-bs"><button class="btn au-b" data-aunum="copy">복사</button><button class="btn au-b" data-aunum="ok">확인</button></span></div>`);
  if (E.length) rows.push(`<div class="au-row warn"><span class="au-i">🐞</span><div class="au-t">앱 오류 ${E.length}개<small>최근 ${new Date(E[0].t).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })} · ${esc(E[0].m.slice(0, 40))}</small></div><span class="au-bs"><button class="btn au-b" data-auerr="copy">복사</button><button class="btn au-b" data-auerr="clear">지우기</button></span></div>`);
  box.hidden = !rows.length;
  if (!rows.length) return;
  $('auCount').textContent = L.length ? `오늘 ${L.length}개` : '';
  $('auBody').innerHTML = rows.join('');
  box.querySelectorAll('[data-auu]').forEach(b => b.onclick = () => auUndo(b.dataset.auu));
  box.querySelectorAll('[data-aunum]').forEach(b => b.onclick = () => {
    if (b.dataset.aunum === 'ok') { const S2 = auSt(); S2.ack = sig; xSet(AU_ST, S2); auRender(d); return; }
    auCopy(b, `[열품타 숫자 안 맞음] 앱 ${location.href.split('#')[0]}\n` + N.map(x => `${x.day} ${x.la} ${x.a}분 · ${x.lb} ${x.b}분`).join('\n'));
  });
  box.querySelectorAll('[data-auerr]').forEach(b => b.onclick = () => {
    if (b.dataset.auerr === 'clear') { localStorage.removeItem('yp-err'); auRender(d); return; }
    const v = ((document.querySelector('script[src*="app.js"]') || {}).src || '').split('v=')[1] || '';
    auCopy(b, `[앱 오류 ${E.length}개] 판 ${v} · ${navigator.userAgent}\n` + E.map(e => `${new Date(e.t).toISOString()} ×${e.n} ${e.h || '#'} ${e.src} — ${e.m}`).join('\n'));
  });
}

// ---- 돌리기: 그릴 때마다 확인하고, 바뀐 게 있으면 한 번만 다시 그림
let auBusy = false;
function auRun(d) {
  if (auBusy || !d || !d.period || d.demo) return false;
  auBusy = true;
  try {
    const L = auLog(), S = auSt(); let ch = false;
    [auQuiz, auMood, auBooks, auLec, ...AU_MORE].forEach(f => { try { ch = f(d, L, S) || ch; } catch (e) { console.warn(e); } });
    auSave(L, S);
    return ch;
  } finally { auBusy = false; }
}
if (typeof render === 'function') {
  const auRender0 = render;
  render = function (d) {
    const r = auRender0.apply(this, arguments);
    if (!auBusy && auRun(d)) { auBusy = true; try { auRender0.call(this, d); } finally { auBusy = false; } }
    try { auRender(d); } catch (e) { console.warn(e); }
    return r;
  };
}
// 퀴즈(같은 폰의 iframe·다른 창)에서 단원을 통과하면 바로 반영
window.addEventListener('storage', e => { if (e.key && e.key.startsWith('gq2-state') && data) render(data); });
