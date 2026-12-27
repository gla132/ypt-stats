// 시안 1 · 공부 순서 5탭: 홈 · 📝 할 일 · ✏️ 학습 · 📊 기록 · 🎓 편입 (더보기 없음)
// - 12-21 A안: 진도 → ✏️ 학습(영어·수학 퀴즈만), 교재·강의·단어책 회독은 할 일 › 📚 교재·강의(sub bk)
// - 예전 페이지(시간표·패턴·달력·순위·응원·퀴즈)는 탭 안 '토글'로. 예전 주소(#pattern 등)는 T5_ALIAS로 그 토글을 열어 줌
// - 카드 자리: t5Retag()가 app.js setupPages 직전에 data-page / data-sub / data-ord 를 바꿔 붙임
//   다른 파일에서 새 카드를 넣을 땐 data-page="study" data-sub="math" 처럼 쓰면 그 토글에 들어감
// - 토글 바꿀 때마다 window 'tabsub' 이벤트 {page, sub}
// - 학습 맨 위 🇬🇧 영어 · ➗ 수학 카드(A안) + ✏️ 학습 탭을 길게 누르면 '바로 풀기' 판(C안)
// - 저장: yp-t5 {sub:{페이지:토글}, patMore, homeBooks, sched(편입 일정 표시), toeic(토익 일정)}
const T5_ALIAS = {
  timetable: ['todo', 'tt'], pattern: ['stats', 'st', 't5Cat:time'], calendar: ['stats', 'cal'], rank: ['stats', 'rank'],
  cheer: ['stats', 'st', 't5Cheer'], quiz: ['study', 'en'], mathq: ['study', 'math'], books: ['todo', 'bk'],
};
const T5_SUBS = {
  todo: [['plan', '📝 할 일'], ['bk', '📚 교재·강의'], ['tt', '🗓️ 시간표']],
  study: [['en', '🇬🇧 영어'], ['math', '➗ 수학'], ['past', '📄 기출']],
  stats: [['st', '통계'], ['cal', '달력'], ['rank', '순위']],   // 12-27 패턴·공부는 통계 안 카테고리 버튼으로 합침 (카드의 data-sub pat·learn은 t5Grp가 st로 봄)
};
const T5_NOSEG = { stats: ['cal', 'rank'] };   // 기간(오늘·7일…) 고르기가 필요 없는 토글
function t5Get() { try { return JSON.parse(localStorage.getItem('yp-t5')) || {}; } catch { return {}; } }
function t5Save(o) { localStorage.setItem('yp-t5', JSON.stringify(Object.assign(t5Get(), o))); }
const t5Tmp = {};   // 예전 주소로 들어온 토글은 그 페이지에 있는 동안만 (저장 안 함)
function t5Sub(page) {
  const L = T5_SUBS[page]; if (!L) return '';
  const s = t5Tmp[page] || (t5Get().sub || {})[page];
  return L.some(x => x[0] === s) ? s : L[0][0];
}
function t5Here(page, sub) { return location.hash.slice(1) === page && t5Sub(page) === sub; }
function t5SetSub(page, sub) { delete t5Tmp[page]; const S = Object.assign({}, t5Get().sub); S[page] = sub; t5Save({ sub: S }); }

// ---- 카드 자리 바꾸기 (app.js setupPages 맨 앞에서 부름)
function t5Retag() {
  if (typeof MORE !== 'undefined') MORE.length = 0;   // 더보기 없앰
  const $$ = s => [...document.querySelectorAll(s)], byId = x => document.getElementById(x);
  const tag = (el, page, sub, ord) => { if (!el) return; el.dataset.page = page; if (sub) el.dataset.sub = sub; if (ord != null) el.dataset.ord = ord; };
  const moveAll = (old, page, sub, base) => $$(`[data-page="${old}"]`).forEach(el => tag(el, page, el.dataset.sub || sub, base + Number(el.dataset.ord || 0)));
  const add = html => document.body.insertAdjacentHTML('beforeend', html);
  // 예전 페이지 위 숫자 줄(keys-…)은 그 토글 안으로
  [['timetable', 'todo', 'tt', 9.9], ['pattern', 'stats', 'pat', 19.9], ['calendar', 'stats', 'cal', 29.9], ['rank', 'stats', 'rank', 39.9]]
    .forEach(([old, pg, sub, o]) => add(`<div class="keys" id="keys-${old}" data-page="${pg}" data-sub="${sub}" data-ord="${o}"></div>`));
  // 📝 할 일: 할 일 + 🗓️ 시간표
  tag(byId('secToday'), 'todo', 'plan'); tag(byId('secPaste'), 'todo', 'plan');
  const qs = byId('secQuizSum'); if (qs) qs.classList.add('t5-gone');   // 진도 맨 위 영어 카드와 겹침
  moveAll('timetable', 'todo', 'tt', 10);
  // 📝 할 일 › 📚 교재·강의: 교재 진도표 · 단어책 회독 · 강의
  tag(byId('secBook'), 'todo', 'bk', 5); tag(byId('rmVocab'), 'todo', 'bk', 5.5); tag(byId('secLec'), 'todo', 'bk', 6);
  // ✏️ 학습: 영어(학습기 + 숙어 카드) · 수학
  moveAll('quiz', 'study', 'en', 4); moveAll('mathq', 'study', 'math', 5);
  tag(byId('secMathq'), 'todo', 'bk', 5.8);   // 📐 공식 카드(교재 목차 순서)는 📚 교재·강의로 — 학습 › 수학엔 수학 학습기만
  if (!$$('[data-page="study"][data-sub="math"]').length)
    add(`<section class="card" id="t5MathWait" data-page="study" data-sub="math" data-ord="5"><h2>➗ 수학</h2><p class="insight">수학 공부 기능이 이 자리에 들어와요. 지금은 준비 중이에요.</p></section>`);
  add(`<section class="card t5-learn" id="t5Learn" data-page="study" data-ord="-5" aria-label="바로 풀기"></section>`);
  // 📊 기록: 통계 · 패턴 · 달력 · 순위 · 📒 공부(퀴즈 기록 + feat-rec5.js 공부 성과)
  $$('[data-page="stats"]').forEach(el => { if (!el.dataset.sub) el.dataset.sub = 'st'; });
  moveAll('pattern', 'stats', 'pat', 20); moveAll('calendar', 'stats', 'cal', 30); moveAll('rank', 'stats', 'rank', 40);
  $$('[data-page="cheer"]').forEach((el, i) => { if (!el.id) el.id = i ? 't5Grow' : 't5Cheer'; });
  moveAll('cheer', 'stats', 'st', 60);
  const ls = byId('secLearnStats'); if (ls) tag(ls, 'stats', 'learn', 50);
  if (!$$('[data-page="stats"][data-sub="learn"]').length)
    add(`<section class="card" id="t5LearnWait" data-page="stats" data-sub="learn" data-ord="50"><h2>📒 영어·수학 기록</h2><div id="t5LearnWaitBody"></div></section>`);
  // 시험 시간 적응 · 컨디션과 공부 → 패턴 맨 아래 '더 보기' (⑥)
  ['secExam', 'secMood'].forEach(x => { const el = byId(x); if (el) { el.classList.add('t5-more'); el.dataset.ord = 28 + (x === 'secMood' ? .1 : 0); } });
  add(`<button class="t5-morebtn" id="t5PatMore" data-page="stats" data-sub="pat" data-ord="27.9"></button>`);
  // 12-27: 편입 단계 카드 → 홈('오늘 한눈에' 아래), 학교 기출 체크표 → 학습 › 📄 기출
  const stage = byId('rmStage'), home = byId('homeCard');
  if (stage && home) { delete stage.dataset.page; home.after(stage); }
  tag(byId('rmPast'), 'study', 'past', 6);
  // 12-27 편입 탭 없앰: 목표 학교 → 학습 › 📄 기출 맨 위, 모의고사 점수 → 기록 › 📒 공부 맨 위, 목표·디데이 → 홈 '진도 상황' 카드(feat-progress.js)
  tag(byId('rmSchools'), 'study', 'past', 5);
  tag(byId('secScore'), 'stats', 'learn', -1);
  t5CalBuild();   // 토익·학교 시험 기간·편입 일정 카드는 📊 기록 › 달력 안으로
}

