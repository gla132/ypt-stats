// ⏱️ 퀴즈 푼 시간 → 순공에 자동으로 (Yoon 요청 2026-12-20: 열품타 타이머를 안 켜도 되게)
// - 영어 학습기(#quizFrame)·수학 공식 노트(#mnFrame)·📐 공식 카드(#secMathq)를 누르거나 넘기면 '푸는 중'으로 봄
// - 마지막으로 만진 뒤 3분(AT_IDLE)이 지나거나 앱을 내리면 거기서 끊음 → 화면만 켜 두고 딴짓한 시간은 안 들어감
// - 기록 키 yp-auto: [{s, e, sub, src}] (ms, 과목 이름) — 이 폰에만 저장, 백업(yp-)에 같이 들어감
// - 통계는 statsFor를 감싸서 열품타 기록(raw)에 '퀴즈 블록'을 더한 사본으로 계산. 열품타 타이머와 겹친 시간은 빼서 두 번 세지 않음
// - 끄기: yp-auto-off = '1' (퀴즈 아래 한 줄에서 켜고 끔)
const AT_KEY = 'yp-auto', AT_OFF = 'yp-auto-off', AT_IDLE = 3 * 60e3, AT_TAIL = 30e3, AT_KEEP_DAYS = 120;
const AT_SRC = { tm: '공부 타이머', en: '영어 학습기', ma: '수학 공식 노트', mc: '수학 공식 카드', id: '숙어 카드', vt: '단어 회독 테스트', vc: '어휘 낱말카드', rd: '독해 연습' };
let atCur = null;   // 지금 이어지는 한 덩어리 {s, e, sub, src} (yp-auto 마지막 칸과 같은 것)

function atOn() { return localStorage.getItem(AT_OFF) !== '1'; }
function atList() { try { return JSON.parse(localStorage.getItem(AT_KEY)) || []; } catch { return []; } }
function atSave(list) {
  const cut = Date.now() - AT_KEEP_DAYS * 86400e3;
  try { localStorage.setItem(AT_KEY, JSON.stringify(list.filter(x => x && x.e > cut))); } catch {}
}
// 열품타에 있는 내 과목 이름 중 맞는 것을 고름 (없으면 첫 후보)
function atPick(cands) {
  const mine = (((raw && raw.me && raw.me.profile) || {}).subjects || []).filter(x => !x.archived).map(x => x.name);
  return cands.find(c => mine.includes(c)) || cands[0];
}
// 영어 학습기는 지금 보고 있는 칸(문법·논리·독해·어휘·숙어)으로 과목을 정함
function atSubject(src) {
  if (src === 'id') return atPick(['숙어', '단어', '어휘']);
  if (src === 'vc') return atPick(['단어', '어휘', '숙어']);
  if (src === 'rd') return atPick(['독해']);
  if (src !== 'en') return atPick(['수학']);
  let cat = '문법';
  try {
    const doc = document.getElementById('quizFrame').contentDocument;
    const b = doc && doc.querySelector('#cats [aria-selected="true"]');
    if (b) cat = b.textContent.trim();
  } catch {}
  if (cat === '논리') return atPick(['논리', '독해']);
  if (cat === '독해') return atPick(['독해']);
  if (cat === '어휘·숙어') return atPick(['단어', '어휘', '숙어']);
  return atPick(['문법']);
}

