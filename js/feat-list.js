// B안 목록형 (Yoon 12-27): 학습(영어·수학)·기록 화면 + 수학 목차 빨주노초파남보
// - 첫 화면 버튼 줄만 C안처럼 '▶ 이어서 하기 | 목차 고르기' 나란히
// - 수학: 학습 › 수학은 목록, 누르면 공식 노트(mathquiz 학습기)가 그 자리에 열림
// - 학습기 파일(quiz/·mathquiz/)은 안 고침 → 영어 학습기 모양은 여기서 얹음. 수학 학습기 안쪽은 '수학 부분 대개편'에서 따로
const LS_TITLE = { study: '학습', stats: '기록' };
const lsRain = i => `var(--r${i % 7 + 1})`;
const lsRow = (attr, color, name, sub, pct) => `<button type="button" class="ls-row" ${attr} style="--c:${color}"><i></i><span><b>${esc(name)}</b><small>${esc(sub)}</small></span>${pct == null ? '' : `<span class="ls-bar" style="flex:none;--p:${pct}%"><u></u>${pct}%</span>`}<em>›</em></button>`;

// ---- 머리글: 학습·기록에선 큰 제목
function lsHead() {
  const h = document.getElementById('title'); if (!h) return;
  const t = LS_TITLE[location.hash.slice(1)];
  if (t) h.dataset.ls = t; else delete h.dataset.ls;
}

// ---- ➗ 수학 첫 화면 (공식집 · 유형 · 오답)
function lsMathToc() { return typeof MN_TOC !== 'undefined' && MN_TOC ? MN_TOC.books : null; }
function lsMathLast(B) {
  let p = {}; try { p = JSON.parse(localStorage.getItem('tfb-v1')) || {}; } catch {}
  const b = B.find(x => x[0] === p.bk), c = b && b[2].find(x => x[0] === p.ch);
  return { b: b || B[0], c: c || (b || B[0])[2][0], seen: !!c };
}
function lsMathRender() {
  const box = document.getElementById('lsMath'); if (!box) return;
  const B = lsMathToc();
  if (!B) { box.innerHTML = '<div class="ls-h">공식집</div><div class="ls-card"><div class="ls-btns"><button class="ls-go" data-go="book">공식집 열기</button></div></div>'; return; }
  const L = lsMathLast(B), n = mnNotes(), count = b => b[2].reduce((a, c) => a + c[3], 0);
  box.innerHTML = `<div class="ls-h">공식집 · ${MN_TOC.ids.length}개</div><div class="ls-card">
    <div class="ls-top"><div><b>${esc(`${L.b[1]} · ${L.c[1]}`)}</b><small>${L.seen ? '마지막으로 본 곳' : '첫 묶음부터'} · 공식 ${L.c[3]}개</small></div></div>
    <div class="ls-btns"><button class="ls-go" data-go="${L.b[0]}-c${L.c[0]}">▶ ${L.seen ? '이어서 보기' : '시작하기'}</button><button class="ls-alt" data-units="">목차 고르기</button></div></div>
    <div class="ls-h">과목별</div><div class="ls-card">${B.map((b, i) => lsRow(`data-go="${b[0]}"`, lsRain(i), b[1], `${b[2].length}묶음 · 공식 ${count(b)}개`)).join('')}</div>
    <div class="ls-h">문제</div><div class="ls-card">${[['type', '유형', '편입 문제 유형과 풀이 순서'], ['notes', '오답', n.due ? `오늘 다시 풀기 ${n.due}개` : n.open ? `남은 오답 ${n.open}개` : '틀린 문제 적기']]
      .map(([h, t, s]) => `<button type="button" class="ls-row" data-go="${h}"><span><b>${t}</b><small>${s}</small></span><em>›</em></button>`).join('')}</div>`;
}
function lsUnitSheet() {
  const B = lsMathToc(); if (!B || typeof openSheet !== 'function') return;
  let done = {}; try { done = JSON.parse(localStorage.getItem('tfb-v1')).done || {}; } catch {}
  openSheet('목차 고르기', `<div class="ls-sheet">${B.map(b => `<h3>${esc(b[1])}</h3>${b[2].map(c => lsRow(`data-go="${b[0]}-c${c[0]}"`, lsRain(c[2]), `${c[0]}. ${c[1]}`, `공식 ${c[3]}개${done[b[0] + '|' + c[0]] ? ' · ✓ 외움' : ''}`)).join('')}`).join('')}</div>`);
  document.querySelectorAll('#sheetBody [data-go]').forEach(b => b.onclick = () => { closeSheet(); mnGo(b.dataset.go); });
}
function lsMathOpen(on) {
  const s = document.getElementById('secMathNote'), m = document.getElementById('lsMath'); if (!s || !m) return;
  s.classList.toggle('ls-closed', !on);
  m.classList.toggle('t5-gone', on);
  if (!on) lsMathRender();
}

