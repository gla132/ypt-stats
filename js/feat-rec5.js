// 기록 탭 A안 (2026-12-08 Yoon): 📊 기록 = 통계 · 패턴 · 달력 · 순위 · 📒 공부
// 📒 공부 칸 = 퀴즈 기록(#secLearnStats) + 이 파일의 '📒 공부 성과' 카드
// 다른 탭에 흩어진 숫자·그래프를 옮겨 옴(원래 자리엔 한 줄 요약 + '기록에서 보기 ›'):
//   할 일 › ⏱ 예상과 실제(.est-cmp) · 지난 7일 열품타 할 일(#todoBody) / 시간표 › 📊 계획 대비 오늘(#m9Plan)
//   진도 › 교재 단원당 걸린 시간(.ut) / 편입 › 모의고사 점수 그래프(#scoreWrap)
// 요소를 통째로 옮기므로 원래 그리는 함수는 그대로 씀(id로 찾음)
function rsBox() {
  let s = document.getElementById('secRecStudy');
  if (!s) {
    document.body.insertAdjacentHTML('beforeend', `<section class="card" id="secRecStudy" data-page="stats" data-sub="learn" data-ord="51">
      <h2>📒 공부 성과 <small>다른 탭의 숫자를 여기로 모았어요</small></h2>
      <div class="rs-part" id="rsUnit" hidden><div class="subhead">📖 교재 속도</div><div class="rs-in"></div></div>
      <div class="rs-part" id="rsTodo" hidden><div class="subhead">☑️ 할 일 · 예상과 실제</div><div class="rs-in"></div></div>
      <div class="rs-part" id="rsPlan" hidden><div class="rs-in"></div></div>
      <div class="rs-part" id="rsScore" hidden><div class="subhead">🎓 모의고사 점수</div><div class="rs-in"></div></div>
      <p class="insight" id="rsEmpty">교재·할 일·모의고사 기록이 쌓이면 여기에 보여요.</p></section>`);
    s = document.getElementById('secRecStudy');
  }
  return s;
}
function rsPut(part, nodes) {   // part 칸 안을 nodes로 바꿈
  rsBox(); const p = document.getElementById(part); if (!p) return;
  const box = p.querySelector('.rs-in'); box.innerHTML = '';
  nodes.filter(Boolean).forEach(n => box.appendChild(n));
  p.hidden = !box.children.length;
  const e = document.getElementById('rsEmpty');
  if (e) e.hidden = [...document.querySelectorAll('#secRecStudy .rs-part')].some(x => !x.hidden);
}
function rsLink(txt) { return `<button class="rs-go" data-rsgo="1">${txt ? `<span>${txt}</span>` : ''}<b>📊 기록에서 보기 ›</b></button>`; }
function rsGo() { if (typeof t5SetSub === 'function') { t5SetSub('stats', 'st'); t5Save({ cat: 'study' }); } if (location.hash === '#stats') { location.hash = ''; } location.hash = '#stats'; window.scrollTo(0, 0); }
document.addEventListener('click', e => { if (e.target.closest && e.target.closest('[data-rsgo]')) { e.preventDefault(); rsGo(); } });
const rsPlain = el => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');

// 할 일: 예상과 실제 + 지난 7일 열품타 할 일
function rsTodo() {
  const tb = document.getElementById('todayBody'), ec = tb && tb.querySelector('.est-cmp'), yb = document.getElementById('todoBody');
  const lead = ec ? rsPlain(ec.querySelector('summary span')) : '';
  if (ec) { ec.insertAdjacentHTML('beforebegin', `<div class="rs-sum" id="rsTodoSum">${rsLink('⏱ 예상과 실제 · ' + esc(lead))}</div>`); }
  rsPut('rsTodo', [ec, yb]);
}
if (typeof renderTodayList === 'function') {
  const rs0 = renderTodayList;
  renderTodayList = function () { const r = rs0.apply(this, arguments); try { rsTodo(); } catch (e) { console.error(e); } return r; };
}
// 지난 7일 열품타 할 일은 renderTodos가 #todoBody 안만 다시 그림 → 처음 한 번 옮기면 됨(위 rsTodo에서 같이)

// 시간표: 계획 대비 오늘
function rsPlan() {
  const m = document.getElementById('m9Plan'); if (!m) return;
  const show = !m.hidden;
  const mine = document.getElementById('myTtBody');
  let s = document.getElementById('rsPlanSum');
  if (mine && !s) { mine.insertAdjacentHTML('afterend', `<div class="rs-sum" id="rsPlanSum"></div>`); s = document.getElementById('rsPlanSum'); }
  if (s) { const g = rsPlain(m.querySelector('#m9PlanGoal')).slice(0, 40); s.innerHTML = show ? rsLink('📊 계획 대비 오늘' + (g ? ' · ' + esc(g) : '')) : ''; }
  const box = document.querySelector('#rsPlan .rs-in');
  if (box && m.parentNode !== box) rsPut('rsPlan', [m]);
  const p = document.getElementById('rsPlan'); if (p) p.hidden = !show;
  const e = document.getElementById('rsEmpty'); if (e) e.hidden = [...document.querySelectorAll('#secRecStudy .rs-part')].some(x => !x.hidden);
}
['renderExec', 'renderMyTt'].forEach(fn => {
  if (typeof window[fn] !== 'function') return;
  const f0 = window[fn];
  window[fn] = function () { const r = f0.apply(this, arguments); try { rsPlan(); } catch (e) { console.error(e); } return r; };
});

// 진도: 교재 단원당 걸린 시간
if (typeof renderBooks === 'function') {
  const rsB0 = renderBooks;
  renderBooks = function () {
    const r = rsB0.apply(this, arguments);
    try {
      const bb = document.getElementById('bookBody'), ut = bb && bb.querySelector('.ut');
      if (ut) { ut.classList.add('rs-ut'); const h = ut.querySelector('.subhead'); if (h) h.innerHTML = '⏱ 단원당 걸린 시간 <small>주마다</small>';
        ut.insertAdjacentHTML('beforebegin', `<div class="rs-sum">${rsLink('⏱ 단원당 걸린 시간')}</div>`); }
      rsPut('rsUnit', [ut]);
    } catch (e) { console.error(e); }
    return r;
  };
}

// 편입: 모의고사 점수 그래프 (점수 적는 칸·목록은 그대로)
if (typeof renderScores === 'function') {
  const rsS0 = renderScores;
  renderScores = function () {
    const old = document.querySelector('#rsScore .rs-in'); if (old) old.innerHTML = '';   // id 겹침 막기(원래 함수가 $('scoreWrap')로 그림)
    const r = rsS0.apply(this, arguments);
    try {
      const sb = document.getElementById('scoreBody'), w = document.getElementById('scoreWrap');
      let nx = w && w.nextElementSibling, tbl = null, ins = null;
      if (nx && nx.tagName === 'DETAILS') { tbl = nx; nx = nx.nextElementSibling; }   // '표로 보기'도 같이
      if (nx && nx.matches('p.insight')) ins = nx.cloneNode(true);
      if (w && sb && sb.contains(w)) w.insertAdjacentHTML('beforebegin', `<div class="rs-sum">${rsLink('📈 점수 변화 그래프')}</div>`);
      rsPut('rsScore', [w, tbl, ins]);
    } catch (e) { console.error(e); }
    return r;
  };
}
rsBox();   // app.js setupPages가 [data-page]를 모으기 전에 자리 만들기
