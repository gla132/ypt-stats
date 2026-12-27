// 6차: 교재 목차 체크표 · 진도 밀림 알림 · 오늘 할 일 순서 바꾸기 · 한 번에 복사 · 목표 달성 축하

// ---- 4) 교재 목차 체크표: 순서대로 안 푸는 책도 단원마다 체크 (b.marks = 체크한 단원 번호, 1~n 연속이면 지움)
const bkMarked = b => Array.isArray(b.marks) ? new Set(b.marks) : new Set([...Array(Math.max(0, b.done))].map((_, i) => i + 1));
function bkSetMarks(b, S) {
  const M = [...S].filter(u => u >= 1 && u <= b.total).sort((x, y) => x - y);
  b.done = M.length;
  if (M.every((u, i) => u === i + 1)) delete b.marks; else b.marks = M;
}
// 진도 위치(b.done+1부터) → 실제 단원 번호. 체크표를 쓰면 아직 안 한 단원을 앞에서부터 차례로
function bkUnitsAt(b, from, to) {
  const out = [];
  if (!Array.isArray(b.marks)) { for (let u = from; u <= to; u++) out.push(u); return out; }
  const S = new Set(b.marks); for (let u = 1; u <= b.total; u++) if (!S.has(u)) out.push(u);
  return out.slice(Math.max(0, from - b.done - 1), Math.max(0, to - b.done));
}
const bkRuns = U => U.reduce((R, u) => { const l = R[R.length - 1]; if (l && u === l[1] + 1) l[1] = u; else R.push([u, u]); return R; }, []);
// 진도 범위 이름: 'Unit 25~26 · to부정사 명사적 용법 외', 띄엄띄엄이면 'Unit 3, Unit 7~8 · … 외'
function bkSpan(b, from, to, noTopic) {
  const U = bkUnitsAt(b, from, to); if (!U.length) return bkRange(b, from, to);
  return bkRuns(U).map(([a, z]) => bkRange(b, a, z)).join(', ') + (noTopic ? '' : bkTopic(b, U[0], U[U.length > 1 ? 1 : 0]));
}
const bkNextUnit = b => b.done < b.total ? bkUnitsAt(b, b.done + 1, b.done + 1)[0] : null;
// 단원 하나 체크/해제 (오늘 기록에 붙여서 하루 분량·되돌리기·복습 알림이 같이 맞춰짐)
function bkMark(id, u, on, end) {
  const B = books(), b = B.find(x => x.id === id); if (!b) return;
  const S = bkMarked(b); if (on === S.has(u)) return;
  if (on) {
    S.add(u);
    const lid = b.rev ? xUid() : null;
    if (lid) { const L = xGet('yp-learn', []); L.push({ id: lid, label: `${b.name} ${bkRange(b, u, u)}`, sub: b.sub, date: end }); xSet('yp-learn', L.filter(x => x.date >= addDays(end, -30))); }
    b.log = (b.log || []).concat({ date: end, n: 1, lid, u: [u] }).slice(-80);
  } else {
    S.delete(u);
    const i = (b.log || []).findIndex(l => l.date === end && l.u && l.u.includes(u));
    if (i >= 0) {
      const l = b.log[i]; l.u = l.u.filter(x => x !== u); l.n = l.u.length;
      if (!l.n) { b.log.splice(i, 1); if (l.lid) xSet('yp-learn', xGet('yp-learn', []).filter(x => x.id !== l.lid)); }
    }
  }
  bkSetMarks(b, S); saveBooks(B);
}
let bookToc = null;
function bookTocHtml(b) {
  const T = tocOf(b); if (!T || bookToc !== b.id) return '';
  const S = bkMarked(b), nx = bkNextUnit(b); let ch = '', html = '';
  T.slice(0, b.total).forEach(([k, t], i) => {
    const u = i + 1, m = t.match(/^Ch(\d+) ([^·]+?) · (.*)$/);
    if (m && m[1] !== ch) { ch = m[1]; html += `<div class="bt-ch">Chapter ${m[1]} · ${esc(m[2])}</div>`; }
    html += `<label class="bt-row${S.has(u) ? ' on' : ''}${u === nx ? ' nx' : ''}"><input type="checkbox" data-bu="${u}" ${S.has(u) ? 'checked' : ''}><b>${esc(k)}</b><span>${esc(m ? m[3] : t)}</span></label>`;
  });
  return `<div class="bk-toc">${html}</div>`;
}
function bindBookToc(el, b, end) {
  el.querySelectorAll('[data-bu]').forEach(c => c.onchange = () => {
    const st = el.querySelector('.bk-toc').scrollTop;
    bkMark(b.id, +c.dataset.bu, c.checked, end);
    if (data) render(data);
    const box = document.querySelector(`.book[data-id="${b.id}"] .bk-toc`); if (box) box.scrollTop = st;
  });
  const box = el.querySelector('.bk-toc'), nx = box && box.querySelector('.bt-row.nx');
  if (box && nx && !box.dataset.sc) { box.scrollTop = Math.max(0, nx.offsetTop - box.offsetTop - 60); box.dataset.sc = '1'; }
}