// ---- 📊 기록: 최근 N일 카드 + 과목별 목록
function lsStatRender() {
  const box = document.getElementById('lsStat'), k = document.getElementById('kTotal'); if (!box || !k || typeof data === 'undefined' || !data) return;
  const p = data.period, n = p.days, prev = data.compare && data.compare.prevTotal;
  const diff = prev == null ? '' : p.total >= prev ? `지난 ${n}일보다 ${hm(p.total - prev)} 많아요` : `지난 ${n}일보다 ${hm(prev - p.total)} 적어요`;
  const seg = document.querySelector('#seg button.on');
  const html = `<div class="ls-h">${n === 1 ? '오늘' : `최근 ${n}일`} 총 공부시간</div><div class="ls-card">
    <div class="ls-top"><div><b>${hm(p.total)}</b><small>${diff}</small></div></div>
    <div class="ls-sum">하루 평균 ${hm(p.daily_avg)} · 공부한 날 ${p.days_studied}/${n}일 · 최장 집중 ${hm(p.longest_focus)}</div>
    <div class="ls-btns"><button class="ls-go" data-week>📝 이번 주 한 장</button><button class="ls-alt" data-range>기간: ${seg ? seg.textContent : n + '일'}</button></div></div>`;
  if (box.innerHTML !== html) box.innerHTML = html;
}
function lsStatClick(e) {
  const b = e.target.closest('button'); if (!b) return;
  if ('week' in b.dataset) { const r = document.getElementById('reportBody'); if (r) { const c = r.closest('section'); if (c.classList.contains('ux6-shut')) c.querySelector('h2').click(); c.scrollIntoView({ behavior: 'smooth', block: 'start' }); } }
  if ('range' in b.dataset) {
    openSheet('기간', `<div class="ls-sheet">${[...document.querySelectorAll('#seg button')].map(x => `<button type="button" class="ls-row" data-d="${x.dataset.d}"><span><b>${x.textContent}${x.classList.contains('on') ? ' ✓' : ''}</b></span></button>`).join('')}</div>`);
    document.querySelectorAll('#sheetBody [data-d]').forEach(o => o.onclick = () => { closeSheet(); document.querySelector(`#seg button[data-d="${o.dataset.d}"]`).click(); });
  }
}

// ---- 영어 학습기 첫 화면(분야 4칸)을 목록으로, 안쪽 화면도 같은 모양으로
const LS_QUIZ_CSS = `
body.land .tg-cats{display:flex;flex-direction:column;gap:0;margin-top:0;background:var(--card);border:1px solid var(--line);border-radius:18px;overflow:hidden}
body.land .wrap::before{content:"분야별 학습";display:block;font-size:14px;font-weight:700;color:var(--mut);margin:0 4px 8px}
body.land .tg-cats button{display:grid;grid-template-columns:6px minmax(0,1fr) 84px 14px;grid-template-rows:auto auto;column-gap:12px;align-items:center;min-height:62px;padding:9px 14px 9px 16px;border:0;border-top:1px solid var(--line);border-radius:0;background:none}
body.land .tg-cats button:first-child{border-top:0}
body.land .tg-cats button::before{content:"";grid-area:1/1/3/2;height:36px;border-radius:3px;background:var(--c)}
body.land .tg-cats button::after{content:"›";grid-area:1/4/3/5;font-size:20px;color:var(--mut)}
body.land .tg-cats span{grid-area:1/2/3/3;font-size:15.5px;font-weight:700;color:var(--ink)}
body.land .tg-cats b{grid-area:2/3;font-size:12.5px;font-weight:500;color:var(--mut);text-align:right;line-height:1.3}
body.land .tg-cats i{grid-area:1/3;align-self:end;height:7px;border-radius:4px;margin-bottom:3px}
body.land .tg-cats i::after{background:var(--c)}
.tg-cats button:nth-child(1){--c:#2474e5}.tg-cats button:nth-child(2){--c:#12909c}.tg-cats button:nth-child(3){--c:#9b4fd0}.tg-cats button:nth-child(4){--c:#1fa23a}
body.land .tg-resume{background:var(--card);color:var(--omr);border:1px solid var(--line);font-size:14.5px}
body.full .tg-cats{gap:4px;background:var(--omr2);border-radius:14px;padding:4px}
body.full .tg-cats button{border:0;background:transparent;border-radius:11px;padding:6px 8px 8px}
body.full .tg-cats button[aria-pressed=true]{border:0;padding:6px 8px 8px;background:var(--card);box-shadow:0 1px 4px rgba(20,30,50,.14)}
`;
function lsQuizStyle() {
  const f = document.getElementById('quizFrame'), doc = f && f.contentDocument;
  if (!doc || !doc.head || doc.getElementById('lsStyle') || !doc.querySelector('.wrap')) return;
  const st = doc.createElement('style'); st.id = 'lsStyle'; st.textContent = LS_QUIZ_CSS; doc.head.appendChild(st);
  if (typeof quizFit === 'function') setTimeout(quizFit, 30);
}

