// 🔤 V301 반의어·동의어 퀴즈: 학습 › 영어 카드. 퀴즈 화면은 vocabquiz/index.html (앱 안 틀)
// - 교재(LOGIC TREE V301) 문항·뜻은 공개 저장소에 없음. 퀴즈 화면에서 31_V301_반의어동의어퀴즈.json 을 기기마다 한 번 불러오면 IndexedDB(yp-v301q)에 저장
// - 기록(오답노트·장별 최고점)은 퀴즈가 폰에 직접 저장: v301q-ant-bank · v301q-ant-best · v301q-syn-bank · v301q-syn-best — 앱은 읽기만
function v3Read(k) { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch { return {}; } }
function v3Line(kind) {
  const bank = Object.keys(v3Read(`v301q-${kind}-bank`)).length, best = Object.keys(v3Read(`v301q-${kind}-best`)).length;
  return best || bank ? `푼 장 ${best}/25${bank ? ` · 오답 ${bank}` : ''}` : '아직 안 풀었어요';
}
(function v3Setup() {
  const anchor = document.querySelector('[data-page]'); if (!anchor) return;
  const card = document.createElement('section');
  card.className = 'card v3-card'; card.id = 'secV301q';
  card.dataset.page = 'study'; card.dataset.sub = 'en'; card.dataset.ord = '4.6';
  card.innerHTML = `<h2>🔤 V301 반의어·동의어 <small>버튼 퀴즈</small></h2>
    <div class="v3-row"><button class="v3-go" data-k="ant"><b>반의어</b><span id="v3l-ant"></span></button>
    <button class="v3-go" data-k="syn"><b>동의어</b><span id="v3l-syn"></span></button></div>
    <div id="v3Box" hidden><iframe id="v3Frame" title="V301 반의어·동의어 퀴즈"></iframe>
    <button class="v3-close" id="v3Close">퀴즈 닫기</button></div>`;
  anchor.parentNode.appendChild(card);
  const box = card.querySelector('#v3Box'), f = card.querySelector('#v3Frame');
  const lines = () => ['ant', 'syn'].forEach(k => { const el = document.getElementById('v3l-' + k); if (el) el.textContent = v3Line(k); });
  card.querySelectorAll('.v3-go').forEach(b => b.onclick = () => {
    box.hidden = false; f.src = 'vocabquiz/index.html#' + b.dataset.k;
    card.querySelectorAll('.v3-go').forEach(x => x.classList.toggle('on', x === b));
    setTimeout(() => box.scrollIntoView({ block: 'start', behavior: 'smooth' }), 50);
  });
  card.querySelector('#v3Close').onclick = () => { box.hidden = true; f.removeAttribute('src'); card.querySelectorAll('.v3-go').forEach(x => x.classList.remove('on')); lines(); };
  f.addEventListener('load', () => {   // 앱 테마(밝은/어두운)를 퀴즈에도 맞춤
    const doc = f.contentDocument; if (!doc || !doc.documentElement) return;
    doc.documentElement.dataset.theme = document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
  });
  lines();
  addEventListener('storage', lines); addEventListener('hashchange', lines);
})();