// ---- 5) 진도 밀림 알림: 처음 정한 하루 분량보다 2일치 넘게 밀리면 '마감일 미루기' 또는 '하루 분량 늘리기'
const studyDays = (a, z) => { let n = 0; for (let x = a; x <= z && n < 400; x = addDays(x, 1)) if (!isRest(x)) n++; return n; };
const bkTodayN = (b, end) => (b.log || []).filter(l => l.date === end).reduce((a, l) => a + l.n, 0);
function bkReplan(b, end) { b.plan = { from: end, done: Math.max(0, b.done - bkTodayN(b, end)), due: b.due }; }
function bookBehind(d, b) {
  const end = d.period.end, pl = b.plan;
  if (!pl || b.done >= b.total || pl.from >= end) return null;
  const tot = studyDays(pl.from, pl.due); if (!tot) return null;
  const rate = (b.total - pl.done) / tot, base = Math.max(1, Math.round(rate));   // 처음 계획의 하루 속도
  const before = b.done - bkTodayN(b, end);
  const expect = Math.min(b.total, pl.done + rate * studyDays(pl.from, addDays(end, -1)));
  const lag = (expect - before) / rate;
  if (lag <= 2) return null;
  const left = b.total - before, need = Math.ceil(left / rate - 1e-9);
  let x = end, c = isRest(end) ? 0 : 1; while (c < need && c < 400) { x = addDays(x, 1); if (!isRest(x)) c++; }
  const dl = b.due >= end ? studyDays(end, b.due) : 0, per2 = dl ? Math.ceil(left / dl) : null;
  const L = { lag: Math.floor(lag), base, newDue: x > b.due ? x : null, per2: per2 > rate ? per2 : null };
  return L.newDue || L.per2 ? L : null;   // 이미 마감일을 늦춰 둔 경우 등 고를 게 없으면 알림 안 함
}
function bookLateHtml(d, b) {
  const L = bookBehind(d, b); if (!L) return '';
  const u = n => unitN(b.unit, n);
  return `<div class="bk-late"><div>⏰ 처음 계획(하루 ${u(L.base)})보다 <b>${L.lag}일치</b> 밀렸어요. 어떻게 맞출까요?</div>
    <div class="bk-late-b">${L.newDue ? `<button class="btn" data-blate="due">마감일 미루기<small>${xMd(b.due)} → ${xMd(L.newDue)} · 하루 ${u(L.base)}</small></button>` : ''}
    ${L.per2 ? `<button class="btn" data-blate="per">하루 분량 늘리기<small>하루 ${u(L.base)} → ${u(L.per2)} · 마감 그대로</small></button>` : ''}</div></div>`;
}
function bindBookLate(el, d, b) {
  el.querySelectorAll('[data-blate]').forEach(btn => btn.onclick = () => {
    const L = bookBehind(d, b); if (!L) return;
    const B = books(), x = B.find(y => y.id === b.id); if (!x) return;
    if (btn.dataset.blate === 'due') x.due = L.newDue;
    bkReplan(x, d.period.end); saveBooks(B); if (data) render(data);
  });
}
// 계획 기준이 없는 교재(예전에 넣은 것)는 오늘부터 기준을 잡음
function bookPlanInit(end) {
  const B = books(); let ch = false;
  B.forEach(b => { if (!b.plan && b.done < b.total) { bkReplan(b, end); ch = true; } });
  if (ch) saveBooks(B);
}

