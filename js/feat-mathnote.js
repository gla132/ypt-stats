// 📗 편입수학 공식 노트: 수학 학습기(Claude 아티팩트)를 앱 안에서 그대로 보여 줌
// - 학습기 파일은 mathquiz/ 폴더에 복사본(tools/sync_mathquiz.py, KaTeX만 앱 안 파일로). 학습기가 바뀌어도 이 파일은 안 고쳐도 됨
// - 화면: section#secMathNote data-page="mathq" (5탭 구조에선 진도 › 수학, 📐 미분학 공식 카드 위)
// - 기록은 학습기가 폰에 직접 저장: tfq-v1 {s:{공식ID:{c,w,t}}, wrong:[ID], log:[{d,bk,mode,ok,n}], pref} — 앱은 읽기만
const MN_SRC = 'mathquiz/index.html';
const MN_BOOKS = [['df', '미분학'], ['in', '적분학'], ['sr', '급수'], ['la', '선형대수'], ['mv', '다변수미적분'], ['em', '공학수학']];
let MN_IDS = null;   // 학습기 공식 ID 목록: mathquiz/ids.json(동기화 때 tools/make_lists.py가 만듦, 1KB). 없으면 mathquiz/index.html(86KB)에서 읽음

function mnRead() { try { return JSON.parse(localStorage.getItem('tfq-v1')) || {}; } catch { return {}; } }
function mnLoadIds() {
  if (MN_IDS || mnLoadIds.busy) return; mnLoadIds.busy = true;
  const fromHtml = () => fetch(MN_SRC).then(r => r.text()).then(t => {
    const m = t.split('id="data">')[1]; if (!m) return null;
    return m.split('</script>')[0].trim().split('\n').map(l => l.split('@@')[0]).filter(x => /^[A-Z]{2}-\d\d$/.test(x));
  });
  fetch('mathquiz/ids.json').then(r => r.ok ? r.json() : null).catch(() => null).then(o => (o && o.ids && o.ids.length ? o.ids : fromHtml())).then(ids => {
    if (!ids) return; MN_IDS = ids;
    mnRender(); if (typeof renderLearnStats === 'function') renderLearnStats();
    if (typeof t5RenderLearn === 'function') t5RenderLearn();   // 진도 맨 위 '바로 풀기' 수학 칸도 실제 공식 수로
  }).catch(() => {});
}
function mnSummary() {
  const R = mnRead(), s = R.s || {}, all = Object.values(s);
  const c = all.reduce((a, x) => a + (x.c || 0), 0), w = all.reduce((a, x) => a + (x.w || 0), 0);
  return { tried: c + w, acc: c + w ? Math.round(c / (c + w) * 100) : null, seen: Object.keys(s).length, total: MN_IDS ? MN_IDS.length : 148,
    wrong: (R.wrong || []).length, last: (R.log || [])[0] };
}
function mnText(S) { return S.tried ? `공식 노트 ${S.seen}/${S.total} · 정답률 ${S.acc}%${S.wrong ? ` · 오답 ${S.wrong}` : ''}` : `공식 노트 ${S.total}개 (6권)`; }

(function mnSetup() {
  const anchor = document.querySelector('[data-page]'); if (!anchor) return;
  const sec = document.createElement('section');
  sec.dataset.page = 'mathq'; sec.dataset.ord = '-1'; sec.className = 'quiz-wrap'; sec.id = 'secMathNote';
  sec.innerHTML = '<iframe id="mnFrame" title="편입수학 공식 노트" loading="lazy"></iframe>';
  anchor.parentNode.appendChild(sec);
  sec.addEventListener('click', e => { const b = e.target.closest('[data-mn]'); if (b) mnGo(b.dataset.mn); });
})();

