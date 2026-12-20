// ⏱️ 퀴즈 푼 시간 → 순공에 자동으로 (Yoon 요청 2026-12-20: 열품타 타이머를 안 켜도 되게)
// - 영어 학습기(#quizFrame)·수학 공식 노트(#mnFrame)·📐 공식 카드(#secMathq)를 누르거나 넘기면 '푸는 중'으로 봄
// - 마지막으로 만진 뒤 3분(AT_IDLE)이 지나거나 앱을 내리면 거기서 끊음 → 화면만 켜 두고 딴짓한 시간은 안 들어감
// - 기록 키 yp-auto: [{s, e, sub, src}] (ms, 과목 이름) — 이 폰에만 저장, 백업(yp-)에 같이 들어감
// - 통계는 statsFor를 감싸서 열품타 기록(raw)에 '퀴즈 블록'을 더한 사본으로 계산. 열품타 타이머와 겹친 시간은 빼서 두 번 세지 않음
// - 끄기: yp-auto-off = '1' (퀴즈 아래 한 줄에서 켜고 끔)
const AT_KEY = 'yp-auto', AT_OFF = 'yp-auto-off', AT_IDLE = 3 * 60e3, AT_TAIL = 30e3, AT_KEEP_DAYS = 120;
const AT_SRC = { en: '영어 학습기', ma: '수학 공식 노트', mc: '수학 공식 카드' };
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
  if (mine && last.sub === sub && now - (last.e - AT_TAIL) <= AT_IDLE) { last.e = now + AT_TAIL; atCur = last; }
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
function atHookCard() {
  const sec = document.getElementById('secMathq');
  if (!sec || sec.dataset.atHook) return;
  sec.dataset.atHook = '1';
  let lastT = 0;
  ['pointerdown', 'keydown'].forEach(ev => sec.addEventListener(ev, () => { const t = Date.now(); if (t - lastT > 5e3) { lastT = t; atTouch('mc'); } }, { passive: true }));
}
(function atSetup() {
  let n = 0;
  const tryHook = () => { const a = atHook('quizFrame', 'en'), b = atHook('mnFrame', 'ma'); atHookCard(); if (!(a && b) && ++n < 20) setTimeout(tryHook, 500); };
  tryHook();
  // 퀴즈·공식 노트 아래 안내 한 줄
  [['secQuiz', 'en'], ['secMathNote', 'ma']].forEach(([id]) => {
    const sec = document.getElementById(id); if (!sec || sec.querySelector('.at-line')) return;
    const p = document.createElement('p'); p.className = 'quiz-note at-line';
    sec.appendChild(p);
    p.addEventListener('click', e => { if (!e.target.closest('[data-at-toggle]')) return; localStorage.setItem(AT_OFF, atOn() ? '1' : '0'); if (!atOn()) atClose(); atLine(); atRedraw(); });
  });
  window.addEventListener('load', atLine);
})();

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
// raw(열품타 기록)에 퀴즈 시간을 더한 사본. raw 자체는 그대로 둠(폰에 저장되는 yp-raw를 더럽히지 않음)
function atMerge(r) {
  const list = atList();
  if (!r || !atOn() || !list.length) return { r, byDay: {} };
  const c = Object.assign({}, r);
  c.tls = Object.assign({}, r.tls, { days: ((r.tls && r.tls.days) || []).map(d => Object.assign({}, d)) });
  c.wide = Object.assign({}, r.wide, { daily: ((r.wide && r.wide.daily) || []).map(d => Object.assign({}, d)) });
  c.me = Object.assign({}, r.me);
  const tday = c.me.full_timeline_of_the_day = Object.assign({}, r.me && r.me.full_timeline_of_the_day);
  if (r.me && r.me.realtime) c.me.realtime = Object.assign({}, r.me.realtime);
  const dayRec = {};
  c.tls.days.forEach(d => dayRec[d.date] = d);
  const byDay = {};
  list.forEach(x => {
    const date = atDayOf(x.s);
    const rec = dayRec[date];
    const yp = ((date === tday.date ? tday.timeline : rec && rec.timeline) || []).filter(b => b.type === 'study' && b.start_at && !b.auto);
    atPieces(x, yp).forEach(([a, z]) => {
      const m = Math.round((z - a) / 60e3); if (m < 1) return;
      const blk = { type: 'study', auto: true, subject: x.sub, start_at: new Date(a).toISOString(), end_at: new Date(z).toISOString(), duration_min: m };
      const o = byDay[date] = byDay[date] || { minutes: 0, sub: {}, blocks: [] };
      o.minutes += m; o.sub[x.sub] = (o.sub[x.sub] || 0) + m; o.blocks.push(blk);
    });
  });
  Object.entries(byDay).forEach(([date, o]) => {
    // 30일 타임라인
    let d = dayRec[date];
    if (!d && date >= addDays(r.end, -(MAXD - 1)) && date <= r.end) { d = dayRec[date] = { date, timeline: [], subjects: [], study_minutes: 0 }; c.tls.days.push(d); }
    if (d) {
      d.timeline = (d.timeline || []).concat(o.blocks);
      d.study_minutes = (d.study_minutes || 0) + o.minutes;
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
  return o ? o.minutes : 0;
}
function atLine() {
  const m = atOn() ? atTodayMin() : 0;
  const txt = atOn()
    ? `⏱️ 퀴즈를 푸는 동안 시간을 재서 순공에 넣어요${m ? ` · 오늘 <b>${m}분</b> 들어감` : ''} (3분 넘게 손 안 대면 멈춤) · <button type="button" class="linkbtn" data-at-toggle>끄기</button>`
    : `⏱️ 퀴즈 시간 자동 기록이 꺼져 있어요 · <button type="button" class="linkbtn" data-at-toggle>켜기</button>`;
  document.querySelectorAll('.at-line').forEach(p => { p.innerHTML = txt; });
}
function atRedraw() { if (raw && typeof show === 'function') { try { show(); } catch (e) { console.warn(e); } } }
// 기록이 바뀌면 1분에 한 번만 통계를 다시 그림 (퀴즈 푸는 중에 화면이 자꾸 깜빡이지 않게)
let atTimer = null;
function atDirty() {
  atLine();
  if (atTimer) return;
  atTimer = setTimeout(() => { atTimer = null; if (!atBusyPage()) atRedraw(); }, 60e3);
}
// 퀴즈 화면(#quiz)·진도 탭(공식 노트가 있는 곳)에 있는 동안은 다시 그리지 않고, 나올 때 한 번 그림
const atBusyPage = () => ['quiz', 'study', 'mathq'].includes(location.hash.slice(1));
window.addEventListener('hashchange', () => { if (!atBusyPage()) atRedraw(); });