// ---- 8) 오늘 할 일 순서 바꾸기: 줄을 길게 눌러 끌기 (yp-td-order: 날짜별 key 순서)
const tdOrder = end => (xGet('yp-td-order', {})[end] || []);
function tdOrderSave(end, keys) {
  const O = xGet('yp-td-order', {}); O[end] = keys;
  Object.keys(O).filter(k => k < addDays(end, -7)).forEach(k => delete O[k]);
  xSet('yp-td-order', O);
}
let tdDrag = null, tdNoClick = 0;
function bindTdDrag(box, d) {
  if (box.dataset.drag) return; box.dataset.drag = '1';
  const end = () => d.period.end;
  const inList = el => el === box || el.classList.contains('hp-body');   // 파트 묶음 안에서는 그 묶음끼리
  const rowsOf = p => [...p.querySelectorAll(':scope > .ti-row:not(.done)')];
  box.addEventListener('pointerdown', e => {
    const row = e.target.closest('.ti-row'); if (!row || !inList(row.parentNode) || row.classList.contains('done') || e.target.closest('button')) return;
    if ((e.pointerType === 'mouse' && e.button !== 0) || box.querySelector('.score-ask') || rowsOf(row.parentNode).length < 2) return;
    const st = { row, x: e.clientX, y: e.clientY, cy: e.clientY, on: false };
    st.t = setTimeout(() => {
      st.on = true; st.y0 = st.cy; st.top0 = row.offsetTop; row.classList.add('dragging'); box.classList.add('dragging-list');
      if (navigator.vibrate) try { navigator.vibrate(12); } catch {}
    }, 380);
    tdDrag = st;
  });
  document.addEventListener('pointermove', e => {
    const st = tdDrag; if (!st) return;
    st.cy = e.clientY;
    if (!st.on) { if (Math.abs(e.clientX - st.x) > 8 || Math.abs(e.clientY - st.y) > 8) { clearTimeout(st.t); tdDrag = null; } return; }
    e.preventDefault();
    const row = st.row, p = row.parentNode, L = rowsOf(p), i = L.indexOf(row), prev = L[i - 1], next = L[i + 1], mid = el => { const r = el.getBoundingClientRect(); return r.top + r.height / 2; };
    if (prev && e.clientY < mid(prev)) p.insertBefore(row, prev);
    else if (next && e.clientY > mid(next)) p.insertBefore(row, next.nextSibling);
    row.style.transform = `translateY(${e.clientY - st.y0 - (row.offsetTop - st.top0)}px)`;
  }, { passive: false });
  const stop = () => {
    const st = tdDrag; tdDrag = null; if (!st) return; clearTimeout(st.t);
    if (!st.on) return;
    st.row.classList.remove('dragging'); box.classList.remove('dragging-list'); st.row.style.transform = '';
    tdNoClick = Date.now();
    const keys = [...box.querySelectorAll('.ti-row [data-tk]')].map(c => c.dataset.tk);
    tdOrderSave(end(), keys);
    if (data) render(data);
  };
  document.addEventListener('pointerup', stop);
  document.addEventListener('pointercancel', stop);
  document.addEventListener('touchmove', e => { if (tdDrag && tdDrag.on) e.preventDefault(); }, { passive: false });
  box.addEventListener('click', e => { if (Date.now() - tdNoClick < 400) { e.preventDefault(); e.stopPropagation(); } }, true);
  box.addEventListener('contextmenu', e => { if (tdDrag) e.preventDefault(); });
}

// ---- 9) 오늘 할 일 한 번에 복사 (열품타 할 일에 붙여 넣기 좋게, 열품타에서 온 건 뺌)
async function tdCopy(d, btn) {
  const end = d.period.end, L = todayItems(d).filter(x => !x.done && x.src !== 'ypt');
  if (!L.length) { btn.textContent = '남은 할 일이 없어요'; setTimeout(() => btn.textContent = '📋 복사', 1500); return; }
  const text = `[${+end.slice(5, 7)}/${+end.slice(8)} ${wdOf(end)}] 오늘 할 일\n` + L.map(x => `- ${x.sub ? `(${x.sub}) ` : ''}${x.title}`).join('\n');
  try { await navigator.clipboard.writeText(text); btn.textContent = `복사됨 ✓ ${L.length}개`; }
  catch { prompt('아래 내용을 복사하세요', text); }
  setTimeout(() => { if (btn.isConnected) btn.textContent = '📋 복사'; }, 1600);
}

// ---- 10) 목표 달성 축하: 하루 목표를 처음 채운 걸 본 순간 한 번 (yp-cheer-goal = 축하한 날짜)
function celebrateCheck(d) {
  const end = d.period.end, g = dayGoal(d, end), now = d.today.minutes;
  if (!g || now < g || localStorage.getItem('yp-cheer-goal') === end) return;
  localStorage.setItem('yp-cheer-goal', end);
  const G = (typeof CHEER_SETS !== 'undefined' && CHEER_SETS.good) || ['오늘 목표를 채웠어요!'];
  showCelebrate(`오늘 목표 ${hm(g)} 달성!`, `지금 ${hm(now)} · ${G[Math.floor(Math.random() * G.length)]}`);
}
function showCelebrate(title, sub) {
  document.querySelectorAll('.celebrate').forEach(x => x.remove());
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const C = ['#4f7cff', '#2fbf71', '#9b6bff', '#ff9f43', '#ff5d8f', '#ffd23f'];
  const el = document.createElement('div'); el.className = 'celebrate'; el.setAttribute('role', 'status');
  el.innerHTML = (reduce ? '' : [...Array(36)].map((_, i) => `<i style="left:${Math.random() * 100}%;background:${C[i % C.length]};animation-delay:${(Math.random() * 0.6).toFixed(2)}s;animation-duration:${(1.8 + Math.random() * 1.2).toFixed(2)}s;--r:${Math.round(Math.random() * 720 - 360)}deg;--x:${Math.round(Math.random() * 80 - 40)}px"></i>`).join('')) +
    `<div class="cel-card"><div class="cel-t">🎉 ${esc(title)}</div><div class="cel-s">${esc(sub)}</div></div>`;
  document.body.appendChild(el);
  setTimeout(() => el.classList.add('out'), 4200);
  setTimeout(() => el.remove(), 4800);
}

function renderMore6(d) {
  try { celebrateCheck(d); } catch (e) { console.error(e); }
}
