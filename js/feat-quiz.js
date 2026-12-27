// ✏️ 문법 단계 퀴즈: 영어 학습기(Claude 아티팩트)를 앱 안에서 그대로 보여 줌
// - 퀴즈 파일은 quiz/ 폴더에 아티팩트 그대로(복사본). 이 파일은 그걸 앱 화면에 끼워 넣기만 함 → 학습기가 바뀌어도 이 파일은 안 고쳐도 됨
// - 페이지 #quiz (PAGES는 app.js), 더보기 판에 추가, 할 일 페이지에 요약 카드
// - 기록은 퀴즈가 폰에 직접 저장: gq2-state(단원 통과) · gq2-att(풀이 기록) — 앱은 읽기만
const QUIZ_SRC = 'quiz/index.html';

function quizRead(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }
function quizSummary() {
  const st = quizRead('gq2-state') || {}, att = quizRead('gq2-att') || [];
  const prog = st.progress || {}, passed = Object.values(prog).filter(p => p && p.passed).length;
  const now = new Date(), d0 = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const today = att.filter(a => a && a.ts >= d0), last = att[0];
  // 오답노트 수: 문항별 가장 최근 결과가 오답인 것 (퀴즈의 오답노트와 같은 규칙)
  const lastBy = {};
  att.slice().sort((a, b) => a.ts - b.ts).forEach(a => (a.answers || []).forEach(r => { lastBy[r.qid] = r.ok; }));
  const wrong = Object.values(lastBy).filter(ok => !ok).length;
  return { passed, today: today.length, last, wrong, tried: att.length };
}

(function quizSetup() {
  const anchor = document.querySelector('[data-page]');
  if (!anchor) return;
  const holder = anchor.parentNode;

  // 1) 퀴즈 페이지: 아티팩트를 그대로 띄우는 틀
  const page = document.createElement('section');
  page.dataset.page = 'quiz'; page.dataset.ord = '0'; page.className = 'quiz-wrap'; page.id = 'secQuiz';
  page.innerHTML = `<iframe id="quizFrame" title="문법 단계 퀴즈" loading="lazy"></iframe>
    <a class="btn-qprint" href="./qprint.html">🖨️ 문제지 인쇄 <small>목차별로 골라 A4 + 답안지</small></a>
    <p class="quiz-note">영어 학습기와 같은 퀴즈예요. 앱에서 푼 기록은 이 폰에만 저장돼요. AI 문항 만들기는 Claude 앱에서만 돼요.</p>`;
  holder.appendChild(page);
  page.querySelector('iframe').addEventListener('load', () => quizTheme());   // iframe이 다시 읽혀도 앱 스타일(appStyle)이 빠지지 않게 로드마다 붙임

  // 2) 할 일 페이지 요약 카드
  const card = document.createElement('section');
  card.dataset.page = 'todo'; card.dataset.ord = '1.8'; card.className = 'card'; card.id = 'secQuizSum';
  card.innerHTML = `<h2>✏️ 문법 단계 퀴즈 <small>영어 학습기</small></h2><div id="quizSumBody"></div>`;
  holder.appendChild(card);

  // 2-1) ⏱ 『문법 기출 1단계』 TEST 세트 시간 (12-21 제안 9) — 학습 › 영어, 퀴즈 바로 아래
  const gt = document.createElement('section');
  gt.dataset.page = 'quiz'; gt.dataset.ord = '0.5'; gt.className = 'card gt'; gt.id = 'secGtest';
  gt.innerHTML = `<h2>⏱ 기출 1단계 TEST <small>한 세트 시간 재고 지난번과 비교</small></h2><div id="gtBody"></div>`;
  holder.appendChild(gt);

  // 3) 더보기 판에 넣기 (MORE는 extras.js)
  if (typeof MORE !== 'undefined' && !MORE.includes('quiz')) MORE.splice(Math.max(0, MORE.indexOf('settings')), 0, 'quiz');
})();