// ---- 예전 주소 → 새 탭 + 토글 (app.js route 맨 앞에서 부름)
let t5Focus = '';
function t5Alias() {
  if (location.hash.slice(1) === 'goals') { location.replace('#'); setTimeout(() => { if (typeof pgShowPlan === 'function') pgShowPlan(); }, 200); return true; }   // 옛 #goals(편입) → 홈 진도 카드의 디데이 계획
  const A = T5_ALIAS[location.hash.slice(1)]; if (!A) return false;
  t5Tmp[A[0]] = A[1]; t5Focus = A[2] || '';
  if (t5Focus.startsWith('t5Cat:')) { t5Save({ cat: t5Focus.slice(6) }); t5Focus = ''; }
  location.replace('#' + A[0]);
  return true;
}

// 통계 페이지: 예전 패턴(pat)·공부(learn) 카드는 통계(st) 토글 안에 들어감
function t5Grp(page, sub) { return page === 'stats' && (sub === 'pat' || sub === 'learn') ? 'st' : sub; }
// ---- 토글 줄
function t5Bar(page) {
  const pg = document.getElementById('page-' + page); if (!pg) return null;
  let bar = pg.querySelector(':scope > .t5-seg');
  if (!bar) {
    bar = document.createElement('div'); bar.className = 'seg t5-seg'; bar.setAttribute('role', 'tablist');
    bar.innerHTML = T5_SUBS[page].map(([id, nm]) => `<button data-sub="${id}" role="tab">${nm}</button>`).join('');
    bar.querySelectorAll('button').forEach(b => b.onclick = () => {
      if (t5Sub(page) === b.dataset.sub) return;
      t5SetSub(page, b.dataset.sub); t5Apply(page, true);
    });
  }
  const anchor = pg.querySelector(':scope > .t5-learn') || pg.querySelector(':scope > .page-head');
  if (anchor && anchor.nextElementSibling !== bar) anchor.after(bar);
  return bar;
}
function t5Apply(page, user) {
  const pg = document.getElementById('page-' + page); if (!pg || !T5_SUBS[page]) return;
  const sub = t5Sub(page), bar = t5Bar(page), S = t5Get();
  bar.querySelectorAll('button').forEach(b => { const on = b.dataset.sub === sub; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
  pg.querySelectorAll(':scope > [data-sub]').forEach(el => el.classList.toggle('t5-off', t5Grp(page, el.dataset.sub) !== sub));
  pg.querySelectorAll(':scope > .t5-more').forEach(el => el.classList.toggle('t5-shut', !S.patMore));
  const seg = document.getElementById('seg');
  if (seg) seg.classList.toggle('t5-off', location.hash.slice(1) === page && (T5_NOSEG[page] || []).includes(sub));
  if (page === 'study' && sub === 'en') t5QuizLoad();
  if (page === 'stats' && sub === 'cal' && typeof renderYear === 'function' && typeof data !== 'undefined' && data) { try { renderYear(data); } catch (e) { console.error(e); } }
  if (page === 'stats' && sub === 'st') t5LearnWait();
  if (user) {
    window.scrollTo(0, 0);
    if (typeof data !== 'undefined' && data && typeof render === 'function') { try { render(data); } catch (e) { console.error(e); } }   // 숨어 있던 그래프 크기 다시 맞춤
  }
  window.dispatchEvent(new CustomEvent('tabsub', { detail: { page, sub } }));
}
function t5Route() {
  const id = location.hash.slice(1);
  Object.keys(t5Tmp).forEach(k => { if (k !== id) delete t5Tmp[k]; });
  if (T5_SUBS[id]) t5Apply(id);
  else { const seg = document.getElementById('seg'); if (seg) seg.classList.remove('t5-off'); }
  if (t5Focus) { const el = document.getElementById(t5Focus); t5Focus = ''; if (el) setTimeout(() => el.scrollIntoView({ block: 'start', behavior: 'smooth' }), 80); }
}

// ---- 학습 › 영어: 학습기 iframe 띄우기 (feat-quiz.js의 함수를 그대로 씀)
function t5QuizLoad(cb) {
  const f = document.getElementById('quizFrame'); if (!f) return cb && cb(null);
  const fit = () => { if (typeof quizTheme === 'function') quizTheme(); if (typeof quizFit === 'function') quizFit(); };
  if (!f.getAttribute('src')) {
    f.addEventListener('load', () => { fit(); if (cb) setTimeout(() => cb(f), 250); }, { once: true });
    f.setAttribute('src', typeof QUIZ_SRC !== 'undefined' ? QUIZ_SRC : 'quiz/index.html');
  } else { requestAnimationFrame(fit); if (cb) { const doc = f.contentDocument; if (doc && doc.readyState === 'complete') setTimeout(() => cb(f), 30); else f.addEventListener('load', () => setTimeout(() => cb(f), 250), { once: true }); } }
}
// 학습기 문항 목록(quiz/bank.js)을 앱 전역과 안 섞이게 따로 읽음
let t5BankP = null;
function t5Bank() {
  if (!t5BankP) t5BankP = (typeof quizBank === 'function' ? quizBank() : fetch('quiz/bank.js').then(r => r.text()).then(t => { const w = {}; new Function('window', t)(w); return w; })).catch(() => ({}));
  return t5BankP;
}
function t5QuizRead(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }
// 다음에 풀 단원 · 약한 빈출 단원 · 단원별 정답률
function t5QuizState(B) {
  const S = t5QuizRead('gq2-state') || {}, att = t5QuizRead('gq2-att') || [];
  const bank = B.BANK || [], planned = B.PLANNED || [], F = B.FREQ || {};
  const names = {}; bank.forEach(u => { names[u.id] = u.name; }); planned.forEach(p => { names[p[0]] = names[p[0]] || p[1]; });
  const ready = new Set(bank.map(u => u.id));
  const order = (S.order && S.order.length ? S.order : [...bank.map(u => u.id), ...planned.map(p => p[0])]).filter(id => !(S.hidden || []).includes(id) && names[id]);
  const prog = S.progress || {};
  const next = order.find(id => ready.has(id) && !(prog[id] && prog[id].passed));
  const acc = {}; att.forEach(a => (a.answers || []).forEach(r => { const u = String(r.qid).split('-')[0]; const x = acc[u] = acc[u] || [0, 0]; x[1]++; if (r.ok) x[0]++; }));
  const opened = order.filter(id => ready.has(id) && (prog[id] && prog[id].passed || id === next));
  const weak = opened.filter(id => F[id]).map(id => ({ id, r: acc[id] ? acc[id][0] / acc[id][1] : 1, n: acc[id] ? acc[id][1] : 0 })).filter(x => x.n).sort((a, b) => a.r - b.r)[0];
  const passed = order.filter(id => prog[id] && prog[id].passed).length;
  return { next, weak, names, F, acc, passed, ready: order.filter(id => ready.has(id)).length };
}
const t5Star = (F, id) => F[id] ? ' ' + '★'.repeat(F[id]) : '';
// 학습기 안 버튼을 대신 눌러 줌 (학습기 파일은 고치지 않음)
function t5QuizDo(act, unit) {
  t5SetSub('study', 'en');
  if (location.hash.slice(1) !== 'study') location.hash = 'study'; else t5Apply('study', true);
  t5QuizLoad(f => {
    const doc = f && f.contentDocument, V = doc && doc.getElementById('view'); if (!V) return;
    const press = (a, id) => { const b = doc.createElement('button'); b.dataset.act = a; if (id) b.dataset.id = id; b.hidden = true; V.appendChild(b); b.click(); if (b.parentNode) b.remove(); };
    if (act === 'toc') press('toc');
    else if (act === 'note') { press('notequiz'); if (!V.querySelector('.quiz')) press('toc'); }
    else if (act === 'flow' && unit) press('flow', unit);   // 12-21: 목차를 거치지 않고 이어 풀기의 다음 칸으로 바로
    else if (unit) { press('open', unit); const s = V.querySelector('[data-act="start"]:not([disabled])'); if (s) s.click(); }
    else press('toc');
    if (typeof quizFit === 'function') setTimeout(quizFit, 50);
    const top = f.getBoundingClientRect().top + window.scrollY - 70; window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
  });
}
// 수학: 다른 파일이 data-page="mathq"(→ 학습›수학) 카드와 전역 mathCardSum()을 넣으면 그걸 씀
function t5MathReady() { return !!document.querySelector('[data-page="study"][data-sub="math"]:not(#t5MathWait)'); }
function t5MathText() { try { return typeof mathCardSum === 'function' ? String(mathCardSum() || '') : ''; } catch { return ''; } }
function t5Math() { t5SetSub('study', 'math'); if (location.hash.slice(1) !== 'study') location.hash = 'study'; else t5Apply('study', true); }

// ---- 학습 맨 위 영어 · 수학 두 칸 (A안)
function t5RenderLearn() {
  const box = document.getElementById('t5Learn'); if (!box) return;
  t5Bank().then(B => {
    const Q = t5QuizState(B), s = typeof quizSummary === 'function' ? quizSummary() : { wrong: 0, tried: 0 };
    const en = Q.next ? `${Q.next} ${esc(Q.names[Q.next] || '')}${t5Star(Q.F, Q.next)}` : Q.ready ? '모든 단원 통과 🎉' : '문법 퀴즈';
    const last = s.last ? `최근 ${esc(s.last.unitName || '')} ${s.last.score}/${s.last.total}` : '';
    const weak = Q.weak && Q.weak.r < .8 ? `<div class="t5l-weak">⚠️ 약한 빈출: ${esc(Q.names[Q.weak.id] || Q.weak.id)} ${Math.round(Q.weak.r * 100)}%</div>` : '';
    const mOn = t5MathReady(), mt = t5MathText();
    box.innerHTML = `<div class="t5l-head"><span>✏️ 바로 풀기</span><button class="t5l-more" id="t5lMore" aria-label="바로 풀기 판 열기">⋯ 고르기</button></div>
      <div class="t5l-row">
        <div class="t5l en"><div class="t5l-k">🇬🇧 영어</div><div class="t5l-n">${en}</div>
          <div class="t5l-s">통과 ${Q.passed}/${Q.ready || '-'}${s.wrong ? ` · 오답 ${s.wrong}` : ''}${last ? ` · ${last}` : ''}</div>${weak}
          <button class="t5l-go" id="t5lEn">▶ ${s.tried ? '이어 풀기' : '풀어 보기'}</button></div>
        <div class="t5l ma${mOn ? '' : ' wait'}"><div class="t5l-k">➗ 수학</div><div class="t5l-n">${mOn ? (esc(mt) || '수학') : '준비 중'}</div>
          <div class="t5l-s">${mOn ? '공식집 · 유형 · 오답' : '수학 기능이 들어올 자리'}</div>
          <button class="t5l-go" id="t5lMa" ${mOn ? '' : 'disabled'}>${mOn ? '▶ 열기' : '곧 추가'}</button></div>
      </div>`;
    box.querySelector('#t5lEn').onclick = () => t5QuizDo(Q.next ? 'flow' : 'toc', Q.next);
    box.querySelector('#t5lMa').onclick = () => { if (mOn) t5Math(); };
    box.querySelector('#t5lMore').onclick = () => t5Sheet();
  });
}
// ---- 바로 풀기 판 (C안): ✏️ 학습 탭 길게 누르기 · 학습 카드 '⋯ 고르기'
let t5SheetSide = 'en';
function t5Sheet(side) {
  if (typeof openSheet !== 'function') return;
  t5SheetSide = side || t5SheetSide;
  t5Bank().then(B => {
    const Q = t5QuizState(B), s = typeof quizSummary === 'function' ? quizSummary() : { wrong: 0 };
    const row = (a, t, r, dis) => `<button class="t5s-row" data-t5a="${a}" ${dis ? 'disabled' : ''}><span>${t}</span><small>${r}</small></button>`;
    const mOn = t5MathReady();
    const body = t5SheetSide === 'en'
      ? row('cont', `▶ 이어 풀기${Q.next ? ` · ${esc(Q.names[Q.next] || Q.next)}` : ''}`, Q.next ? `${t5Star(Q.F, Q.next).trim() || '단원'} 테스트` : '다 통과', !Q.next) +
        row('note', '❌ 오답노트 다시 풀기', s.wrong ? `${Math.min(15, s.wrong)}문제` : '오답 없음', !s.wrong) +
        row('weak', `★ 빈출 약한 단원${Q.weak ? ` · ${esc(Q.names[Q.weak.id] || Q.weak.id)}` : ''}`, Q.weak ? `정답률 ${Math.round(Q.weak.r * 100)}%` : '푼 기록이 쌓이면', !Q.weak) +
        row('toc', '📖 단원 목차 보기', '전체')
      : mOn ? row('math', '➗ 수학 열기', esc(t5MathText()) || '학습 › 수학') : '<p class="insight">수학 공부 기능이 여기 들어와요. 지금은 준비 중이에요.</p>';
    openSheet('✏️ 바로 풀기', `<div class="seg small t5s-side"><button data-side="en" class="${t5SheetSide === 'en' ? 'on' : ''}">🇬🇧 영어</button><button data-side="ma" class="${t5SheetSide === 'ma' ? 'on' : ''}">➗ 수학</button></div>
      <div class="t5s-list">${body}</div><p class="t5s-tip">✏️ 학습 탭을 길게 눌러도 이 판이 열려요.</p>`);
    const sb = document.getElementById('sheetBody');
    sb.querySelectorAll('[data-side]').forEach(b => b.onclick = () => t5Sheet(b.dataset.side));
    sb.querySelectorAll('[data-t5a]').forEach(b => b.onclick = () => {
      const a = b.dataset.t5a; closeSheet();
      if (a === 'math') return t5Math();
      t5QuizDo(a === 'weak' ? 'cont' : a, a === 'weak' ? Q.weak && Q.weak.id : Q.next);
    });
  });
}
function t5LongPress() {
  const bar = document.getElementById('tabbar'), b = bar && bar.querySelector('[data-tab="study"]'); if (!b) return;
  let tm = null, fired = false;
  const start = () => { fired = false; clearTimeout(tm); tm = setTimeout(() => { fired = true; if (navigator.vibrate) navigator.vibrate(15); t5Sheet(); }, 480); };
  const stop = () => clearTimeout(tm);
  b.addEventListener('pointerdown', start); ['pointerup', 'pointerleave', 'pointercancel'].forEach(e => b.addEventListener(e, stop));
  b.addEventListener('contextmenu', e => e.preventDefault());
  bar.addEventListener('click', e => { if (fired && e.target.closest('[data-tab="study"]')) { e.stopPropagation(); e.preventDefault(); fired = false; } }, true);
}
// 기록 › 영어·수학 자리 (퀴즈 기록 카드가 들어오기 전 임시)
function t5LearnWait() {
  const b = document.getElementById('t5LearnWaitBody'); if (!b) return;
  const s = typeof quizSummary === 'function' ? quizSummary() : null;
  b.innerHTML = `<p class="insight">🇬🇧 영어 문법 퀴즈: ${s && s.tried ? `푼 횟수 ${s.tried}번 · 통과 ${s.passed}단원 · 오답 ${s.wrong}` : '아직 푼 기록이 없어요'}<br>➗ 수학: 준비 중</p>
    <p class="insight" style="color:var(--mute)">단원별 정답률·약한 유형 같은 자세한 기록이 이 자리에 들어와요.</p>`;
}

// ---- ⑥ 패턴 '더 보기'
function t5PatMoreInit() {
  const b = document.getElementById('t5PatMore'); if (!b) return;
  const paint = () => { const on = !!t5Get().patMore; b.innerHTML = `<span>${on ? '▾ 접기' : '▸ 더 보기'}</span><small>시험 시간 적응 · 컨디션과 공부</small>`; b.setAttribute('aria-expanded', on); };
  b.onclick = () => { t5Save({ patMore: !t5Get().patMore }); paint(); t5Apply('stats', false); if (data) render(data); };
  paint();
}

// ---- ⑤ 달력 '⚙️ 보기 설정' 접는 칸: 🎓 편입(원서·시험·발표·학원 모의고사) · 📝 토익 · 모의고사·디데이 · 쉬는 날 · 끝낸 할 일 수 (편입 일정 카드는 달력 카드 안으로)
// 저장: yp-t5.sched · toeic · marks · rest · done (모두 기본 켬), 펼침은 yp-t5.viewOpen
const t5SchOn = k => t5Get()[k] !== false;
if (typeof rmEvents === 'function') {
  const t5Ev0 = rmEvents;
  rmEvents = function () { const E = t5Ev0.apply(this, arguments); const P = t5SchOn('sched'), T = t5SchOn('toeic'); return E.filter(e => e.c === 'tc' ? T : P); };
}
const T5_VIEW = [['sched', 't5Sched', '🎓 편입 일정', '원서·시험·발표·학원 모의고사'], ['toeic', 't5Toeic', '📝 토익 일정', '접수 마감·시험·성적 발표'],
  ['marks', 't5Marks', '📝 모의고사 · 🎯 디데이', '내가 넣은 점수·디데이 표시'], ['rest', 't5Rest', '🌿 쉬는 날', '쉬는 날로 정한 요일 표시'], ['done', 't5Done', '③ 끝낸 할 일 수', '날짜 칸 아래 숫자']];
// 12-27 A안: 일정(편입 › 일정)과 기록 달력을 하나로 — 날짜 칸에 공부시간+일정, 누르면 그날 것
function t5CalBuild() {
  const grid = document.getElementById('calGrid'), cal = grid && grid.closest('section');
  if (!cal || document.getElementById('t5View')) return;
  const el = x => document.getElementById(x), h2 = cal.querySelector('h2');
  h2.removeAttribute('style'); h2.classList.add('t5-calh');
  h2.insertAdjacentHTML('beforeend', `<span class="t5-calbtns"><button type="button" class="btn primary" id="t5Add" aria-expanded="false">＋ 일정</button><button type="button" class="btn" id="t5ViewH">⚙️ 보기</button></span>`);
  h2.insertAdjacentHTML('afterend', `<div class="t5-view" id="t5View"><div id="t5ViewB" hidden>${T5_VIEW.map(([, id, name, why]) => `<label><span><b>${name}</b><small>${why}</small></span><input type="checkbox" class="sw" id="${id}" aria-label="${name} 보기"></label>`).join('')}</div></div>
    <div id="t5AddB" hidden></div>`);
  ['rmToeic', 'rmTerm'].forEach(x => { const c = el(x); if (c) { delete c.dataset.page; c.classList.add('t5-inner'); el('t5AddB').appendChild(c); } });
  el('t5AddB').insertAdjacentHTML('beforeend', `<div class="t5-addgo"><button type="button" class="btn" data-go="ddayCard">🎯 디데이 바꾸기 ›</button><button type="button" class="btn" data-go="secScore">📝 모의고사 점수 넣기 ›</button></div>`);
  el('t5AddB').querySelectorAll('[data-go]').forEach(b => b.onclick = () => { if (b.dataset.go === 'ddayCard') { location.hash = ''; setTimeout(() => { if (typeof pgShowPlan === 'function') pgShowPlan(); }, 200); return; } t5SetSub('stats', 'st'); t5Save({ cat: 'study' }); t5Focus = b.dataset.go; if (location.hash === '#stats') { t5Apply('stats', true); t5CatApply(); t5Route(); } else location.hash = '#stats'; });
  el('t5Add').onclick = () => { const b = el('t5AddB'); b.hidden = !b.hidden; el('t5Add').setAttribute('aria-expanded', !b.hidden); el('t5Add').textContent = b.hidden ? '＋ 일정' : '✕ 닫기'; };
  const rc = el('rmCal');
  if (rc) {
    delete rc.dataset.page; rc.classList.add('t5-inner');
    cal.insertAdjacentHTML('beforeend', '<button type="button" class="t5-goal" id="t5Goal" aria-expanded="false"></button>');
    cal.appendChild(rc); rc.classList.add('t5-off');
    el('t5Goal').onclick = () => { const o = rc.classList.toggle('t5-off'); el('t5Goal').setAttribute('aria-expanded', !o); };
  }
}
const t5EvName = e => e.c === 'ap' ? '접수' : e.c === 'ex' ? '시험' : e.c === 'rs' ? '발표' : e.c === 'tc' ? '토익' : /설명회/.test(e.title) ? '설명회' : '모의';
const t5DayEvents = day => typeof rmEvents === 'function' ? rmEvents().filter(e => !e.month && e.day === day) : [];
const t5Term = day => typeof rmTermOn === 'function' && rmTermOn(day);
function t5CalDecorate(d, ym, map, pending) {
  const grid = document.getElementById('calGrid'), today = d.period.end, marks = typeof calMarks === 'function' ? calMarks(d) : {};
  grid.querySelectorAll('button[data-d]').forEach(b => {
    const day = b.dataset.d, E = t5DayEvents(day), M = t5SchOn('marks') ? marks[day] || {} : {}, m = pending ? 0 : map[day] || 0, term = t5Term(day);
    const n = +b.firstChild.textContent, extra = (M.score ? 1 : 0) + (M.dday ? 1 : 0);
    b.firstChild.textContent = '';
    b.insertAdjacentHTML('afterbegin', `<em>${n}</em>${m ? `<s>${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}</s>` : ''}`);
    const lab = E.length ? `<u class="ev ${E[0].c}">${t5EvName(E[0])}${E.length + extra > 1 ? `+${E.length + extra - 1}` : ''}</u>` : !extra && term ? '<u class="ev term">학교</u>' : '';
    if (lab) { b.insertAdjacentHTML('beforeend', lab); const mk = b.querySelector('.mk'); if (mk) mk.remove(); }
    if (E.length || extra || term) { b.disabled = false; b.classList.add('has'); b.setAttribute('aria-label', `${b.getAttribute('aria-label')} ${[...E.map(e => e.title), M.score && '모의고사', M.dday && '디데이', term && '학교 시험 기간'].filter(Boolean).join(', ')}`); }
  });
  const base = grid.onclick;
  grid.onclick = e => {
    const b = e.target.closest('button'); if (!b || b.disabled || pending) return;
    base(e); t5CalDay(d, b.dataset.d);
  };
  const gb = document.getElementById('t5Goal');
  if (gb) {
    const cnt = typeof rmEvents === 'function' ? rmEvents().filter(x => x.day.slice(0, 7) === ym).length : 0;
    gb.innerHTML = `<span>🎯 ${+ym.slice(5)}월 목표 · 이번 달 일정 ${cnt}개</span><b>▾</b>`;
  }
  // 처음 열면 오늘 것을 아래에 보여 줌
  if (!pending) { const s = grid.querySelector(`button[data-d="${calSel || today}"]`); if (s && !s.disabled) s.click(); }
}
// 누른 날 아래 칸: 일정 줄 붙이기 (앞으로 올 날은 D-며칠)
function t5CalDay(d, day) {
  const box = document.getElementById('calDetail'), today = d.period.end, E = t5DayEvents(day);
  if (day > today) {
    const mk = typeof calMarks === 'function' && t5SchOn('marks') ? calMarks(d)[day] || {} : {};
    box.innerHTML = `<div class="dd-head"><b>${+day.slice(5, 7)}/${+day.slice(8)} (${wdOf(day)})</b><b>D-${Math.round((Date.parse(day) - Date.parse(today)) / 86400e3)}</b></div>` +
      (mk.dday ? `<div class="dd-time cd-mark">🎯 ${esc(mk.dday.title || '디데이')}</div>` : '') + (mk.score ? `<div class="dd-time cd-mark">📝 ${esc(mk.score.name)}</div>` : '');
  }
  const rows = E.map(e => `<div class="t5-ev"><i class="rm-dot ${e.c}"></i><span>${esc(e.title)}${e.ok ? '' : ' <small class="rm-guess">예상</small>'}</span>${e.sid ? `<button type="button" class="t5-evgo" data-sid="${e.sid}">자세히 ›</button>` : ''}</div>`).join('') +
    (t5Term(day) ? `<div class="t5-ev"><i class="rm-dot term"></i><span>학교 시험 기간 · 하루 목표 ${rmGet().term.pct}%</span></div>` : '');
  if (!rows) return;
  box.querySelector('.dd-head').insertAdjacentHTML('afterend', `<div class="t5-evs">${rows}</div>`);
  box.querySelectorAll('[data-sid]').forEach(x => x.onclick = () => rmSchoolSheet(x.dataset.sid));
}
function t5SchedInit() {
  const grid = document.getElementById('calGrid'), cal = grid && grid.closest('section'); if (!cal) return;
  t5CalBuild();
  const head = document.getElementById('t5ViewH');
  const paint = () => {
    const open = !!t5Get().viewOpen, off = T5_VIEW.filter(([k]) => !t5SchOn(k)).length;
    T5_VIEW.forEach(([k, id]) => { document.getElementById(id).checked = t5SchOn(k); });
    document.getElementById('t5ViewB').hidden = !open;
    head.setAttribute('aria-expanded', open);
    head.textContent = `⚙️ 보기${off ? ` · ${off}끔` : ''}`;
    ['marks', 'rest', 'done'].forEach(k => cal.classList.toggle('t5-no' + k, !t5SchOn(k)));
    document.body.classList.toggle('t5-nosched', !t5SchOn('sched') && !t5SchOn('toeic'));
  };
  const redo = () => {
    paint();
    grid.querySelectorAll('.rm-cm').forEach(x => x.remove());
    try {
      if (typeof data !== 'undefined' && data) renderCalendar(data);
      const ym = typeof rmCalYm !== 'undefined' && rmCalYm; if (typeof rmCalPaint === 'function' && ym) rmCalPaint(ym); if (typeof renderRmCal === 'function' && typeof data !== 'undefined' && data) renderRmCal(data, ym);
    } catch (e) { console.error(e); }
  };
  head.onclick = () => { t5Save({ viewOpen: !t5Get().viewOpen }); paint(); };
  T5_VIEW.forEach(([k, id]) => { const x = document.getElementById(id); x.onchange = () => { t5Save({ [k]: x.checked }); redo(); }; });
  paint();
}

// ---- ② 홈: '오늘 진도'를 한 줄로 (눌러서 펼치기). 공부 중('지금' 카드가 보일 때)엔 지금 카드 안 한 줄로
function t5BkSum(d) {
  const items = typeof todayItems === 'function' ? todayItems(d) : [], P = items.filter(x => ['book', 'test', 'lec'].includes(x.src));
  const n = k => P.filter(x => x.src === k).length, left = P.filter(x => !x.done).length;
  const parts = t5BkSum.parts(P);
  return { P, left, html: `<span class="hc-k">📚 오늘 진도</span><span>${parts || '진도'}${P.length ? ` · ${P.length - left}/${P.length}` : ''}${!left && P.length ? ' ✓' : ''}</span><span class="hc-go">›</span>` };
}
t5BkSum.parts = P => { const n = k => P.filter(x => x.src === k).length; return [n('book') && `교재 ${n('book')}`, n('lec') && `강의 ${n('lec')}`, n('test') && `단어 ${n('test')}`].filter(Boolean).join('·'); };
function t5HomeBooks(d) {
  if (!d || !d.period) return;
  const S = t5BkSum(d), now = document.getElementById('nowTodo'), nowOn = now && !now.hidden && now.innerHTML.trim();
  document.querySelectorAll('#homeBody .hc-books, #nightCard .hc-books').forEach(sec => {
    const head = sec.querySelector('.hc-row');
    if (head) { head.setAttribute('href', '#books'); head.innerHTML = S.html; }
    // 겹침 합치기 2: '오늘 진도' 줄은 숨기고, '오늘 할 일' 줄 끝에 '(교재·강의·단어 N 포함)'으로 합침
    const home = sec.closest('#nightCard, #homeBody'), trow = home && [...home.querySelectorAll('a.hc-row[href="#todo"]')].find(a => !sec.contains(a));
    sec.classList.toggle('t5-merged', !!trow);
    if (trow) {
      trow.querySelectorAll('.t5-inc').forEach(x => x.remove());
      const lab = S.P.length ? t5BkSum.parts(S.P) : '', v = trow.children[1];
      if (v && lab) v.insertAdjacentHTML('beforeend', `<small class="t5-inc"> ${lab} 포함</small>`);
    }
    let tg = sec.querySelector('.t5-bk-tg');
    if (!tg && head) { head.insertAdjacentHTML('afterend', '<button class="t5-bk-tg"></button>'); tg = sec.querySelector('.t5-bk-tg'); }
    const open = !!t5Get().homeBooks, list = sec.querySelector('[id=hcBooks]');
    if (list) list.classList.toggle('t5-off', !open);
    if (tg) { tg.textContent = open ? '▾ 접기' : `▸ 바로 체크 (${S.left}개 남음)`; tg.hidden = !S.left && !open; tg.onclick = () => { t5Save({ homeBooks: !open }); t5HomeBooks(d); }; }
    sec.classList.toggle('t5-off', !!(nowOn && sec.closest('#homeBody')));   // 지금 카드 안 줄과 겹치지 않게
  });
  if (nowOn && S.P.length) {
    let ln = now.querySelector('.t5-now-bk');
    if (!ln) { const f = now.querySelector('#ntAdd'); (f || now.lastElementChild).insertAdjacentHTML(f ? 'beforebegin' : 'afterend', '<a class="hc-row t5-now-bk" href="#books"></a>'); ln = now.querySelector('.t5-now-bk'); }
    ln.innerHTML = S.html;
    // 교재 다음 분량 제안: 여러 권이면 첫 권만
    const offers = [...now.querySelectorAll('.nt-offer')].filter(x => x.querySelector('[data-nbook]'));
    offers.slice(1).forEach(x => x.remove());
    if (offers.length > 1) { const w = offers[0].querySelector('.why'); if (w) w.textContent += ` · 외 ${offers.length - 1}권`; }
  }
}

// ---- ③ 할 일 아래 버튼 → '＋ 더하기' · '⋯'
let t5TdMenu = '';
function t5TodoBtns() {
  const wrap = document.querySelector('#secToday .td-btns'); if (!wrap) return;
  const B = id => document.getElementById(id);
  const plus = [...(planRange === 7 ? [] : [['qaRow', '✏️ 직접 적기']]), ['tdRpt', '🔁 반복 할 일'], ['t5Paste', '📥 코치 계획 붙여 넣기']];
  const dots = [['tdCopy', '📋 남은 할 일 복사'], ['tdMoveAll', '⏭ 남은 것 내일로']];
  [...wrap.children].forEach(b => { if (b.id && b.id.startsWith('t5')) return; b.classList.toggle('t5-off', !/닫기/.test(b.textContent)); });
  if (!B('t5Plus')) wrap.insertAdjacentHTML('beforeend', `<button class="btn primary t5-plus" id="t5Plus">＋ 더하기</button><button class="btn t5-dots" id="t5Dots" aria-label="더 보기">⋯</button><div class="t5-menu" id="t5Menu" hidden></div>`);
  const menu = B('t5Menu');
  const show = kind => {
    t5TdMenu = t5TdMenu === kind ? '' : kind;
    const L = (t5TdMenu === 'plus' ? plus : t5TdMenu === 'dots' ? dots : []).filter(([id]) => id === 't5Paste' ? B('secPaste') : B(id));
    menu.hidden = !L.length;
    menu.innerHTML = L.map(([id, t]) => `<button data-t5m="${id}">${id === 'tdMore' ? B(id).textContent.replace(/^＋ 더 넣기/, '＋ 할 일 제안에서 더 넣기') : id === 'tdMoveAll' ? B(id).textContent : t}</button>`).join('');
    menu.querySelectorAll('[data-t5m]').forEach(x => x.onclick = () => {
      const id = x.dataset.t5m; t5TdMenu = '';
      if (id === 't5Paste') { const p = B('secPaste'); p.classList.remove('t5-pop'); menu.hidden = true; p.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
      if (id === 'qaRow') { menu.hidden = true; document.getElementById('secToday').classList.add('hp-qa'); B('qaIn').focus(); return; }
      B(id).click();
    });
  };
  B('t5Plus').onclick = () => show('plus'); B('t5Dots').onclick = () => show('dots');
  if (t5TdMenu) { const k = t5TdMenu; t5TdMenu = ''; show(k); }
}

// ---- ⑦ 설정: 묶음마다 접기 (맨 위 '바뀐 점'은 펼친 채). 찾기 칸에 쓰면 다 펼침
const t5SetOpen = new Set();
function t5SetFold() {
  const sb = document.getElementById('setBody'); if (!sb) return;
  sb.querySelectorAll('.set-group').forEach(g => {
    if (g.id === 'sChangelog' || g.dataset.t5f) return;
    const h = g.querySelector('h3'); if (!h) return;
    const key = h.textContent.replace(/\s+/g, ' ').trim().slice(0, 12);
    g.dataset.t5f = key; g.classList.add('t5-fold'); g.classList.toggle('t5-open', t5SetOpen.has(key));
    h.setAttribute('role', 'button'); h.tabIndex = 0;
    h.onclick = () => { const on = !g.classList.contains('t5-open'); g.classList.toggle('t5-open', on); if (on) t5SetOpen.add(key); else t5SetOpen.delete(key); };
  });
}

// ---- 시작
document.addEventListener('DOMContentLoaded', () => {
  t5LongPress(); t5PatMoreInit();
  const sp = document.getElementById('secPaste'); if (sp) sp.classList.add('t5-pop');
  ['keys-todo', 'todoChips'].forEach(x => { const el = document.getElementById(x); if (el) el.dataset.sub = 'plan'; });   // 할 일 숫자·과목 칩은 할 일 토글에만
  window.addEventListener('hashchange', t5Route); t5Route();
  ['todo', 'study', 'stats'].forEach(p => t5Apply(p));
  const sb = document.getElementById('setBody');
  if (sb) new MutationObserver(t5SetFold).observe(sb, { childList: true });
  const sf = document.getElementById('setFind');
  if (sf && sb) sf.addEventListener('input', () => sb.classList.toggle('t5-finding', !!sf.value.trim()));
  window.addEventListener('storage', e => { if (e.key && e.key.startsWith('gq2-')) t5RenderLearn(); });
  t5RenderLearn();
});
// 화면을 다시 그릴 때마다 손볼 곳 (render 감싸기)
if (typeof renderTodayList === 'function') {
  const t5Td0 = renderTodayList;
  renderTodayList = function () { const r = t5Td0.apply(this, arguments); try { t5TodoBtns(); } catch (e) { console.error(e); } return r; };
}
if (typeof renderNowTodo === 'function') {
  const t5Now0 = renderNowTodo;
  renderNowTodo = function (d) { const r = t5Now0.apply(this, arguments); try { t5HomeBooks(d); } catch (e) { console.error(e); } return r; };
}
if (typeof renderHomeCard === 'function') {
  const t5Hc0 = renderHomeCard;
  renderHomeCard = function (d) { const r = t5Hc0.apply(this, arguments); try { t5HomeBooks(d); } catch (e) { console.error(e); } return r; };
}
if (typeof drawCal === 'function') {
  const t5Cal0 = drawCal;
  drawCal = function (d, ym, map, pending) { const r = t5Cal0.apply(this, arguments); try { t5SchedInit(); t5CalDecorate(d, ym, map, pending); } catch (e) { console.error(e); } return r; };
}

// ---- 12-27 📊 기록 › 통계: 패턴·공부까지 한 파트로 합치고, 길게 내리지 않게 카테고리 버튼으로 나눔 (새 창 없이 같은 화면에서 전환)
const T5_CATS = [['sum', '📊 한눈에'], ['where', '⏱ 어디서'], ['time', '🕒 패턴'], ['study', '📒 공부'], ['grow', '🌱 성장 기록']];
function t5CatOf(el) {
  const id = el.id || '', sub = el.dataset.sub;
  if (sub === 'pat') return 'time';
  if (sub === 'learn') return 'study';
  if (id === 'lsSubj') return 'sum';   // 12-27 따로 있던 '📚 과목별'은 📊 한눈에 › 공부 분석 › 과목별로 합침(화면에서만 뺌, 기록은 그대로)
  if (id === 'secAtSrc' || id === 'secTmEdit') return 'where';
  if (id === 't5Cheer' || id === 't5Grow') return 'grow';
  return 'sum';   // lsStat·이번 주 한 장·이번 달 결산·일별 공부시간 + 새로 생긴 카드
}
function t5CatApply() {
  const pg = document.getElementById('page-stats'); if (!pg) return;
  let bar = pg.querySelector(':scope > .t5-cat');
  if (!bar) {
    bar = document.createElement('div'); bar.className = 't5-cat'; bar.setAttribute('role', 'tablist');
    bar.innerHTML = T5_CATS.map(([id, nm]) => `<button data-cat="${id}" role="tab">${nm}</button>`).join('');
    bar.querySelectorAll('button').forEach(b => b.onclick = () => { t5Save({ cat: b.dataset.cat }); t5CatApply(); window.scrollTo(0, 0); if (typeof data !== 'undefined' && data && typeof render === 'function') { try { render(data); } catch (e) { console.error(e); } } });
  }
  const seg = pg.querySelector(':scope > .t5-seg');
  if (seg && seg.nextElementSibling !== bar) seg.after(bar);
  const on = t5Sub('stats') === 'st', S = t5Get();
  const cur = T5_CATS.some(c => c[0] === S.cat) ? S.cat : 'sum';
  bar.classList.toggle('t5-off', !on);
  bar.querySelectorAll('button').forEach(b => { const o = b.dataset.cat === cur; b.classList.toggle('on', o); b.setAttribute('aria-selected', o); });
  pg.querySelectorAll(':scope > [data-sub]').forEach(el => el.classList.toggle('t5-catoff', on && t5CatOf(el) !== cur));
  const gseg = document.getElementById('seg');   // 기간 고르기: 📒 공부·🌱 성장 기록엔 필요 없음
  if (gseg && location.hash.slice(1) === 'stats' && on) gseg.classList.toggle('t5-off', cur === 'study' || cur === 'grow');
}
window.addEventListener('tabsub', e => { if (e.detail.page === 'stats') t5CatApply(); });
window.addEventListener('hashchange', () => setTimeout(t5CatApply, 0));
window.addEventListener('load', () => setTimeout(t5CatApply, 400));
