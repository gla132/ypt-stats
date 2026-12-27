// 2026-12-21 전체 점검에서 고른 것 (Yoon 고름: 13 A안 · 18 · 19B)
//  13A 할 일 탭 위쪽: 숫자 3칸 + 과목 칩 두 줄 → 한 줄 칩 '남은 N개 · 열품타 N · 7일 N% · 과목 ▾'
//  18  영어 학습기 목차에서 아직 안 푼 칸 '0%' → '시작 전'
//  19B 자주 걸리는 함정(2번 이상 틀림) 세기 → 2026-12-27부터 할 일 › 문법 탭 추천(feat-suggest.js)에서 보여 줌
//  (21 · 25 '오늘 영어' 진행 줄·연속 기록은 2026-12-27에 '오늘 영어'와 함께 없앰)
function p21Read(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch { return d; } }

// ---------- 13A 할 일 탭 위쪽 한 줄
function p21TodoRow(d) {
  const box = document.getElementById('todoChips'); if (!box || !d) return;
  const items = (d.todos && d.todos.items) || [], end = d.period.end;
  const wk = items.filter(x => String(x.date || '').slice(0, 10) >= addDays(end, -6));
  let TI = null; try { TI = todayItems(d); } catch (e) {}
  const left = TI ? TI.filter(x => !x.done).length : null, ypt = items.filter(x => !isDoneTodo(x)).length;
  const rate = wk.length ? Math.round(wk.filter(isDoneTodo).length / wk.length * 100) : null;
  const subs = [...new Set([...subjList(d), ...items.map(x => x.subject || '기타')])];
  if (todoSubj && !subs.includes(todoSubj)) todoSubj = '';
  const opt = k => { const n = items.filter(x => (x.subject || '기타') === k && !isDoneTodo(x)).length; return `<option value="${esc(k)}"${todoSubj === k ? ' selected' : ''}>${esc(k)}${n ? ` (미완 ${n})` : ''}</option>`; };
  box.classList.add('p21-row');
  box.innerHTML = `<span class="p21-c" title="오늘 남은 할 일">남은 <b>${left == null ? '-' : left + '개'}</b></span>`
    + `<span class="p21-c" title="열품타 할 일 중 아직 안 끝낸 것">열품타 <b>${ypt}</b></span>`
    + `<span class="p21-c" title="최근 7일 열품타 할 일 완료율">7일 <b>${rate == null ? '-' : rate + '%'}</b></span>`
    + `<label class="p21-c p21-sel${todoSubj ? ' on' : ''}"><span class="p21-dot" style="background:${todoSubj ? subjectColor(todoSubj) : 'transparent'}"></span><select aria-label="과목 고르기"><option value="">전체</option>${subs.map(opt).join('')}</select><i aria-hidden="true">▾</i></label>`;
  box.querySelector('select').onchange = e => {
    todoSubj = e.target.value; localStorage.setItem('yp-todo-subj', todoSubj);
    p21TodoRow(d); renderPlan(d); if (lastTodos) renderTodos(d, lastTodos);
  };
}
if (typeof renderTodoChips === 'function') renderTodoChips = p21TodoRow;   // 원래 과목 칩 줄 대신

// ---------- 18 영어 학습기: 안 푼 칸 0% → '시작 전'
function p21NotStarted(doc) {
  doc.querySelectorAll('.k1>b,.k2>b,.k3>b,.k4>b').forEach(b => { if (b.textContent.trim() === '0%') { b.textContent = '시작 전'; b.classList.add('p21-ns'); } });
  doc.querySelectorAll('.kbl').forEach(e => { if (/^\s*\S+ 0%\s*$/.test(e.textContent)) e.textContent = e.textContent.replace('0%', '시작 전'); });
}
function p21HookFrame() {
  const f = document.getElementById('quizFrame'); if (!f || f.dataset.p21) return;
  f.dataset.p21 = '1';
  const on = () => {
    const doc = f.contentDocument; if (!doc || !doc.body) return;
    if (!doc.getElementById('p21St')) { const st = doc.createElement('style'); st.id = 'p21St'; st.textContent = '.p21-ns{font-size:.8em;opacity:.75}.nav button[data-v="sug"]{display:none}'; doc.head.appendChild(st); }   // '학습 제안'은 할 일 파트 탭으로
    p21NotStarted(doc);
    let t = 0; new MutationObserver(() => { clearTimeout(t); t = setTimeout(() => p21NotStarted(doc), 30); }).observe(doc.body, { childList: true, subtree: true });
  };
  f.addEventListener('load', on); if (f.contentDocument && f.contentDocument.readyState === 'complete') on();
}

