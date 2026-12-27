// 불편한 점 고치기 (2026-12-08 Yoon 고름: 1A·2B·3B·4A·6A)
//  1A 기록›통계: 이번 주 숫자를 '이번 주 한 장'으로, 글 리포트·회고는 '자세히' 안에. 위 칸에 '최근 N일' 이름표
//  2B 진도›교재·강의: 카드를 한 줄(이름·%·+1)로 접고, 누르면 펼쳐 나머지 버튼. 잠긴 다음 교재 안내는 접힌 한 줄
//  12-13 진도 맨 위 '바로 풀기' 카드 없앰(CSS로 숨김, 📚 길게 누르기 판은 그대로)
//  3B 할 일: 줄을 크게, 📌·내일로 같은 버튼은 줄을 누르면 펼쳐 보임. 체크 칸에 할 일 이름표
//  4A 편입: 기간 버튼·위 숫자 칸 빼고, 목표·도전과제는 한 줄 요약(누르면 펼침)
//  6A 맨 위 '새로고침' 버튼 대신 '↻ 9:46 업데이트' 글자를 누르면 새로고침
// 저장 키 없음(펼친 상태는 앱을 켜 둔 동안만 기억)

const ux5Open = { rep: false, goal: false, lock: false, books: new Set(), todo: new Set() };

// ---------- 1A 기록 › 통계 ----------
function ux5RangeLabels(d) {
  const n = d && d.period ? d.period.days : 7, t = n === 1 ? '오늘' : `최근 ${n}일`;
  ['kTotal', 'kAvg', 'kDays', 'kFocus'].forEach(id => {
    const v = document.getElementById(id), k = v && v.parentNode.querySelector('.k'); if (!k) return;
    let s = k.querySelector('.ux5-rng'); if (!s) { s = document.createElement('span'); s.className = 'ux5-rng'; k.appendChild(s); }
    s.textContent = ' · ' + t;
  });
}
function ux5WeekCard(d) {
  const box = document.getElementById('reportBody'); if (!box || !d || !d.week || d.period.days === 1) return;
  if (box.querySelector(':scope > .ux5-week')) return;
  const w = d.week, ws = w.start, end = d.period.end;
  const days = []; for (let x = ws; x <= end; x = addDays(x, 1)) days.push(x);
  const goalDays = days.filter(k => { const g = dayGoal(d, k); return g && ((d.wide || {})[k] || 0) >= g; }).length;
  const diff = w.lastWeekSame ? w.total - w.lastWeekSame : null;
  const wdS = wdOf(ws), wdE = wdOf(end), md = x => `${+x.slice(5, 7)}/${+x.slice(8)}`;
  let R = null; try { R = weeklyReview(d, true); } catch (e) { console.warn(e); }
  const tip = R ? [R.good[0] && '👍 ' + R.good[0], R.bad[0] && '🤔 ' + R.bad[0]].filter(Boolean).slice(0, 2).map(x => `<div class="ux5-tip">${x}</div>`).join('') + (R.next ? `<div class="ux5-tip">➡️ ${R.next}</div>` : '') : '';
  // 원래 리포트 글·할 일 결산·회고를 '자세히' 안으로 옮김
  const det = document.createElement('details'); det.className = 'ux5-more'; det.open = ux5Open.rep;
  det.innerHTML = '<summary>📝 글 리포트·회고 자세히</summary>';
  while (box.firstChild) det.appendChild(box.firstChild);
  det.addEventListener('toggle', () => { ux5Open.rep = det.open; });
  const head = document.createElement('div'); head.className = 'ux5-week';
  head.innerHTML = `<div class="ux5-wsub">${wdS}~${wdE} · ${md(ws)}~${md(end)}</div>
    <div class="ux5-kpis">
      <div><div class="k">이번 주</div><div class="v">${hm(w.total)}</div></div>
      <div><div class="k">지난주 같은 요일까지보다</div><div class="v ${diff == null ? '' : diff >= 0 ? 'up' : 'down'}">${diff == null ? '-' : (diff >= 0 ? '▲' : '▼') + hm(Math.abs(diff))}</div></div>
      <div><div class="k">하루 목표 달성</div><div class="v">${goalDays}/${days.length}일</div></div>
    </div>${tip}`;
  box.appendChild(head); box.appendChild(det);
  const t = document.getElementById('reportTitle'); if (t) t.textContent = '이번 주 한 장';
  const s = document.getElementById('reportSub'); if (s) s.textContent = '';
}
if (typeof renderReport === 'function') {
  const ux5Rep0 = renderReport;
  renderReport = function (d) { const r = ux5Rep0.apply(this, arguments); try { ux5WeekCard(d); ux5RangeLabels(d); } catch (e) { console.error(e); } return r; };
}

