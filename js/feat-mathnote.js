// 📗 편입수학 공식집: 수학 학습기(Claude 아티팩트)를 앱 안에서 그대로 보여 줌
// - 학습기 파일은 mathquiz/ 폴더에 복사본(tools/sync_mathquiz.py, KaTeX만 앱 안 파일로). 학습기가 바뀌어도 이 파일은 안 고쳐도 됨
// - 화면: section#secMathNote data-page="mathq" (학습 › 수학의 목록(feat-list.js)에서 누르면 그 자리에 열림)
// - 저장은 학습기가 폰에 직접: tfb-v1 {bk,ch}(마지막 본 곳), tfx-v1 {notes:[…]}(오답). 앱은 읽기만
// - 예전 퀴즈 기록 tfq-v1 은 더 안 씀. 지우지 않고 '기록'에서 보여 줌(learn-stats.js)
const MN_SRC = 'mathquiz/index.html';
let MN_TOC = null;   // mathquiz/ids.json(동기화 때 tools/make_lists.py가 만듦): {ids, books:[[id,이름,[[번호,묶음,색,공식 수]]]]}
let mnTocWait = null;

function mnLoadToc() {
  if (mnTocWait) return mnTocWait;
  mnTocWait = fetch('mathquiz/ids.json').then(r => r.ok ? r.json() : null).then(o => {
    if (!o || !o.books) { mnTocWait = null; return null; }
    MN_TOC = o;
    if (typeof t5RenderLearn === 'function') t5RenderLearn();   // 진도 맨 위 '바로 풀기' 수학 칸도 실제 공식 수로
    return o;
  }).catch(() => { mnTocWait = null; return null; });
  return mnTocWait;
}
// 오답 노트(tfx-v1): 오늘 다시 풀 것 · 남은 것 · 끝낸 것. 학습기와 같은 규칙
function mnNotes() {
  let S = {}; try { S = JSON.parse(localStorage.getItem('tfx-v1')) || {}; } catch {}
  const live = (S.notes || []).filter(n => n && !n.del), end = new Date(); end.setHours(23, 59, 59, 999);
  const open = live.filter(n => !n.done);
  return { due: open.filter(n => n.next <= +end).length, open: open.length, done: live.length - open.length };
}
// 진도 맨 위 ➗ 수학 칸(feat-tabs5.js)이 쓰는 한 줄
function mathCardSum() {
  const n = mnNotes();
  return `${MN_TOC ? `공식집 ${MN_TOC.ids.length}개` : '공식집'}${n.due ? ` · 오답 오늘 ${n.due}` : ''}`;
}

(function mnSetup() {
  const anchor = document.querySelector('[data-page]'); if (!anchor) return;
  const sec = document.createElement('section');
  sec.dataset.page = 'mathq'; sec.dataset.ord = '-1'; sec.className = 'quiz-wrap'; sec.id = 'secMathNote';
  sec.innerHTML = '<iframe id="mnFrame" title="편입수학 공식집" loading="lazy"></iframe>';
  anchor.parentNode.appendChild(sec);
})();

// 학습기 안 화면 바꾸기: 주소 #값 (book · df · df-c2 · df-305 · type · notes)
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
    st.textContent = 'html{overflow-y:hidden} header,.foot{display:none} .wrap{padding:10px 0 24px} body{background:transparent}';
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
  mnFit();
}

window.addEventListener('load', () => { mnLoadToc(); setTimeout(mnShow, 0); });
window.addEventListener('hashchange', () => setTimeout(mnShow, 0));
window.addEventListener('tabsub', () => setTimeout(mnShow, 0));
window.addEventListener('resize', mnFit);
window.addEventListener('storage', e => { if (e.key === 'tfx-v1' && typeof t5RenderLearn === 'function') t5RenderLearn(); });
new MutationObserver(mnTheme).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
