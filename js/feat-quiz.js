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
    <p class="quiz-note">영어 학습기와 같은 퀴즈예요. 앱에서 푼 기록은 이 폰에만 저장돼요. AI 문항 만들기는 Claude 앱에서만 돼요.</p>`;
  holder.appendChild(page);

  // 2) 할 일 페이지 요약 카드
  const card = document.createElement('section');
  card.dataset.page = 'todo'; card.dataset.ord = '1.8'; card.className = 'card'; card.id = 'secQuizSum';
  card.innerHTML = `<h2>✏️ 문법 단계 퀴즈 <small>영어 학습기</small></h2><div id="quizSumBody"></div>`;
  holder.appendChild(card);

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
    st.textContent = 'header h1{display:none} header{padding-top:10px}';
    (doc.head || doc.documentElement).appendChild(st);
  }
}
function quizFit() {
  const f = document.getElementById('quizFrame');
  if (!f || f.offsetParent === null) return;
  const top = f.getBoundingClientRect().top + window.scrollY, bar = document.getElementById('tabbar');
  const h = window.innerHeight - (top - window.scrollY) - (bar ? bar.offsetHeight : 0) - 8;
  f.style.height = Math.max(420, h) + 'px';
}
function quizShow() {
  const on = location.hash.slice(1) === 'quiz';
  if (on) {
    const f = document.getElementById('quizFrame');
    if (f && !f.getAttribute('src')) { f.onload = () => { quizTheme(); quizFit(); }; f.setAttribute('src', QUIZ_SRC); }
    requestAnimationFrame(quizFit);
  } else quizRenderSum();
}
window.addEventListener('hashchange', quizShow);
window.addEventListener('resize', quizFit);
window.addEventListener('storage', e => { if (e.key && e.key.startsWith('gq2-')) quizRenderSum(); });   // 퀴즈에서 풀면 바로 반영
new MutationObserver(quizTheme).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
window.addEventListener('load', () => { quizRenderSum(); quizShow(); });