// 만질 때마다: 3분 안이면 이어 붙이고, 아니면(또는 과목이 바뀌면) 새 덩어리
function atTouch(src) {
  if (!atOn() || document.visibilityState === 'hidden') return;
  const now = Date.now(), sub = atSubject(src), list = atList(), last = list[list.length - 1];
  const mine = atCur && last && last.s === atCur.s;
  // 낱말카드·독해 연습은 '어디서 쟀나'에 따로 보이게 덩어리를 나눔
  const same = mine && last.sub === sub && (last.src === src || ![src, last.src].some(x => x === 'vc' || x === 'rd'));
  if (same && now - (last.e - AT_TAIL) <= AT_IDLE) { last.e = now + AT_TAIL; atCur = last; }
  else {
    if (mine) last.e = Math.min(last.e, now);   // 과목이 바뀌면 앞 덩어리는 여기까지
    atCur = { s: now, e: now + AT_TAIL, sub, src };
    list.push(atCur);
  }
  atSave(list);
  atDirty();
}
// 앱을 내리면 지금 덩어리는 끝 (다시 열면 새로 시작)
function atClose() {
  if (!atCur) return;
  const list = atList(), last = list[list.length - 1];
  if (last && last.s === atCur.s) { last.e = Math.min(last.e, Date.now()); atSave(list); }
  atCur = null; atDirty();
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') atClose(); });

// 만짐 감지: 같은 주소의 iframe이라 안쪽 문서에 바로 귀를 댐. 퀴즈 화면이 다시 열려도 load 때마다 다시 붙임
const AT_EVENTS = ['pointerdown', 'keydown', 'wheel', 'touchmove', 'input'];
function atHook(frameId, src) {
  const f = document.getElementById(frameId);
  if (!f || f.dataset.atHook) return !!f;
  f.dataset.atHook = '1';
  const attach = () => {
    try {
      const doc = f.contentDocument;
      if (!doc || doc.__atHooked) return;
      doc.__atHooked = true;
      let lastT = 0;
      AT_EVENTS.forEach(ev => doc.addEventListener(ev, () => { const t = Date.now(); if (t - lastT > 5e3) { lastT = t; atTouch(src); } }, { passive: true, capture: true }));
    } catch {}
  };
  f.addEventListener('load', attach);
  attach();
  return true;
}
// 앱 화면 안의 카드(📐 공식 카드 · 🗂 숙어 카드)는 카드 안을 누를 때
function atHookCard(id = 'secMathq', src = 'mc') {
  const sec = document.getElementById(id);
  if (!sec || sec.dataset.atHook) return !!sec;
  sec.dataset.atHook = '1';
  let lastT = 0;
  ['pointerdown', 'keydown'].forEach(ev => sec.addEventListener(ev, () => { const t = Date.now(); if (t - lastT > 5e3) { lastT = t; atTouch(src); } }, { passive: true }));
  return true;
}
(function atSetup() {
  let n = 0;
  const tryHook = () => { const a = atHook('quizFrame', 'en'), b = atHook('mnFrame', 'ma'); atHookCard(); if (!(a && b) && ++n < 20) setTimeout(tryHook, 500); };
  tryHook();
  // 퀴즈·공식 노트 아래 '꺼져 있어요 · 켜기' 줄(켜져 있으면 숨김)
  [['secQuiz', 'en'], ['secMathNote', 'ma']].forEach(([id]) => {
    const sec = document.getElementById(id); if (!sec || sec.querySelector('.at-line')) return;
    const p = document.createElement('p'); p.className = 'quiz-note at-line';
    sec.appendChild(p);
    p.addEventListener('click', e => { if (!e.target.closest('[data-at-toggle]')) return; localStorage.setItem(AT_OFF, atOn() ? '1' : '0'); if (!atOn()) atClose(); atLine(); atRedraw(); });
  });
  window.addEventListener('load', atLine);
})();

// ---- 📚 어휘 학습(Yoon 2026-12-27): 낱말카드(#vcStudy)·독해 연습(#vcRead)은 body에 새로 뜨는 화면이라 document에서 들음
// (화면 안에서 touchmove 전파를 막아서 capture 단계). 목차 고르는 화면은 안 셈
let atVcLast = 0;
function atVocab(el) {
  const box = el && el.closest && el.closest('#vcStudy, #vcRead');
  if (!box) return;
  const t = Date.now(); if (t - atVcLast <= 5e3) return;
  atVcLast = t; atTouch(box.id === 'vcRead' ? 'rd' : 'vc');
}
AT_EVENTS.forEach(ev => document.addEventListener(ev, e => atVocab(e.target), { passive: true, capture: true }));
// ▶ 자동 넘기기는 손을 안 대도 공부 중이라 카드가 넘어갈 때마다 셈 (앱을 내리면 자동 넘기기가 멈춤)
if (typeof vcMove === 'function') {
  const _atVcMove = vcMove;
  vcMove = function (dir) { if (vcPlaying) atVocab(document.getElementById('vcStudy')); return _atVcMove(dir); };
}

// ---- 하루 단위로 묶기 (오전 5시 기준, 시작 시각의 날)
const atDayOf = ms => isoDay(ms + KST - DAY_START * 3600e3);
// 열품타 타이머 기록과 겹친 부분은 빼고, 남은 조각을 블록으로
function atPieces(sess, ypBlocks) {
  let parts = [[sess.s, Math.min(sess.e, Math.max(Date.now(), sess.s))]];
  ypBlocks.forEach(b => {
    const bs = Date.parse(b.start_at), be = b.end_at ? Date.parse(b.end_at) : bs + (b.duration_min || 0) * 60e3;
    parts = parts.flatMap(([a, z]) => (be <= a || bs >= z) ? [[a, z]] : [[a, Math.min(z, bs)], [Math.max(a, be), z]].filter(([x, y]) => y - x > 0));
  });
  return parts.filter(([a, z]) => z - a >= 30e3);
}
// 공부 타이머를 4시간 이상 쉬지 않고 잰 건 깜빡 켜 둔 것으로 보고 통계에서 뺌 (Yoon 2026-12-27). yp-auto 기록은 지우지 않음
// 1분 안에 다시 시작한 덩어리(과목 바꾸기 포함)는 이어진 것으로 보고 합쳐서 잼
const AT_TM_MAX = 4 * 3600e3;
function atDropLong(list) {
  const drop = new Set();
  let run = [], s0 = 0, end = 0;
  const flush = () => { if (end - s0 >= AT_TM_MAX) run.forEach(x => drop.add(x)); };
  list.filter(x => x.src === 'tm').sort((a, b) => a.s - b.s).forEach(x => {
    if (run.length && x.s - end <= 60e3) { run.push(x); end = Math.max(end, x.e); }
    else { flush(); run = [x]; s0 = x.s; end = x.e; }
  });
  flush();
  return list.filter(x => !drop.has(x));
}
// ---- 겹침을 빼려면 열품타 구간이 필요함. 폰이 30일 타임라인보다 오래된 날(무료 계정은 어제까지만)을 다시 못 받아도
// 한 번 본 열품타 구간은 yp-auto-yp {날짜: [[s,e]]} 에 남겨 두고 계속 뺌 (Yoon 2026-12-27: 늘 자동으로 한 번만)
const AT_YP = 'yp-auto-yp';
const atIv = b => { const s = Date.parse(b.start_at); return [s, b.end_at ? Date.parse(b.end_at) : s + (b.duration_min || 0) * 60e3]; };
let atYpSig = '';
function atYpBlocks(r) {
  const fresh = {};   // 이번에 열품타에서 받은 날짜별 구간
  const tday = (r.me && r.me.full_timeline_of_the_day) || {};
  ((r.tls && r.tls.days) || []).concat(tday.date ? [tday] : []).forEach(d => {
    fresh[d.date] = (fresh[d.date] || []).concat((d.timeline || []).filter(b => b.type === 'study' && b.start_at && !b.auto).map(atIv).filter(([s, e]) => e > s));
  });
  let saved; try { saved = JSON.parse(localStorage.getItem(AT_YP)) || {}; } catch { saved = {}; }
  const all = Object.assign({}, saved, fresh);
  const sig = `${r.at}|${tday.date}|${(tday.timeline || []).length}`;
  if (r.at && !r.demo && sig !== atYpSig) {
    atYpSig = sig;
    const cut = isoDay(Date.now() - AT_KEEP_DAYS * 86400e3);
    try { localStorage.setItem(AT_YP, JSON.stringify(Object.fromEntries(Object.entries(all).filter(([d, v]) => d >= cut && v.length)))); } catch {}
  }
  const out = Object.values(all).flat().map(([s, e]) => ({ start_at: new Date(s).toISOString(), end_at: new Date(e).toISOString() }));
  // 열품타 타이머가 지금 돌고 있으면 타임라인에 아직 없는 구간: 받은 시각에서 그만큼 거슬러 올라가 뺌
  const rt = r.me && r.me.realtime;
  if (rt && rt.is_studying && r.at && !r.demo) {
    const extra = (rt.study_minutes_so_far || 0) - cleanBlocks(tday.timeline).reduce((a, b) => a + b.minutes, 0);
    if (extra > 0) out.push({ start_at: new Date(r.at - extra * 60e3).toISOString(), end_at: new Date(r.at).toISOString() });
  }
  return out;
}
// 열품타 → 앱처럼 끊김 없이 이어 공부한 것도 최장 집중 한 번으로 침 (1분 안에 이어지면 한 덩어리)
function atLongest(rec) {
  if (!rec || typeof focusRuns !== 'function') return;
  const autos = rec.timeline.filter(b => b.auto).map(b => Date.parse(b.start_at));
  focusRuns(cleanBlocks(rec.timeline)).forEach(run => {
    if (autos.some(s => s >= run.startMs && s < run.endMs) && run.minutes > (rec.longest_focus_minutes || 0)) rec.longest_focus_minutes = run.minutes;
  });
}

// raw(열품타 기록)에 퀴즈 시간을 더한 사본. raw 자체는 그대로 둠(폰에 저장되는 yp-raw를 더럽히지 않음)
function atMerge(r) {
  // 공부 타이머(src 'tm', feat-timer.js)는 퀴즈 자동 기록을 꺼도 늘 셈. 재는 중인 덩어리도 바로 보이게 더함
  const list = atDropLong(atList().concat(typeof tmLive === 'function' ? tmLive() : [])).filter(x => atOn() || x.src === 'tm');
  if (!r || !list.length) return { r, byDay: {} };
  const c = Object.assign({}, r);
  c.tls = Object.assign({}, r.tls, { days: ((r.tls && r.tls.days) || []).map(d => Object.assign({}, d)) });
  c.wide = Object.assign({}, r.wide, { daily: ((r.wide && r.wide.daily) || []).map(d => Object.assign({}, d)) });
  c.me = Object.assign({}, r.me);
  const tday = c.me.full_timeline_of_the_day = Object.assign({}, r.me && r.me.full_timeline_of_the_day);
  if (r.me && r.me.realtime) c.me.realtime = Object.assign({}, r.me.realtime);
  const dayRec = {};
  c.tls.days.forEach(d => dayRec[d.date] = d);
  const byDay = {};
  const yp = atYpBlocks(r);
  // 덩어리끼리 겹치면(종이 단어 테스트를 재면서 퀴즈를 만진 경우 등) 뒤 덩어리는 앞 덩어리 끝부터만 셈
  let lastE = 0;
  list.slice().sort((a, b) => a.s - b.s).map(x => { const y = Object.assign({}, x, { s: Math.max(x.s, lastE) }); lastE = Math.max(lastE, x.e); return y; }).filter(x => x.e > x.s).forEach(x => {
    const date = atDayOf(x.s);
    atPieces(x, yp).forEach(([a, z]) => {
      const m = Math.round((z - a) / 60e3); if (m < 1) return;
      const blk = { type: 'study', auto: true, subject: x.sub, start_at: new Date(a).toISOString(), end_at: new Date(z).toISOString(), duration_min: m };
      const o = byDay[date] = byDay[date] || { minutes: 0, sub: {}, src: {}, blocks: [] };
      o.minutes += m; o.sub[x.sub] = (o.sub[x.sub] || 0) + m; o.src[x.src] = (o.src[x.src] || 0) + m; o.blocks.push(blk);
    });
  });
  Object.entries(byDay).forEach(([date, o]) => {
    // 30일 타임라인
    let d = dayRec[date];
    if (!d && date >= addDays(r.end, -(MAXD - 1)) && date <= r.end) { d = dayRec[date] = { date, timeline: [], subjects: [], study_minutes: 0 }; c.tls.days.push(d); }
    if (d) {
      d.timeline = (d.timeline || []).concat(o.blocks);
      d.study_minutes = (d.study_minutes || 0) + o.minutes;
      if (d.longest_focus_minutes != null) atLongest(d);
      if ((d.subjects || []).length) {
        const subs = d.subjects.map(s => Object.assign({}, s));
        Object.entries(o.sub).forEach(([k, v]) => { const s = subs.find(s => (s.subject || '기타') === k); if (s) s.study_minutes = (s.study_minutes || 0) + v; else subs.push({ subject: k, study_minutes: v }); });
        d.subjects = subs;
      }
    }
    // 달력·주간·추세에 쓰는 일별 합계
    const w = c.wide.daily.find(x => String(x.date).slice(0, 10) === date);
    if (w) w.study_minutes = (w.study_minutes || 0) + o.minutes;
    else if (date <= r.end) c.wide.daily.push({ date, study_minutes: o.minutes });
    // 오늘 카드
    if (date === (tday.date || r.end)) {
      tday.timeline = (tday.timeline || []).concat(o.blocks);
      tday.study_minutes = (tday.study_minutes || 0) + o.minutes;
      atLongest(tday);
      if (c.me.realtime && c.me.realtime.study_minutes_so_far != null) c.me.realtime.study_minutes_so_far += o.minutes;
    }
  });
  c.tls.days.sort((a, b) => a.date < b.date ? -1 : 1);
  c.wide.daily.sort((a, b) => String(a.date) < String(b.date) ? -1 : 1);
  return { r: c, byDay };
}
if (typeof statsFor === 'function') {
  const _atStatsFor = statsFor;
  statsFor = function (n) {
    const keep = raw;
    const { r, byDay } = atMerge(keep);
    raw = r;
    try { const st = _atStatsFor(n); st.autoQuiz = byDay; return st; } finally { raw = keep; }
  };
}

// ---- 화면에 알리기
function atTodayMin() {
  const day = raw ? ((raw.me && raw.me.full_timeline_of_the_day) || {}).date || raw.end : studyToday();
  const o = atMerge(raw || { tls: {}, wide: {}, me: {}, end: day }).byDay[day];
  return o ? o.minutes - (o.src.tm || 0) : 0;   // 공부 타이머 시간은 빼고 퀴즈 시간만
}
// 켜져 있을 땐 안내 줄을 안 보임(Yoon 12-27). 꺼 둔 기기에서만 다시 켤 수 있게 한 줄을 남김
function atLine() {
  const on = atOn();
  document.querySelectorAll('.at-line').forEach(p => {
    p.hidden = on;
    p.innerHTML = on ? '' : `⏱️ 퀴즈·어휘 시간 자동 기록이 꺼져 있어요 · <button type="button" class="linkbtn" data-at-toggle>켜기</button>`;
  });
}
let atStale = false;   // 퀴즈 기록이 바뀌었는데 아직 통계를 다시 계산하지 않음
function atRedraw() { atStale = false; if (raw && typeof show === 'function') { try { show(); } catch (e) { console.warn(e); } } }
// 기록이 바뀌면 1분에 한 번만 통계를 다시 그림 (퀴즈 푸는 중에 화면이 자꾸 깜빡이지 않게)
let atTimer = null;
function atDirty() {
  atStale = true;
  atLine();
  if (atTimer) return;
  atTimer = setTimeout(() => { atTimer = null; if (!atBusyPage()) atRedraw(); }, 60e3);
}
// 퀴즈 화면(#quiz)·진도 탭(공식 노트가 있는 곳)에 있는 동안은 다시 그리지 않고, 나올 때 한 번 그림
const atBusyPage = () => !!document.querySelector('#vcStudy, #vcRead') || ['quiz', 'study', 'mathq'].includes(location.hash.slice(1));
// (12-21 속도) 탭을 바꿀 때마다 통계를 통째로 다시 계산·그리던 것을 줄임: 페이지 탭은 app.js route()가 이미 한 번 그림.
//   다시 계산은 퀴즈 기록이 바뀌었을 때(atStale)와 홈으로 올 때(route가 홈은 안 그림)만
window.addEventListener('hashchange', () => {
  if (atBusyPage()) return;
  const id = location.hash.slice(1);
  if (atStale || !id || (typeof PAGES !== 'undefined' && !PAGES.some(p => p.id === id))) atRedraw();
});

// ---- 📝 단어 회독 테스트 (종이로 푸는 테스트라 만짐 대신 '시작~점수 고를 때'를 잼)
// 할 일의 단어 테스트 줄 아래 '⏱ 시간 재며 풀기' → 점수를 고르거나 '그만'을 누르면 yp-auto에 한 덩어리로 들어감
// 진행 중 키 yp-auto-run {s, sub, tk}. 한 번에 최대 90분(AT_VT_MAX)만 넣고, 3시간 넘게 잊고 둔 건 버림
const AT_RUN = 'yp-auto-run', AT_VT_MAX = 90 * 60e3, AT_VT_STALE = 3 * 3600e3;
const atRun = () => { try { return JSON.parse(localStorage.getItem(AT_RUN)); } catch { return null; } };
function atVtStart(it) {
  if (!atOn()) return;
  localStorage.setItem(AT_RUN, JSON.stringify({ s: Date.now(), sub: it.sub || atPick(['단어', '어휘']), tk: it.tk || it.key }));
}
function atVtStop(keep = true) {
  const r = atRun(); if (!r) return 0;
  localStorage.removeItem(AT_RUN);
  const now = Date.now();
  if (!keep || now - r.s > AT_VT_STALE || now - r.s < 60e3) { atDirty(); return 0; }
  const list = atList(); list.push({ s: r.s, e: Math.min(now, r.s + AT_VT_MAX), sub: r.sub, src: 'vt' }); atSave(list);
  atDirty();
  return Math.round((Math.min(now, r.s + AT_VT_MAX) - r.s) / 60e3);
}
function atVtHtml(it) {
  if (!atOn()) return '';
  const r = atRun(), mine = r && r.tk === (it.tk || it.key);
  if (mine) {
    const m = Math.floor((Date.now() - r.s) / 60e3);
    return `<div class="at-vt quiz-note">⏱ 재는 중 · <b>${m}분</b> (${new Date(r.s).toTimeString().slice(0, 5)} 시작) · 점수를 넣으면 순공에 들어가요 · <button type="button" class="linkbtn" data-at-vt-stop>그만</button></div>`;
  }
  return `<div class="at-vt quiz-note"><button type="button" class="linkbtn" data-at-vt="${esc(it.key)}">⏱ 시간 재며 풀기</button>${r ? ' (다른 테스트를 재는 중)' : ''}</div>`;
}
if (typeof itemRow === 'function') {
  const _atItemRow = itemRow;
  itemRow = function (it, del) { const h = _atItemRow(it, del); return it && it.src === 'test' && !it.done ? h + atVtHtml(it) : h; };
}
if (typeof bindItems === 'function') {
  const _atBind = bindItems;
  bindItems = function (box, d, items) {
    _atBind(box, d, items);
    if (!box) return;
    box.querySelectorAll('[data-at-vt]').forEach(b => b.onclick = e => { e.preventDefault(); const it = items.find(x => x.key === b.dataset.atVt); if (!it) return; atVtStart(it); if (typeof data !== 'undefined' && data) render(data); });
    box.querySelectorAll('[data-at-vt-stop]').forEach(b => b.onclick = e => { e.preventDefault(); atVtStop(true); if (typeof data !== 'undefined' && data) render(data); });
  };
}
if (typeof testSave === 'function') {
  const _atTestSave = testSave;
  testSave = function (d, it, p) { _atTestSave(d, it, p); const r = atRun(); if (r && r.tk === (it.tk || it.key)) atVtStop(true); };
}

// 진도 탭 교재 카드의 '📝 오늘 테스트' 줄에도 같은 '⏱ 시간 재며 풀기' (제안 5, 2026-12-21 Yoon 고름)
if (typeof renderBooks === 'function') {
  const _atRenderBooks = renderBooks;
  renderBooks = function (d) {
    _atRenderBooks(d);
    const box = document.getElementById('bookBody') || document.getElementById('secBook');
    if (!box || !atOn() || typeof todayItems !== 'function') return;
    const items = todayItems(d);
    box.querySelectorAll('.book').forEach(el => {
      const t = el.querySelector('.bk-test'); if (!t || t.querySelector('.bk-ok')) return;
      const it = items.find(x => x.key === 't:' + el.dataset.id); if (!it || it.done) return;
      t.insertAdjacentHTML('beforeend', atVtHtml(it).replace('at-vt quiz-note', 'at-vt at-vt-bk quiz-note'));
    });
    box.querySelectorAll('[data-at-vt]').forEach(b => b.onclick = e => { e.preventDefault(); const it = items.find(x => x.key === b.dataset.atVt); if (!it) return; atVtStart(it); renderBooks(d); });
    box.querySelectorAll('[data-at-vt-stop]').forEach(b => b.onclick = e => { e.preventDefault(); atVtStop(true); if (data) render(data); });
  };
}

// ---- 📊 기록 › 통계 '⏱ 어디서 쟀나' 카드 (제안 9 B안, 2026-12-21 Yoon 고름)
// 고른 기간의 순공을 열품타 타이머 / 앱(퀴즈·카드·단어 테스트)로 나눠 보여 줌. 기존 그래프는 그대로
// 앱 시간이 하나도 없는 기간이면 카드를 숨김. 열품타 = 기간 합계 − 앱 시간(겹친 건 이미 앱 쪽에서 뺐음)
const AT_ICON = { tm: '⏱', en: '📖', ma: '📐', mc: '📐', id: '🗂', vt: '📝', vc: '🃏', rd: '📚' };
(function atSrcCard() {
  if (document.getElementById('secAtSrc')) return;
  document.body.insertAdjacentHTML('beforeend', `<section data-page="stats" data-ord="0.7" class="card" id="secAtSrc" data-hk="어디서 쟀나" hidden><h2>⏱ 어디서 쟀나 <small id="atSrcSub"></small></h2><div id="atSrcBody"></div></section>`);
})();
function atSrcHtml(d) {
  const P = d && d.period, by = (d && d.autoQuiz) || {};
  if (!P) return '';   // 공부 타이머 기록은 퀴즈 자동 기록을 꺼도 보임
  const days = (P.daily || []).map(x => x.date), inP = days.filter(x => by[x]);
  const app = inP.reduce((a, x) => a + by[x].minutes, 0);
  if (!app) return '';
  const yp = Math.max(0, P.total - app), tot = yp + app, pct = tot ? app / tot * 100 : 0;
  const src = {}; inP.forEach(x => Object.entries(by[x].src || {}).forEach(([k, v]) => { const g = k === 'mc' ? 'ma' : k; src[g] = (src[g] || 0) + v; }));
  const names = { tm: '공부 타이머', en: '영어 학습기', ma: '수학 공식 노트·카드', id: '숙어 카드', vt: '단어 회독 테스트', vc: '어휘 낱말카드', rd: '독해 연습' };
  const rows = Object.entries(src).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<div class="ats-row"><span>${AT_ICON[k] || '⏱'} ${names[k] || AT_SRC[k] || k}</span><b>${hm(v)}</b></div>`).join('');
  const last = (P.daily || []).slice(-7);
  const bars = last.map(x => {
    const a = (by[x.date] || {}).minutes || 0, y = Math.max(0, x.minutes - a), t = y + a;
    return `<div class="ats-day" title="${x.label} 열품타 ${hm(y)} · 앱 ${hm(a)}"><div class="ats-col">${t ? `<i class="ats-yp" style="height:${y / t * 100}%"></i><i class="ats-qz" style="height:${a / t * 100}%"></i>` : ''}</div><small>${x.label.split('/')[1]}</small><small class="ats-am">${a ? a + '분' : '-'}</small></div>`;
  }).join('');
  return `<div class="ats-split" role="img" aria-label="열품타 ${hm(yp)}, 앱 ${hm(app)}"><i class="ats-yp" style="width:${100 - pct}%"></i><i class="ats-qz" style="width:${pct}%"></i></div>
    <div class="ats-leg"><span><i class="ats-yp"></i>열품타 타이머 <b>${hm(yp)}</b></span><span><i class="ats-qz"></i>앱 <b>${hm(app)}</b> · ${Math.round(pct)}%</span></div>
    <div class="ats-rows">${rows}</div>
    <p class="mute ats-note">열품타 타이머와 겹친 시간은 한 번만 셌어요 · 앱 시간은 열품타 그룹·순위엔 안 올라가요</p>
    <div class="ats-h">하루씩 <small>(최근 ${last.length}일, 아래 숫자 = 앱 시간)</small></div><div class="ats-days">${bars}</div>`;
}
if (typeof render === 'function') {
  const _atRender = render;
  render = function (d) {
    const r = _atRender.apply(this, arguments);
    try {
      const sec = document.getElementById('secAtSrc'), html = atSrcHtml(d);
      if (sec) { sec.hidden = !html; if (html) { document.getElementById('atSrcBody').innerHTML = html; document.getElementById('atSrcSub').textContent = d.period.days === 1 ? '오늘' : `최근 ${d.period.days}일`; } }
    } catch (e) { console.warn(e); }
    return r;
  };
}

// ---- 🏠 홈 '오늘 한눈에' 안 '⏱ 앱 순공' 한 칸 (제안 6 B안, 2026-12-21 Yoon 고름)
// ✏️ 편집에서 숨기기·순서 바꾸기 (HC_ROWS 'appt'), 누르면 기록 › 통계 '어디서 쟀나' 카드로
const AT_SHORT = { tm: '타이머', en: '영어', ma: '수학', id: '숙어', vt: '테스트', vc: '어휘', rd: '독해' };
function atHomeRow(d) {
  const day = ((raw && raw.me && raw.me.full_timeline_of_the_day) || {}).date || d.period.end;
  const o = (d.autoQuiz || {})[day], src = {};
  Object.entries((o && o.src) || {}).forEach(([k, v]) => { const g = k === 'mc' ? 'ma' : k; src[g] = (src[g] || 0) + v; });
  const parts = Object.entries(src).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${AT_SHORT[k] || k} ${v}`).join(' · ');
  const txt = o && o.minutes ? `<b>오늘 ${hm(o.minutes)}</b>${parts ? ` · ${parts}` : ''}` : '아직 0분 · 퀴즈·어휘를 공부하면 저절로 재요';
  return `<a class="hc-row hc-appt" href="#stats" data-at-src><span class="hc-k">⏱ 앱 순공</span><span>${txt}</span><span class="hc-go">›</span></a>`;
}
if (typeof renderHomeCard === 'function') {
  if (typeof HC_ROWS !== 'undefined' && !HC_ROWS.some(r => r[0] === 'appt')) {
    const i = HC_ROWS.findIndex(r => r[0] === 'books'), j = i < 0 ? HC_ROWS.findIndex(r => r[0] === 'todo') : i;
    HC_ROWS.splice(j < 0 ? HC_ROWS.length : j + 1, 0, ['appt', '⏱ 앱 순공', b => b.querySelector(':scope > .hc-appt')]);
  }
  const _atHome = renderHomeCard;
  renderHomeCard = function (d) {
    _atHome.apply(this, arguments);
    try {
      const box = document.getElementById('homeBody'), hc = document.getElementById('homeCard');
      if (!box || !hc || hc.hidden || !d || !d.period || box.querySelector('.hc-appt')) return;
      const after = box.querySelector(':scope > .hc-books') || (box.querySelector(':scope > .hc-sec a[href="#todo"]') || {}).closest?.('.hc-sec');
      if (after) after.insertAdjacentHTML('afterend', atHomeRow(d)); else box.insertAdjacentHTML('beforeend', atHomeRow(d));
      // 기록 › 통계로 가서 '어디서 쟀나' 카드까지 내려 줌
      box.querySelector('.hc-appt').addEventListener('click', () => setTimeout(() => { const s = document.getElementById('secAtSrc'); if (s && !s.hidden) window.scrollTo({ top: s.getBoundingClientRect().top + window.scrollY - 84, behavior: 'smooth' }); }, 400));
      if (typeof hcArrange === 'function') hcArrange();
    } catch (e) { console.error(e); }
  };
}