function mnRender() {
  const box = document.getElementById('mnBody'); if (!box) return;
  const S = mnSummary(), L = S.last;
  const last = L ? `최근 ${L.bk === 'all' ? '전체' : (MN_BOOKS.find(b => b[0] === L.bk) || [, ''])[1]} ${L.ok}/${L.n}` : '빈칸·객관식·플래시카드로 외워요.';
  box.innerHTML = `<div class="quiz-sum"><div><b>${mnText(S)}</b><div class="quiz-sub">${esc(last)}</div></div></div>
`;   // 퀴즈·공식집·기록 버튼은 학습기 안 탭과 겹쳐서 따로 안 둠
}
// 학습기 안 화면 바꾸기: 주소 #값 (학습기의 '앱 연동용 고정 링크' 표 그대로)
function mnGo(h) {
  const f = document.getElementById('mnFrame'); if (!f) return;
  if (!f.getAttribute('src')) { f.onload = () => { mnTheme(); mnFit(); }; f.setAttribute('src', MN_SRC + '#' + h); }
  else try { f.contentWindow.location.hash = h; } catch { f.setAttribute('src', MN_SRC + '#' + h); }
  setTimeout(() => { mnFit(); window.scrollTo({ top: Math.max(0, f.getBoundingClientRect().top + window.scrollY - 70), behavior: 'smooth' }); }, 60);
}
function mnTheme() {
  const f = document.getElementById('mnFrame'), doc = f && f.contentDocument; if (!doc || !doc.documentElement) return;
  doc.documentElement.dataset.theme = document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
  if (!doc.getElementById('appStyle')) {
    const st = doc.createElement('style'); st.id = 'appStyle';
    st.textContent = 'html{overflow-y:hidden} header>div:first-child,#linkbox,.foot{display:none} .wrap{padding-top:10px} nav.tabs{margin-left:0}'
      // 좁은 폰: 탭 6개가 5+1로 어긋나게 줄바꿈되던 것을 3칸씩 두 줄로 고르게
      + ' body{word-break:keep-all;overflow-wrap:anywhere} @media (max-width:440px){nav.tabs{display:grid;grid-template-columns:repeat(3,1fr);gap:6px} nav.tabs a{justify-content:center;padding:0 6px;min-height:40px}}';
    (doc.head || doc.documentElement).appendChild(st);
  }
}
// 학습기 높이를 내용에 맞춤 → 안쪽 스크롤 없이 앱 화면 하나로 스크롤
function mnFit() {
  const f = document.getElementById('mnFrame'); if (!f || f.offsetParent === null) return;
  const doc = f.contentDocument, wrap = doc && doc.querySelector('.wrap');
  if (!wrap) { f.style.height = '460px'; return; }
  const h = Math.ceil(wrap.getBoundingClientRect().bottom + doc.documentElement.scrollTop + parseFloat(f.contentWindow.getComputedStyle(doc.body).marginBottom || 0));
  f.style.height = (h + f.offsetHeight - f.clientHeight) + 'px';
  if (!doc.body.dataset.mnWatch) { doc.body.dataset.mnWatch = '1'; new f.contentWindow.ResizeObserver(mnFit).observe(wrap); }
}
function mnShow() {   // 화면에 보일 때 처음 한 번 학습기를 불러옴
  const f = document.getElementById('mnFrame');
  if (f && f.offsetParent !== null && !f.getAttribute('src')) { f.onload = () => { mnTheme(); mnFit(); }; f.setAttribute('src', MN_SRC); }
  mnFit(); mnRender();
}

// 진도 맨 위 ➗ 수학 칸(feat-tabs5.js)이 쓰는 한 줄에 공식 노트도 넣음
if (typeof mathCardSum === 'function') {
  const _mnSum = mathCardSum;
  mathCardSum = function () { const S = mnSummary(); return S.tried ? mnText(S) : `${mnText(S)} · ${_mnSum()}`; };
}

window.addEventListener('load', () => { mnLoadIds(); mnRender(); setTimeout(mnShow, 0); });
window.addEventListener('hashchange', () => setTimeout(mnShow, 0));
window.addEventListener('tabsub', () => setTimeout(mnShow, 0));
window.addEventListener('resize', mnFit);
window.addEventListener('storage', e => { if (e.key === 'tfq-v1') { mnRender(); if (typeof renderLearnStats === 'function') renderLearnStats(); if (typeof t5RenderLearn === 'function') t5RenderLearn(); } });
new MutationObserver(mnTheme).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