// ---------- 19B 자주 걸리는 함정
//   틀린 기록(gq2-att, 김영 문법) 전부에서 함정 이름(quiz/bank.js HOT, feat-quiz.js가 읽어 둔 QZ_HOT)별로 틀린 횟수를 셈. 2번 이상만.
function p21Traps() {
  if (typeof QZ_HOT === 'undefined' || !QZ_HOT) return [];
  const by = {}, att = (p21Read('gq2-att', []) || []).filter(a => a && (!a.book || a.book === 'kimyoung'));
  // (다음 제안 1) 함정 모아 풀기(mode point)를 다 맞힌 때 → 그 함정은 그 뒤에 또 틀린 것만 셈(그 전 틀린 건 '해결됨')
  const okAt = {};
  att.filter(a => a.mode === 'point' && a.total && a.score === a.total).forEach(a => (a.answers || []).forEach(r => { const n = QZ_HOT[r.qid]; if (n) okAt[n] = Math.max(okAt[n] || 0, a.ts || 0); }));
  p21Traps.solved = Object.keys(okAt).length;
  att.forEach(a => (a.answers || []).forEach(r => {
    if (r.ok) return;
    const name = QZ_HOT[r.qid]; if (!name || (okAt[name] && (a.ts || 0) <= okAt[name])) return;
    const u = r.qid.slice(0, r.qid.indexOf('-')), g = by[name] = by[name] || { name, n: 0, us: {}, ts: 0 };
    g.n++; g.us[u] = (g.us[u] || 0) + 1; g.ts = Math.max(g.ts, a.ts || 0);
  }));
  return Object.values(by).filter(g => g.n >= 2).sort((a, b) => b.n - a.n || b.ts - a.ts).slice(0, 5);
}
function quizOpenTraps(list) {
  if (!list || !list.length) return;
  location.hash = 'quiz';
  let n = 0;
  const tryIt = () => {
    const f = document.getElementById('quizFrame'), w = f && f.getAttribute('src') && f.contentWindow;
    if (w && w.GQ && w.document.querySelector('#view') && w.document.querySelector('#view').children.length) {
      w.GQ.ensure().then(() => { if (!(w.GQ.points && w.GQ.points(list))) w.GQ.point(list[0][0], list[0][1]); });
      return;
    }
    if (++n < 60) setTimeout(tryIt, 250);
  };
  setTimeout(tryIt, 150);
}
// ---------- 28 학습기 어느 책·단원이든 바로 열기 (어휘·숙어 카드 '몰랐어요' 3번 → 그 단원 퀴즈)
//   학습기는 책을 gq2-book에서 읽으므로, 다른 책이면 그 값을 바꾸고 학습기를 다시 읽은 뒤 GQ.flow(단원)
function quizOpenUnit(book, u) {
  location.hash = 'quiz';
  let n = 0, reloaded = false;
  const tryIt = () => {
    const f = document.getElementById('quizFrame'), w = f && f.getAttribute('src') && f.contentWindow;
    const ready = w && !w.__p21old && w.GQ && w.document.querySelector('#view') && w.document.querySelector('#view').children.length;
    if (ready) {
      if (p21Read('gq2-book', 'kimyoung') !== book && !reloaded) { reloaded = true; localStorage.setItem('gq2-book', JSON.stringify(book)); w.__p21old = 1; w.location.reload(); setTimeout(tryIt, 600); return; }
      if (!reloaded && p21Read('gq2-book', 'kimyoung') === book) reloaded = true;
      if (reloaded) { try { w.GQ.flow(u); } catch (e) { console.warn('quizOpenUnit', e); } return; }
    }
    if (++n < 80) setTimeout(tryIt, 250);
  };
  if (p21Read('gq2-book', 'kimyoung') !== book) { const f = document.getElementById('quizFrame'); if (f && !f.getAttribute('src')) { localStorage.setItem('gq2-book', JSON.stringify(book)); reloaded = true; } }
  setTimeout(tryIt, 150);
}

// ---------- 붙이기
window.addEventListener('load', () => setTimeout(p21HookFrame, 1800));
window.addEventListener('hashchange', () => { if (/^(study|quiz)$/.test(location.hash.slice(1))) p21HookFrame(); });
(function p21Style() {
  const st = document.createElement('style'); st.id = 'p21Style';
  st.textContent = `#todoChips.p21-row{flex-wrap:nowrap;justify-content:flex-start;gap:5px;overflow-x:auto;margin:0 0 12px;padding:6px;border-radius:14px;background:var(--chipon)}
#keys-todo{display:none!important}
.p21-c{flex:none;display:inline-flex;align-items:center;gap:4px;min-height:40px;padding:0 10px;border-radius:999px;background:var(--card);border:1px solid var(--line);font-size:13px;color:var(--ink2);white-space:nowrap}.p21-c b{color:var(--ink);font-variant-numeric:tabular-nums}
.p21-sel{position:relative;cursor:pointer;padding-right:22px}.p21-sel.on{border-color:var(--ink);font-weight:700}.p21-sel select{appearance:none;-webkit-appearance:none;border:0;background:transparent;font:inherit;color:var(--ink);padding:0;max-width:96px;cursor:pointer}.p21-sel i{position:absolute;right:8px;font-style:normal;font-size:11px;pointer-events:none}.p21-dot{width:8px;height:8px;border-radius:50%;flex:none}`;
  document.head.appendChild(st);
})();