const LS_HEX = ['#e5484d', '#f76b15', '#d9a400', '#2b9a43', '#1f6fd1', '#4a5ac0', '#8e4ec6'];

// ---- 📚 교재 목차(장황수학 THE 개념): Chapter마다 색
function lsBookPaint() {
  const box = document.getElementById('bookBody'); if (!box) return;
  box.querySelectorAll('.bk-toc').forEach(toc => {
    let i = -1;
    [...toc.children].forEach(el => {
      if (el.classList.contains('bt-ch')) i++;
      if (i >= 0) { el.dataset.rb = ''; el.style.setProperty('--rb', LS_HEX[i % 7]); }
    });
  });
}

(function lsSetup() {
  const anchor = document.querySelector('[data-page]'); if (!anchor) return;
  const add = (id, page, sub, ord) => { const s = document.createElement('section'); s.id = id; s.dataset.page = page; s.dataset.sub = sub; s.dataset.ord = ord; anchor.parentNode.appendChild(s); return s; };
  const math = add('lsMath', 'study', 'math', 4.9), stat = add('lsStat', 'stats', 'st', -2), subj = add('lsSubj', 'stats', 'st', -1.5);
  math.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.go) mnGo(b.dataset.go); else if ('units' in b.dataset) lsUnitSheet();
  });
  stat.addEventListener('click', lsStatClick);
  subj.classList.add('t5-gone');   // 12-27 📊 한눈에 › 공부 분석 › 과목별과 합침 (계산용 요소는 남김)
  subj.innerHTML = '<div class="ls-h">과목별</div><div class="ls-card"></div>';
  const rows = document.getElementById('subjRows');
  if (rows) {   // 과목별은 차트 카드 밖 목록으로 (누르면 그 과목만 일별로 — 그대로)
    subj.lastElementChild.appendChild(rows);
    ['subjSub', 'subjStack'].forEach(x => { const el = document.getElementById(x); if (el) (x === 'subjSub' ? el.parentNode : el).classList.add('t5-gone'); });
  }
  const sec = document.getElementById('secMathNote');
  if (sec) {
    sec.classList.add('ls-closed');
    sec.insertAdjacentHTML('afterbegin', '<button type="button" class="ls-back">‹ 수학 목록</button>');
    sec.firstChild.onclick = () => lsMathOpen(false);
    const go0 = mnGo;
    mnGo = function (h) {
      if (location.hash.slice(1) !== 'study') { t5SetSub('study', 'math'); location.hash = 'study'; }
      setTimeout(() => { lsMathOpen(true); go0(h); }, location.hash.slice(1) === 'study' ? 0 : 80);
    };
  }
  const watch = (id, fn) => { const el = document.getElementById(id); if (el) new MutationObserver(fn).observe(el, { childList: true, subtree: true }); };
  watch('kTotal', lsStatRender); watch('bookBody', lsBookPaint);
  const qf = document.getElementById('quizFrame');
  if (qf) qf.addEventListener('load', () => setTimeout(lsQuizStyle, 0));
  const show = () => { lsHead(); if (location.hash.slice(1) === 'study') { lsMathRender(); mnLoadToc().then(lsMathRender); lsQuizStyle(); } else lsMathOpen(false); };
  addEventListener('hashchange', () => setTimeout(show, 0));
  addEventListener('tabsub', e => { if (e.detail.page === 'study' && e.detail.sub !== 'math') lsMathOpen(false); setTimeout(() => { lsQuizStyle(); lsMathRender(); }, 0); });
  addEventListener('storage', e => { if (e.key === 'tfx-v1' || e.key === 'tfb-v1') lsMathRender(); });
  addEventListener('load', () => { show(); lsStatRender(); lsBookPaint(); });
})();