function quizSumText(s) {
  if (!s.tried) return '아직 안 풀었어요';
  return `통과 ${s.passed}단원 · 오늘 ${s.today}번${s.wrong ? ` · 오답 ${s.wrong}` : ''}`;
}
function quizRenderSum() {
  const s = quizSummary(), box = document.getElementById('quizSumBody');
  if (box) {
    const last = s.last ? `최근 ${esc(s.last.unitName || '')} ${s.last.score}/${s.last.total}${s.last.passed ? ' 통과 ✓' : ''}` : '단원 순서대로 풀고, 기준 이상 맞히면 다음 단원이 열려요.';
    box.innerHTML = `<div class="quiz-sum"><div><b>${quizSumText(s)}</b><div class="quiz-sub">${last}</div></div>
      <button class="btn-quiz" id="quizGo">${s.tried ? '이어서 풀기' : '풀어 보기'}</button></div>`;
    document.getElementById('quizGo').onclick = () => { location.hash = 'quiz'; };
  }
  const tile = document.getElementById('gv-quiz');
  if (tile) tile.textContent = quizSumText(s);
}

// 앱 테마(밝은/어두운)를 퀴즈에도 맞추고, 퀴즈 제목은 앱 머리글과 겹치니 숨김
function quizTheme() {
  const f = document.getElementById('quizFrame'), doc = f && f.contentDocument;
  if (!doc || !doc.documentElement) return;
  doc.documentElement.dataset.theme = document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
  if (!doc.getElementById('appStyle')) {
    const st = doc.createElement('style'); st.id = 'appStyle';
    st.textContent = 'header h1{display:none} header{padding-top:10px}'
      // 좁은 폰: 위 메뉴 글이 두 줄로 깨지지 않게, 단원 줄의 '풀기' 버튼은 글 아래 한 줄로(진행 막대 글씨 겹침 막기)
      + ' body{word-break:keep-all;overflow-wrap:anywhere} .nav{overflow-x:auto;scrollbar-width:none} .nav button{white-space:nowrap;padding:0 8px}'
      + ' @media (max-width:420px){.nav button{font-size:13px;padding:0 6px;flex:1 0 auto}}'
      // 단원 줄 막대 이름('카드 0% 이론 0% 연습 0% 기출 100%')이 서로 붙거나 '풀기' 버튼에 가리지 않게:
      // 퀴즈 폭 520px 이하(폰·큰 글씨·좁은 창)면 버튼을 글 아래 한 줄로, 이름은 넘치면 칸 안에서 줄바꿈
      + ' @media (max-width:520px){.u{grid-template-columns:34px minmax(0,1fr);gap:10px} .u .go{grid-column:1/-1;width:100%}}'
      + ' .kbars{column-gap:8px} .kbars>*{min-width:0} .kbl{font-size:11px;white-space:normal;line-height:1.25}'
      // 목차의 작은 버튼('하나씩 고르기', '단원 자세히', 세부 칩)을 마우스·손가락으로 누르기 쉽게 높이 28px 이상
      + ' .u .tocx{padding:6px 2px;margin-top:0;min-height:28px;box-sizing:border-box;display:inline-flex;align-items:center} .kch{min-height:28px;padding:4px 10px}';
    (doc.head || doc.documentElement).appendChild(st);
  }
}
let QZ_LAND_H = 0;
function quizFit() {
  const f = document.getElementById('quizFrame');
  if (!f || f.offsetParent === null) return;
  const bar = document.getElementById('tabbar') || document.querySelector('.tabbar');
  // 12-21: 위 고정 머리글(.top)·오늘 영어 막대(#tenBar)·아래 탭 바 사이에 퀴즈가 딱 맞게 → 학습기 아래 고정 '다음'이 탭 바에 안 가려짐
  const top = document.querySelector('.top'), tb = document.getElementById('tenBar');
  const cover = (top ? top.offsetHeight : 0) + (tb && tb.offsetParent ? tb.offsetHeight + 8 : 0);
  const h = window.innerHeight - (bar ? bar.offsetHeight : 0) - cover - 12;
  f.style.height = (QZ_LAND_H || Math.max(420, h)) + 'px';   // 목차 첫 화면은 내용 높이만큼만(빈 곳에서 스크롤이 갇히지 않게)
}
function quizShow() {
  const on = location.hash.slice(1) === 'quiz';
  if (on) {
    const f = document.getElementById('quizFrame');
    if (f && !f.getAttribute('src')) { f.onload = () => { quizTheme(); quizFit(); }; f.setAttribute('src', QUIZ_SRC); }
    requestAnimationFrame(quizFit);
  } else quizRenderSum();
}
// (12-27) 영어 학습기 목차·풀이는 새 화면처럼 앱 전체를 덮음 → 스크롤은 하나만
function quizFull(on) {
  const f = document.getElementById('quizFrame'); if (!f) return;
  const sec = document.getElementById('secQuiz');
  on = on && !!sec && sec.offsetParent !== null;   // 학습 › 영어에 학습기가 보일 때만
  if (!document.getElementById('qzFullStyle')) {
    const st = document.createElement('style'); st.id = 'qzFullStyle';
    st.textContent = '#quizFrame.qz-full{position:fixed!important;left:0;top:env(safe-area-inset-top,0px);width:100%!important;max-width:none;height:calc(100% - env(safe-area-inset-top,0px))!important;margin:0;border:0;border-radius:0;z-index:9999;background:var(--bg);box-shadow:0 -80px 0 var(--bg)} html.qz-lock,html.qz-lock body{overflow:hidden} html.qz-lock .page{animation:none!important;transform:none!important}';
    document.head.appendChild(st);
  }
  f.classList.toggle('qz-full', on);
  document.documentElement.classList.toggle('qz-lock', on);
}
window.addEventListener('message', e => {
  const f = document.getElementById('quizFrame');
  if (f && e.source === f.contentWindow && e.origin === location.origin && e.data && 'gqFull' in e.data) { QZ_LAND_H = +e.data.gqH || 0; quizFull(!!e.data.gqFull); quizFit(); }
});
function quizFullSync() {
  const f = document.getElementById('quizFrame'), d = f && f.contentDocument;
  quizFull(!!(d && d.body && d.body.classList.contains('full')));
}
['hashchange', 'tabsub'].forEach(ev => window.addEventListener(ev, () => setTimeout(quizFullSync, 0)));
window.addEventListener('hashchange', quizShow);
window.addEventListener('resize', quizFit);
window.addEventListener('storage', e => { if (e.key && e.key.startsWith('gq2-')) quizRenderSum(); });   // 퀴즈에서 풀면 바로 반영
new MutationObserver(quizTheme).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
window.addEventListener('load', () => { quizRenderSum(); quizShow(); });