// ---------- 2B 진도 › 교재·강의 카드 접기 (12-13: 강의 카드도, 잠긴 다음 교재 안내는 한 줄로) ----------
const UX5_FOLD = { bookBody: { key: 'id', plus: '[data-bn="1"]', lab: '+1', aria: '1 더하기' }, lecBody: { key: 'lk', plus: '[data-lhear]', lab: '+1강', aria: '1강 들음' } };
function ux5Fold(boxId) {
  const box = document.getElementById(boxId), F = UX5_FOLD[boxId]; if (!box) return;
  box.querySelectorAll(':scope > .book').forEach(el => {
    const id = boxId + ':' + el.dataset[F.key], top = el.querySelector('.bk-top'); if (!top || el.dataset.ux5) return;
    el.dataset.ux5 = '1';
    // 무언가 열어 둔 카드(목차·수정·점수 넣기·강의 목록)는 펼친 채로
    const busy = el.querySelector('.goalform, .score-ask, .lec-list') || [...el.querySelectorAll('.bk-btns .btn')].some(b => /닫기/.test(b.textContent));
    if (busy) ux5Open.books.add(id);
    const open = ux5Open.books.has(id);
    el.classList.add('ux5-bk'); el.classList.toggle('ux5-open', open);
    const two = el.querySelector('[data-bn]:not([data-bn="1"])');
    if (two) two.textContent = `오늘 분량 끝 ✓ (+${two.dataset.bn})`;
    const del = el.querySelector('[data-bdel],[data-loff]'); if (del) del.classList.add('ux5-del');
    const one = el.querySelector(F.plus); if (one) one.classList.add('ux5-plus-src');
    const right = top.lastElementChild;
    const tools = document.createElement('span'); tools.className = 'ux5-bk-tools';
    if (one) { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn ux5-plus'; b.textContent = F.lab; b.setAttribute('aria-label', F.aria); b.onclick = e => { e.stopPropagation(); one.click(); }; tools.appendChild(b); }
    const ar = document.createElement('button'); ar.type = 'button'; ar.className = 'ux5-ar'; ar.textContent = open ? '▴' : '▾'; ar.setAttribute('aria-label', open ? '접기' : '펼치기'); ar.setAttribute('aria-expanded', open);
    tools.appendChild(ar); right.after(tools);
    top.onclick = e => {
      if (e.target.closest('.ux5-plus')) return;
      const o = !el.classList.contains('ux5-open'); el.classList.toggle('ux5-open', o);
      if (o) ux5Open.books.add(id); else ux5Open.books.delete(id);
      ar.textContent = o ? '▴' : '▾'; ar.setAttribute('aria-label', o ? '접기' : '펼치기'); ar.setAttribute('aria-expanded', o);
    };
  });
}
function ux5Locks() {   // 🔒 다음 교재 안내 여러 줄 → 접힌 한 줄
  const box = document.getElementById('bookBody'); if (!box || box.querySelector(':scope > .ux5-lock')) return;
  const L = [...box.querySelectorAll(':scope > .bk-sub')].filter(x => x.textContent.trim().startsWith('🔒')); if (!L.length) return;
  const det = document.createElement('details'); det.className = 'ux5-lock'; det.open = !!ux5Open.lock;
  det.innerHTML = '<summary>🔒 다음에 열릴 교재 <small>앞 책을 끝내면 차례로 열려요</small></summary>';
  L[0].before(det); L.forEach(x => det.appendChild(x));
  det.addEventListener('toggle', () => { ux5Open.lock = det.open; });
}
function ux5Books() { ux5Fold('bookBody'); ux5Locks(); }
if (typeof renderBooks === 'function') {
  const ux5Bk0 = renderBooks;
  renderBooks = function () { const r = ux5Bk0.apply(this, arguments); try { ux5Books(); ux5Fold('lecBody'); } catch (e) { console.error(e); } return r; };
}
(function () {   // 강의 카드는 따로 다시 그려지기도 해서 지켜봄
  const lb = document.getElementById('lecBody'); if (!lb) return;
  new MutationObserver(() => { try { ux5Fold('lecBody'); } catch (e) { console.error(e); } }).observe(lb, { childList: true });
})();

// ---------- 3B 할 일 줄 ----------
function ux5RowName(row) { const t = row.querySelector('.t'); if (!t) return ''; const c = t.cloneNode(true); c.querySelectorAll('small').forEach(x => x.remove()); return c.textContent.replace(/\s+/g, ' ').trim(); }
function ux5Labels(scope) {
  if (!scope) return;
  scope.querySelectorAll('.ti-row input[type=checkbox]').forEach(c => { const n = ux5RowName(c.closest('.ti-row')); if (n && c.getAttribute('aria-label') !== n) c.setAttribute('aria-label', n); });
}
function ux5Todo() {
  const box = document.getElementById('todayBody'); if (!box) return;
  box.classList.add('ux5-td');
  box.querySelectorAll(':scope > .ti-row, .hp-body > .ti-row').forEach(row => {
    const c = row.querySelector('input[data-tk]'), k = c && c.dataset.tk;
    const t = row.querySelector('.t');
    if (t && !t.querySelector(':scope > .ux5-nm')) {   // 이름만 한 줄로 자르려고 감쌈 (⏱ 걸릴 시간은 아래 줄 그대로)
      const nm = document.createElement('span'); nm.className = 'ux5-nm';
      [...t.childNodes].filter(n => !(n.nodeType === 1 && n.tagName === 'SMALL')).forEach(n => nm.appendChild(n));
      t.prepend(nm);
    }
    const has = row.querySelector('button, .src'); row.classList.toggle('ux5-has', !!has);
    row.classList.toggle('ux5-open', !!(k && ux5Open.todo.has(k)));
  });
  ux5Labels(box);
}
(function () {
  const box = document.getElementById('todayBody'); if (!box) return;
  new MutationObserver(() => { try { ux5Todo(); } catch (e) { console.error(e); } }).observe(box, { childList: true });
  box.addEventListener('click', e => {
    if (e.defaultPrevented) return;
    const row = e.target.closest('.ti-row'); if (!row || (row.parentNode !== box && !row.parentNode.classList.contains('hp-body'))) return;
    if (e.target.closest('input, button, a, select, .score-ask')) return;
    e.preventDefault();   // 줄 누르기 = 체크가 아니라 펼치기 (체크는 체크 칸으로)
    const c = row.querySelector('input[data-tk]'), k = c && c.dataset.tk;
    const o = !row.classList.contains('ux5-open'); row.classList.toggle('ux5-open', o);
    if (k) { if (o) ux5Open.todo.add(k); else ux5Open.todo.delete(k); }
  });
})();
(function () {   // 홈 체크 칸에도 이름표
  const h = document.getElementById('homeBody'); if (!h) return;
  new MutationObserver(() => { try { ux5Labels(h); } catch (e) { console.error(e); } }).observe(h, { childList: true, subtree: true });
})();

// ---------- 4A 편입 탭 ----------
if (typeof T5_NOSEG === 'object') T5_NOSEG.goals = ['stage', 'school', 'sched', 'score'];
function ux5Goal() {
  const card = document.getElementById('goalCard'); if (!card) return;
  card.classList.add('ux5-gc'); card.classList.toggle('ux5-open', ux5Open.goal);
  let bar = card.querySelector(':scope > .ux5-gsum');
  if (!bar) {
    bar = document.createElement('button'); bar.type = 'button'; bar.className = 'ux5-gsum';
    card.prepend(bar);
    bar.onclick = () => { ux5Open.goal = !ux5Open.goal; ux5Goal(); };
  }
  const keys = document.getElementById('keys-goals'), vals = keys ? [...keys.querySelectorAll('.v')].map(v => v.textContent.trim()) : [];
  const lab = keys ? [...keys.querySelectorAll('.k')].map(v => v.textContent.trim()) : [];
  const parts = lab.map((l, i) => /디데이/.test(l) ? '' : `${l} <b>${vals[i] || '-'}</b>`).filter(Boolean).join(' · ');
  bar.innerHTML = `<span>🎯 목표 ${parts ? '· ' + parts : '·도전과제'}</span><span class="ux5-ar">${ux5Open.goal ? '▴' : '▾'}</span>`;
  bar.setAttribute('aria-expanded', ux5Open.goal);
}
if (typeof render === 'function') {
  const ux5Ren0 = render;
  render = function () { const r = ux5Ren0.apply(this, arguments); try { ux5Goal(); } catch (e) { console.error(e); } return r; };
}

// ---------- 6A 새로고침 ----------
(function () {
  const u = document.getElementById('updated'), b = document.getElementById('refresh'); if (!u || !b) return;
  document.body.classList.add('ux5-norefresh');
  u.setAttribute('role', 'button'); u.tabIndex = 0; u.setAttribute('aria-label', '누르면 새로고침');
  u.addEventListener('click', () => b.click());
  u.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); b.click(); } });
  new MutationObserver(() => u.classList.toggle('spin', b.classList.contains('spin'))).observe(b, { attributes: true, attributeFilter: ['class'] });
})();