// ③ 퀴즈 약한 단원 → 『김영편입 문법 기출 1단계』 같은 단원 TEST를 오늘 할 일 제안에 (extraSuggest 감쌈)
//   약한 단원 = 시험 풀이가 있는 단원 중 아직 통과 못 했거나 정답률 85% 미만, 정답률 낮은 순. 최대 2개.
//   기출 1단계 단원별 TEST 수 = 빈출도(quiz/bank.js FREQ와 같은 근거: 3·2·1세트)
const QZ_GICHUL = { U1: ['동사와 문형', 3], U2: ['시제', 3], U3: ['수동태', 2], U4: ['조동사', 1], U5: ['가정법', 1], U6: ['부정사', 1], U7: ['동명사', 1], U8: ['분사', 2],
  U9: ['접속사', 2], U10: ['관계사', 3], U11: ['명사·관사', 1], U12: ['대명사', 1], U13: ['형용사', 1], U14: ['부사', 1], U15: ['비교', 2], U16: ['전치사', 1], U17: ['일치', 3], U18: ['병치', 2], U19: ['도치', 1] };
function quizWeakUnits() {
  const att = (quizRead('gq2-att') || []).filter(a => a && a.mode === 'test' && a.counted !== false), prog = (quizRead('gq2-state') || {}).progress || {};
  const by = {};
  att.forEach(a => { const u = by[a.unit] = by[a.unit] || { id: a.unit, name: a.unitName, s: 0, t: 0 }; u.s += a.score; u.t += a.total; });
  return Object.values(by).filter(u => QZ_GICHUL[u.id] && u.t).map(u => Object.assign(u, { rate: Math.round(u.s / u.t * 100), passed: !!(prog[u.id] && prog[u.id].passed) }))
    .filter(u => !u.passed || u.rate < 85).sort((a, b) => (a.passed - b.passed) || (a.rate - b.rate)).slice(0, 2);
}
// ⑦ 문법 오답 → 같은 단원 『문법 기출 1단계』 TEST에서 비슷한 함정 3문제 다시 보기 (오늘 할 일 제안)
//   오답 = 문항별 가장 최근 결과가 오답(학습기 오답노트와 같은 기준), 마지막으로 틀린 지 14일 안.
//   함정 이름은 학습기 quiz/bank.js·bank2.js의 HOT(단원별 함정 묶음)에서 찾음. 앱은 bank.js를 한 번 읽어 yp-qz-hot에 저장.
//   한 함정은 처음 제안한 날부터 3일 동안만 나옴(그 뒤 또 틀리면 다시). 한 단원에 1개, 최대 2개, 틀린 수 많은 순 → 최근 순.
//   그 단원 TEST 전체를 이미 권하면(약한 단원) 따로 줄을 만들지 않고 그 줄 이름 끝에 (특히 '함정')을 붙임.
//   이유 칸(.why)은 한 줄로 나오므로 짧게, 함정 이름은 할 일 이름 쪽에.
let QZ_HOT = (quizRead('yp-qz-hot') || {}).hot || null;
// (12-21 속도) quiz/bank.js는 앱에서 한 번만 받아 한 번만 읽음: 여기(함정 이름)·feat-tabs5.js t5Bank·learn-stats.js lsLoadBank가 같이 씀
//   돌려주는 w는 여러 곳이 같이 보니 고치지 말고 읽기만 (window.BANK에 넣을 땐 learn-stats가 복사본을 씀)
let QZ_BANK_P = null;
function quizBank() {
  if (!QZ_BANK_P) QZ_BANK_P = fetch('quiz/bank.js').then(r => r.ok ? r.text() : Promise.reject(r.status)).then(t => {
    const w = {}; new Function('window', t)(w); Object.defineProperty(w, '_len', { value: t.length }); return w;
  });
  return QZ_BANK_P;
}
// (12-21) U9~U20 함정 이름은 quiz/bank2.js에 있음 → bank2.js도 읽어 합침(복사본에 돌려서 quizBank 결과는 그대로 둠)
function quizLoadHot() {
  Promise.all([quizBank(), fetch('quiz/bank2.js').then(r => r.ok ? r.text() : '').catch(() => '')]).then(([w, t2]) => {
    const t = { length: w._len + t2.length };
    if (!w.HOT) return;
    const W2 = { BANK: [].concat(w.BANK || []), DIFF: Object.assign({}, w.DIFF), HOT: Object.assign({}, w.HOT), FREQ: Object.assign({}, w.FREQ), PLANNED: w.PLANNED };
    if (t2) { try { new Function('window', t2)(W2); } catch (e) { console.warn('quiz HOT2', e); } }
    const hot = {};
    Object.entries(W2.HOT).forEach(([u, arr]) => arr.forEach(([name, ids]) => ids.forEach(x => { hot[u + '-' + x] = name; })));
    QZ_HOT = hot;
    try { localStorage.setItem('yp-qz-hot', JSON.stringify({ n: t.length, hot })); } catch (e) {}
  }).catch(e => console.warn('quiz HOT', e));
}
function quizTrapShort(name) { const s = String(name).split(/[:(]/)[0].trim(); return s.length > 20 ? s.slice(0, 19) + '…' : s; }
function quizTrapWrong(now) {
  if (!QZ_HOT) return [];
  now = now || Date.now();
  const last = {};
  (quizRead('gq2-att') || []).filter(a => a && (!a.book || a.book === 'kimyoung')).sort((x, y) => x.ts - y.ts)
    .forEach(a => (a.answers || []).forEach(r => { last[r.qid] = { ok: r.ok, ts: a.ts }; }));
  const by = {};
  Object.entries(last).forEach(([qid, v]) => {
    if (v.ok || now - v.ts > 14 * 864e5) return;
    const u = qid.slice(0, qid.indexOf('-')), name = QZ_HOT[qid];
    if (!name || !QZ_GICHUL[u]) return;
    const k = u + '|' + name, g = by[k] = by[k] || { u, name, n: 0, ts: 0 };
    g.n++; g.ts = Math.max(g.ts, v.ts);
  });
  const seen = quizRead('yp-qz-trap') || {}, keep = {};
  const out = Object.entries(by).map(([k, g]) => {
    let first = seen[k];
    if (!first || g.ts > first) first = now;   // 처음이거나, 제안한 뒤 또 틀렸으면 다시 3일
    keep[k] = first;
    return Object.assign(g, { k, first });
  }).filter(g => now - g.first < 3 * 864e5)
    .sort((a, b) => b.n - a.n || b.ts - a.ts).filter((g, i, a) => a.findIndex(x => x.u === g.u) === i)
    .map(g => ({ title: `문법 기출 1단계 · ${QZ_GICHUL[g.u][0]} TEST · '${quizTrapShort(g.name)}' 함정 3문제 다시 보기`,
      why: `퀴즈 오답 ${g.n}문제`, u: g.u, name: g.name, n: g.n }));
  try { localStorage.setItem('yp-qz-trap', JSON.stringify(keep)); } catch (e) {}
  return out;
}
window.addEventListener('load', () => setTimeout(quizLoadHot, 1500));
// ⑦-2 (12-21 제안 5) 함정 할 일 옆 '▶ 바로 풀기': 영어 학습기를 열어 그 함정 문제만 풂(학습기 window.GQ.point)
function quizTrapFromTitle(t) {
  const m = String(t || '').match(/^문법 기출 1단계 · (.+?) TEST(?: 0\d~0\d| 01)?(?: · '(.+?)' 함정 3문제 다시 보기|\s*\(특히 '(.+?)' 함정\))$/);
  if (!m || !QZ_HOT) return null;
  const u = Object.keys(QZ_GICHUL).find(k => QZ_GICHUL[k][0] === m[1]), sh = m[2] || m[3];
  if (!u) return null;
  const names = new Set(Object.entries(QZ_HOT).filter(([q]) => q.startsWith(u + '-')).map(([, n]) => n));
  const name = [...names].find(n => quizTrapShort(n) === sh);
  return name ? { u, name } : null;
}
function quizOpenTrap(u, name) {
  location.hash = 'quiz';
  let n = 0;
  const tryIt = () => {
    const f = document.getElementById('quizFrame'), w = f && f.getAttribute('src') && f.contentWindow;
    if (w && w.GQ && w.GQ.point && w.document.querySelector('#view') && w.document.querySelector('#view').children.length) { w.GQ.ensure().then(() => { w.GQ.point(u, name); }); return; }
    if (++n < 60) setTimeout(tryIt, 250);
  };
  setTimeout(tryIt, 150);
}
// <button>이면 .sug·.ti-row의 버튼 모양 규칙(고정 폭)을 받아 글씨가 넘쳐서 span role=button으로 씀
const QZ_TRAP_BTN = t => `<span role="button" tabindex="0" class="qz-trap" data-qtrap="${esc(t)}" aria-label="이 함정 문제 바로 풀기">▶ 바로 풀기</span>`;
if (typeof itemRow === 'function') {
  const _qzItemRow = itemRow;
  itemRow = function (it, del) {
    const h = _qzItemRow(it, del);
    if (it.done || !quizTrapFromTitle(it.title)) return h;
    const i = h.indexOf('</label>');
    return i < 0 ? h : h.slice(0, i) + QZ_TRAP_BTN(it.title) + h.slice(i);
  };
}
// 할 일 제안 줄(.sug)은 그려진 뒤에 버튼을 붙임
function quizTrapDeco(root) {
  (root || document).querySelectorAll('.sug:not([data-qtd])').forEach(r => {
    r.dataset.qtd = '1';
    const add = r.querySelector('button[data-add],button[data-day]'), t = add && (add.dataset.add || add.dataset.t);
    const ttl = r.children[1];   // 제목 칸 안에 붙임(.sug 줄은 칸 수가 정해져 있어 따로 칸을 늘리면 줄이 깨짐)
    if (t && ttl && quizTrapFromTitle(t)) ttl.insertAdjacentHTML('beforeend', ' ' + QZ_TRAP_BTN(t));
  });
}
new MutationObserver(ms => { if (ms.some(m => m.addedNodes.length)) quizTrapDeco(); }).observe(document.documentElement, { childList: true, subtree: true });
const qzTrapGo = e => {
  const b = e.target.closest && e.target.closest('[data-qtrap]'); if (!b || (e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ')) return;
  e.preventDefault(); e.stopPropagation();
  const t = quizTrapFromTitle(b.dataset.qtrap); if (t) quizOpenTrap(t.u, t.name);
};
document.addEventListener('click', qzTrapGo, true); document.addEventListener('keydown', qzTrapGo, true);
(function () { const st = document.createElement('style'); st.textContent = '.qz-trap{display:inline-flex;align-items:center;white-space:nowrap;font-size:12px;font-weight:600;min-height:30px;padding:0 10px;margin:2px 0;vertical-align:middle;border-radius:999px;border:1px solid var(--blue);color:var(--blue);background:transparent;cursor:pointer}'; document.head.appendChild(st); })();
// ⑤ 과목 칸 누르면 학습기를 그 칸(문법·논리·독해·어휘·숙어)으로 열기: 학습기 안 칸 버튼을 대신 눌러 줌
function quizOpenCat(c) {
  location.hash = 'quiz';
  let n = 0;
  const tryIt = () => {
    const f = document.getElementById('quizFrame'), doc = f && f.getAttribute('src') && f.contentDocument;
    const b = doc && doc.querySelector(`#cats [data-cat="${c}"]`);
    if (b) { b.click(); return; }
    if (++n < 40) setTimeout(tryIt, 200);
  };
  setTimeout(tryIt, 150);
}
// ⑧ 30 CODE 하는 날엔 학습기 논리 다음 단원 한 세트를 같이 (논리 책 cat-logic, 아직 통과 못 한 첫 단원부터 하루 한 단원씩)
const QZ_LOGIC = ['L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7', 'L8'];
function quizNextLogic() { const p = (quizRead('gq2-state-cat-logic') || {}).progress || {}; return QZ_LOGIC.findIndex(id => !(p[id] && p[id].passed)); }
if (typeof extraSuggest === 'function') {
  const _qzExtraSuggest = extraSuggest;
  extraSuggest = function (d, days, push) {
    const codeDays = {};
    try { _qzExtraSuggest(d, days, (day, text, sub, ...rest) => { if (/CODE/.test(text) && !codeDays[day]) codeDays[day] = sub; push(day, text, sub, ...rest); }); } catch (e) { console.warn(e); }
    try {
      const traps = quizTrapWrong(), weak = quizWeakUnits();
      weak.forEach(u => {
        const [ch, n] = QZ_GICHUL[u.id], t = traps.find(x => x.u === u.id);
        push(days[0], `문법 기출 1단계 · ${ch} TEST ${n > 1 ? `01~0${n}` : '01'}${t ? ` (특히 '${quizTrapShort(t.name)}' 함정)` : ''}`, '문법', `퀴즈 약한 단원 (정답률 ${u.rate}%)`, 'next', 3);
      });
      // ⑥ 목표 정답률에 못 미친 과목 칸 → 오늘 그 칸 한 세트
      const under = typeof lsCatGoalRows === 'function' ? lsCatGoalRows().filter(g => g.under) : [];
      under.forEach(g => push(days[0], `영어 학습기 · ${g.c} 한 세트`, g.c === '어휘·숙어' ? '어휘' : g.c, `칸 정답률 ${g.p}% · 목표 ${g.goal}%`, 'next', 3));
      traps.filter(t => !weak.some(u => u.id === t.u)).slice(0, 2).forEach(t => push(days[0], t.title, '문법', t.why, 'next', 2));   // TEST 전체를 이미 권한 단원은 위 줄 이유에만
      let k = quizNextLogic();
      if (k >= 0) days.forEach(day => {
        if (!codeDays[day] || k >= QZ_LOGIC.length) return;
        if (day === days[0] && under.some(g => g.c === '논리')) return;   // 오늘 이미 논리 한 세트가 있으면 겹치지 않게
        push(day, `영어 학습기 · 논리 ${QZ_LOGIC[k]} 한 세트`, codeDays[day], '30 CODE 하는 날 같이', 'next', 2);
        k++;
      });
    } catch (e) { console.warn(e); }
  };
}

// ---- ⏱ 『김영편입 문법 기출 1단계』 TEST 세트 시간 (12-21 제안 9)
//   종이 교재를 풀 때 ▶ 시작 → ■ 끝(또는 분 직접 적기). 같은 단원·같은 TEST 지난 기록과 비교(없으면 그 단원 평균).
//   저장: yp-gtest [{date, ts, u, t, min}] (최근 200개), 재는 중: yp-gtest-run {u, t, ts}
if (typeof BK_NAMES === 'object') Object.assign(BK_NAMES, { 'yp-gtest': '기출 TEST 시간' });
function gtList() { return quizRead('yp-gtest') || []; }
function gtSave(L) { try { localStorage.setItem('yp-gtest', JSON.stringify(L.slice(-200))); } catch (e) {} }
function gtRun() { return quizRead('yp-gtest-run'); }
function gtPick() {   // 기본 단원: 재는 중 → 약한 단원 → 마지막 기록 → U2
  const r = gtRun(); if (r) return r;
  const w = typeof quizWeakUnits === 'function' ? quizWeakUnits()[0] : null; if (w) return { u: w.id, t: 1 };
  const L = gtList(); return L.length ? { u: L[L.length - 1].u, t: L[L.length - 1].t } : { u: 'U2', t: 1 };
}
let gtSel = null, gtTick = null;
const gtFmt = m => m >= 1 ? `${Math.floor(m)}분${Math.round((m % 1) * 60) ? ` ${Math.round((m % 1) * 60)}초` : ''}` : `${Math.round(m * 60)}초`;
function gtCompare(rec, L) {
  const prev = L.filter(x => x !== rec && x.ts < rec.ts && x.u === rec.u);
  const same = prev.filter(x => x.t === rec.t);
  const base = same.length ? same[same.length - 1].min : prev.length ? prev.reduce((a, x) => a + x.min, 0) / prev.length : null;
  if (base == null) return '첫 기록이에요';
  const d = rec.min - base, by = same.length ? '지난번' : '이 단원 평균';
  if (Math.abs(d) < 0.5) return `${by}(${gtFmt(base)})과 비슷해요`;
  return d < 0 ? `${by}(${gtFmt(base)})보다 ${gtFmt(-d)} 빨라요 👍` : `${by}(${gtFmt(base)})보다 ${gtFmt(d)} 더 걸렸어요`;
}
function gtRender() {
  const box = document.getElementById('gtBody'); if (!box) return;
  gtSel = gtSel || gtPick();
  const r = gtRun(), L = gtList(), n = (QZ_GICHUL[gtSel.u] || [, 3])[1] || 1;
  const opts = Object.keys(QZ_GICHUL).map(k => `<option value="${k}" ${k === gtSel.u ? 'selected' : ''}>${k} ${QZ_GICHUL[k][0]}</option>`).join('');
  const tops = Array.from({ length: Math.max(n, 3) }, (_, i) => `<option value="${i + 1}" ${i + 1 === +gtSel.t ? 'selected' : ''}>TEST ${String(i + 1).padStart(2, '0')}</option>`).join('');
  const recent = L.slice(-4).reverse();
  box.innerHTML = `<div class="gt-row"><select id="gtU" aria-label="단원" ${r ? 'disabled' : ''}>${opts}</select><select id="gtT" aria-label="TEST 번호" ${r ? 'disabled' : ''}>${tops}</select></div>
    ${r ? `<div class="gt-run"><b id="gtClock">0:00</b><span>${esc(QZ_GICHUL[r.u] ? QZ_GICHUL[r.u][0] : r.u)} TEST ${String(r.t).padStart(2, '0')} 푸는 중</span></div>
      <div class="gt-row"><button class="gt-go stop" id="gtEnd">■ 다 풀었어요</button><button class="gt-sm" id="gtCancel">그만두기</button></div>`
    : `<div class="gt-row"><button class="gt-go" id="gtStart">▶ 시작</button><input id="gtMin" type="number" inputmode="decimal" min="1" max="180" placeholder="직접 적기(분)" aria-label="걸린 분"><button class="gt-sm" id="gtAdd">적기</button></div>`}
    ${recent.length ? `<ul class="gt-list">${recent.map(x => `<li><b>${esc(QZ_GICHUL[x.u] ? QZ_GICHUL[x.u][0] : x.u)} TEST ${String(x.t).padStart(2, '0')} · ${gtFmt(x.min)}</b><span>${x.date.slice(5).replace('-', '/')} · ${gtCompare(x, L)}</span></li>`).join('')}</ul>` : '<p class="gt-none">아직 기록이 없어요. 교재 TEST를 풀기 전에 ▶ 시작을 눌러요.</p>'}`;
  const $g = id => document.getElementById(id);
  if ($g('gtU')) $g('gtU').onchange = e => { gtSel = { u: e.target.value, t: 1 }; gtRender(); };
  if ($g('gtT')) $g('gtT').onchange = e => { gtSel.t = +e.target.value; };
  if ($g('gtStart')) $g('gtStart').onclick = () => { localStorage.setItem('yp-gtest-run', JSON.stringify({ u: gtSel.u, t: +gtSel.t, ts: Date.now() })); gtRender(); };
  if ($g('gtCancel')) $g('gtCancel').onclick = () => { localStorage.removeItem('yp-gtest-run'); gtRender(); };
  const add = min => {
    if (!(min >= 1 && min <= 240)) { const r0 = gtRun(); localStorage.removeItem('yp-gtest-run'); gtRender(); const b = document.getElementById('gtBody'); if (b && r0) b.insertAdjacentHTML('beforeend', '<p class="gt-none">1분이 안 돼서 적지 않았어요.</p>'); return; }
    const s = gtRun() || gtSel, now = Date.now(), L2 = gtList();
    const day = new Date(now - 5 * 36e5).toISOString().slice(0, 10);
    L2.push({ date: day, ts: now, u: s.u, t: +s.t, min: Math.round(min * 10) / 10 }); gtSave(L2);
    localStorage.removeItem('yp-gtest-run'); gtSel = { u: s.u, t: +s.t }; gtRender();
  };
  if ($g('gtEnd')) $g('gtEnd').onclick = () => { const run = gtRun(); if (run) add((Date.now() - run.ts) / 6e4); };
  if ($g('gtAdd')) $g('gtAdd').onclick = () => add(parseFloat($g('gtMin').value));
  clearInterval(gtTick);
  if (r) { const tick = () => { const c = $g('gtClock'), run = gtRun(); if (!c || !run) { clearInterval(gtTick); return; } const sec = Math.floor((Date.now() - run.ts) / 1000); c.textContent = `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`; }; tick(); gtTick = setInterval(tick, 1000); }
}
(function gtStyle() {
  const st = document.createElement('style');
  st.textContent = `.gt h2 small{display:block;font-size:12px;font-weight:500;color:var(--mute);margin-top:2px}
.gt-row{display:flex;gap:8px;margin-top:10px;flex-wrap:wrap}.gt-row select{flex:1;min-width:0;min-height:44px;border-radius:10px;border:1px solid var(--line);background:var(--card);color:var(--ink);padding:0 8px;font-size:15px}
.gt-row input{flex:1;min-width:0;min-height:44px;border-radius:10px;border:1px solid var(--line);background:var(--card);color:var(--ink);padding:0 10px;font-size:15px}
.gt-go{flex:1.2;min-height:46px;border:0;border-radius:12px;background:var(--accent,#1e6fd9);color:#fff;font-weight:700;font-size:15px}.gt-go.stop{background:#d64545}
.gt-sm{min-height:44px;border:1px solid var(--line);border-radius:10px;background:transparent;color:var(--ink);padding:0 12px;font-size:14px}
.gt-run{display:flex;align-items:baseline;gap:10px;margin-top:12px}.gt-run b{font-size:30px;font-variant-numeric:tabular-nums}.gt-run span{color:var(--mute);font-size:13px}
.gt-list{list-style:none;margin:12px 0 0;padding:0}.gt-list li{display:flex;flex-direction:column;padding:7px 0;border-top:1px solid var(--line)}.gt-list li b{font-size:14px}.gt-list li span{font-size:12.5px;color:var(--mute)}
.gt-none{font-size:13px;color:var(--mute);margin:10px 0 0}`;
  document.head.appendChild(st);
})();
gtRender();
window.addEventListener('hashchange', () => { if (location.hash.slice(1) === 'study') gtRender(); });
