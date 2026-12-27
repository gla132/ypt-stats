// 2026-12-21 전체 점검에서 고른 것 (Yoon 고름: 13 A안 · 18 · 19 B안 · 21 · 25)
//  13A 할 일 탭 위쪽: 숫자 3칸 + 과목 칩 두 줄 → 한 줄 칩 '남은 N개 · 열품타 N · 7일 N% · 과목 ▾'
//  18  영어 학습기 목차에서 아직 안 푼 칸 '0%' → '시작 전'
//  19B 학습 › 영어 맨 위 '🪤 자주 걸리는 함정 (2번 이상)' 카드: 함정별 틀린 수·단원, 누르면 그 함정 문제만 풂
//  21  오늘 영어 카드에 '12월 목표(남으면 1월 목표): 김영 문법 이론 U0~U20 1회독' 진행 줄(통과 단원 수·하루 몇 단원)
//  25  오늘 영어를 끝낸 날 기록(yp-ten-log) → 달력에 🇬🇧, 오늘 영어 카드에 연속 기록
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
    if (!doc.getElementById('p21St')) { const st = doc.createElement('style'); st.id = 'p21St'; st.textContent = '.p21-ns{font-size:.8em;opacity:.75}'; doc.head.appendChild(st); }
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
// (12-21 다음 제안 7) 여러 함정을 한 번에: 학습기 GQ.points([[단원, 함정 이름], …]) (학습기 1797820315-d455부터). 옛 판이면 첫 함정만.
function p21TrapQ(T) {   // 모아 풀기 문제 수(학습기가 15문제까지 섞어 냄)
  if (typeof QZ_HOT === 'undefined' || !QZ_HOT) return 0;
  const want = new Set(T.flatMap(g => Object.keys(g.us).map(u => u + '|' + g.name)));
  return Math.min(15, Object.entries(QZ_HOT).filter(([q, n]) => want.has(q.slice(0, q.indexOf('-')) + '|' + n)).length);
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
function p21Ago(ts) { if (!ts) return ''; const d = Math.floor((Date.now() - ts) / 864e5); return d <= 0 ? '오늘' : d === 1 ? '어제' : d + '일 전'; }
function p21TrapCard() {
  const sec = document.getElementById('secQuiz'); if (!sec) return;
  let box = document.getElementById('p21Trap');
  const T = p21Traps();
  if (!T.length) {
    if (!p21Traps.solved) { if (box) box.remove(); return; }
    if (!box) { box = document.createElement('div'); box.id = 'p21Trap'; box.className = 'p21-trap'; sec.prepend(box); }
    box.innerHTML = `<div class="p21-th"><b>🪤 자주 걸리는 함정</b><span>✓ 해결 ${p21Traps.solved}개</span></div><p class="p21-ok">2번 이상 틀린 함정이 이제 없어요. 다 맞혀서 내린 함정은 또 틀리면 다시 나와요.</p>`;
    return;
  }
  if (!box) { box = document.createElement('div'); box.id = 'p21Trap'; box.className = 'p21-trap'; sec.prepend(box); }
  const max = T[0].n;
  box.innerHTML = `<div class="p21-th"><b>🪤 자주 걸리는 함정</b><span>2번 이상 틀린 것${p21Traps.solved ? ` · ✓ 해결 ${p21Traps.solved}` : ''}</span></div>`
    + T.map((g, i) => { const us = Object.keys(g.us).sort((a, b) => g.us[b] - g.us[a]); return `<button class="p21-tr" data-i="${i}" aria-label="${esc(quizTrapShort(g.name))} 함정 문제 풀기"><span class="p21-tn">${esc(quizTrapShort(g.name))}<small>${us.join('·')}${i === 0 && g.ts ? ' · 최근 ' + p21Ago(g.ts) : ''}</small></span><span class="p21-tb"><i style="width:${Math.round(g.n / max * 100)}%"></i></span><b>${g.n}번</b></button>`; }).join('')
    + `<button class="p21-tgo" id="p21TrapAll">🪤 함정만 모아 다시 풀기 (${p21TrapQ(T)}문제)</button>`;
  document.getElementById('p21TrapAll').onclick = () => quizOpenTraps(T.flatMap(g => Object.keys(g.us).map(u => [u, g.name])));
  box.querySelectorAll('[data-i]').forEach(b => b.onclick = () => {
    const g = T[+b.dataset.i], u = Object.keys(g.us).sort((a, c) => g.us[c] - g.us[a])[0];
    if (typeof quizOpenTrap === 'function') quizOpenTrap(u, g.name);
  });
}

// ---------- 25 오늘 영어 끝낸 날 · 연속 기록 / 21 문법 이론 1회독(12월 → 1월)
function p21TenLog() { return p21Read('yp-ten-log', []) || []; }
function p21TenStreak(today) {
  const L = new Set(p21TenLog()); let day = L.has(today) ? today : addDays(today, -1), n = 0;
  while (L.has(day)) { n++; day = addDays(day, -1); }
  return n;
}
const P21_GRAM = Array.from({ length: 21 }, (_, i) => 'U' + i);   // 김영편입 문법 이론 U0~U20
function p21GramLine(today) {
  if (today > '2027-01-31') return '';
  const jan = today > '2026-12-31';   // 12월에 못 끝낸 만큼 1월 목표로 이어 감
  const prog = (p21Read('gq2-state', {}) || {}).progress || {};
  const done = P21_GRAM.filter(u => prog[u] && prog[u].passed).length, left = P21_GRAM.length - done;
  const days = Math.max(1, Math.round((Date.parse(jan ? '2027-01-31' : '2026-12-31') - Date.parse(today)) / 864e5) + 1);
  const per = Math.min(left, Math.max(jan ? 1 : 2, Math.ceil(left / days)));   // (다음 제안 10) 12월은 하루 2단원 이상
  return `<div class="p21-goal"><b>🎯 ${jan ? 1 : 12}월 목표</b> 김영 문법 이론 U0~U20 1회독 <b>${done}/21</b>${left ? ` · 남은 ${days}일 · 하루 <b>${per}단원</b>` : ' · 다 했어요 🎉'}<span class="p21-gb"><i style="width:${Math.round(done / 21 * 100)}%"></i></span>${p21UnitTrapBtn()}</div>`;
}
// (다음 제안 10) 오늘 단원(학습기 다음 단원, 없으면 마지막으로 통과한 단원)의 함정 모아 5분
function p21UnitTraps() {
  if (typeof QZ_HOT === 'undefined' || !QZ_HOT) return null;
  const G = p21Read('gq2-today', {}) || {}, prog = (p21Read('gq2-state', {}) || {}).progress || {};
  const passed = P21_GRAM.filter(u => prog[u] && prog[u].passed);
  const cands = [G.next, passed[passed.length - 1]].filter(Boolean);
  for (const u of cands) {
    const names = [...new Set(Object.entries(QZ_HOT).filter(([q]) => q.startsWith(u + '-')).map(([, n]) => n))];
    if (names.length) return { u, list: names.map(n => [u, n]) };
  }
  return null;
}
function p21UnitTrapBtn() {
  const T = p21UnitTraps(); if (!T) return '';
  return `<button class="p21-ut" id="p21UnitTrap" data-u="${esc(T.u)}">🪤 ${esc(T.u)} 같은 단원 함정 5분 ›</button>`;
}
// (다음 제안 8) 오늘 영어를 다 하면 오늘 할 일에 '🇬🇧 오늘 영어 3단계'를 체크된 채로 넣음(이미 있으면 체크만)
const P21_TEN_TODO = '🇬🇧 오늘 영어 3단계';
function p21TenTodo(day) {
  if (typeof myPlan !== 'function') return;
  const P = myPlan(), L = P[day] = P[day] || [], x = L.find(y => y.title === P21_TEN_TODO);
  if (x && x.done) return;
  if (x) x.done = true; else L.push({ title: P21_TEN_TODO, subject: '', done: true, auto: 'ten' });
  savePlan(P);
  if (typeof data !== 'undefined' && data && typeof render === 'function') setTimeout(() => render(data), 0);
}
if (typeof tenRender === 'function') {
  const _p21Ten = tenRender;
  tenRender = function () {
    _p21Ten();
    const box = document.getElementById('secTodayEn'); if (!box) return;
    const s = tenState(), P = tenPlan(), today = s.date;
    if (tenNextStep(s, P) < 0 && s.done.some(x => x)) {   // 오늘 영어 끝 → 기록(하나라도 직접 한 날만)
      const L = p21TenLog(); if (!L.includes(today)) { L.push(today); try { localStorage.setItem('yp-ten-log', JSON.stringify(L.slice(-400))); } catch (e) {} }
      p21TenTodo(today);
    }
    const n = p21TenStreak(today), h = box.querySelector('.ten-h span');
    if (h && n) h.insertAdjacentHTML('afterbegin', `<em class="p21-st">🔥 ${n}일 연속</em> `);
    const ol = box.querySelector('.ten-l'), g = p21GramLine(today);
    if (ol && g) ol.insertAdjacentHTML('beforebegin', g);
    const ut = document.getElementById('p21UnitTrap'); if (ut) ut.onclick = () => { const T = p21UnitTraps(); if (T) quizOpenTraps(T.list); };
  };
}
// 달력: 오늘 영어 끝낸 날 🇬🇧
if (typeof drawCal === 'function') {
  const _p21Cal = drawCal;
  drawCal = function (...a) {
    _p21Cal.apply(this, a);
    const L = new Set(p21TenLog()), g = document.getElementById('calGrid'); if (!g || !L.size) return;
    const lg = document.querySelector('.cal-legend'); if (lg && !lg.querySelector('.p21-en-l')) lg.insertAdjacentHTML('beforeend', '<span class="p21-en-l">🇬🇧 오늘 영어 끝</span>');
    g.querySelectorAll('button[data-d]').forEach(b => { if (L.has(b.dataset.d)) { b.insertAdjacentHTML('beforeend', '<span class="p21-en" aria-label="오늘 영어 끝">🇬🇧</span>'); b.setAttribute('aria-label', b.getAttribute('aria-label') + ' 오늘 영어 끝'); } });
  };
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

// ---------- (다음 제안 2) 밤 10시~새벽 5시: 오늘 영어 아직 안 했고 어제까지 연속 기록이 있으면 홈 맨 위 한 줄
function p21NightWarn() {
  let el = document.getElementById('p21Night');
  const h = new Date().getHours(), late = h >= 22 || h < 5;
  const today = typeof tenToday === 'function' ? tenToday() : '', L = new Set(p21TenLog());
  const n = today && !L.has(today) ? p21TenStreak(today) : 0;
  if (!late || !n || location.hash.slice(1)) { if (el) el.hidden = true; return; }
  if (!el) {
    const at = document.getElementById('notice'); if (!at) return;
    at.insertAdjacentHTML('afterend', '<button class="p21-night" id="p21Night"></button>'); el = document.getElementById('p21Night');
    el.onclick = () => { location.hash = 'study'; };
  }
  el.hidden = false;
  el.innerHTML = `🔥 오늘 영어 <b>${n}일 연속</b>이 오늘 안 하면 끊겨요 · 지금 하기 ›`;
}
// ---------- 붙이기
window.addEventListener('load', () => setTimeout(() => { p21HookFrame(); p21TrapCard(); if (typeof tenRender === 'function') tenRender(); }, 1800));   // QZ_HOT(함정 이름)는 1.5초 뒤 읽힘
window.addEventListener('hashchange', () => { p21NightWarn(); if (/^(study|quiz)$/.test(location.hash.slice(1))) { p21HookFrame(); p21TrapCard(); } });
window.addEventListener('load', () => { setTimeout(p21NightWarn, 2000); setInterval(p21NightWarn, 60000); });
window.addEventListener('storage', e => { if (e.key === 'gq2-att' || e.key === 'yp-qz-hot') p21TrapCard(); });
window.addEventListener('message', e => { if (e.origin === location.origin && e.data && e.data.gq) setTimeout(p21TrapCard, 300); });
(function p21Style() {
  const st = document.createElement('style'); st.id = 'p21Style';
  st.textContent = `#todoChips.p21-row{flex-wrap:nowrap;justify-content:flex-start;gap:5px;overflow-x:auto;margin:0 0 12px;padding:6px;border-radius:14px;background:var(--chipon)}
#keys-todo{display:none!important}
.p21-c{flex:none;display:inline-flex;align-items:center;gap:4px;min-height:40px;padding:0 10px;border-radius:999px;background:var(--card);border:1px solid var(--line);font-size:13px;color:var(--ink2);white-space:nowrap}.p21-c b{color:var(--ink);font-variant-numeric:tabular-nums}
.p21-sel{position:relative;cursor:pointer;padding-right:22px}.p21-sel.on{border-color:var(--ink);font-weight:700}.p21-sel select{appearance:none;-webkit-appearance:none;border:0;background:transparent;font:inherit;color:var(--ink);padding:0;max-width:96px;cursor:pointer}.p21-sel i{position:absolute;right:8px;font-style:normal;font-size:11px;pointer-events:none}.p21-dot{width:8px;height:8px;border-radius:50%;flex:none}
.p21-trap{margin:0 0 10px;padding:12px 14px;border-radius:14px;background:var(--card);border:1.5px dashed #f08a00}.p21-th{display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin-bottom:4px}.p21-th b{font-size:16px}.p21-th span{font-size:12.5px;color:var(--mute)}
.p21-tr{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(50px,1fr) auto;align-items:center;gap:10px;width:100%;min-height:44px;padding:4px 0;border:0;background:none;font:inherit;color:var(--ink);text-align:left;cursor:pointer}.p21-tn{font-size:14px;font-weight:600;min-width:0;overflow-wrap:anywhere}.p21-tn small{display:block;font-size:12px;font-weight:400;color:var(--mute)}
.p21-tb{height:8px;border-radius:99px;background:var(--line);overflow:hidden}.p21-tb i{display:block;height:100%;background:#f08a00}.p21-tr>b{color:#d9480f;font-size:14px}
.p21-tgo{width:100%;min-height:44px;margin-top:6px;border:0;border-radius:12px;background:#f08a00;color:#fff;font:inherit;font-weight:700;font-size:14.5px;cursor:pointer;padding:0 10px}
.p21-goal{margin:8px 0 0;padding:8px 10px;border-radius:10px;background:var(--chipon);font-size:13px;color:var(--ink2)}.p21-goal b{color:var(--ink)}.p21-gb{display:block;height:6px;margin-top:6px;border-radius:99px;background:var(--line);overflow:hidden}.p21-gb i{display:block;height:100%;background:var(--blue)}
.p21-ut{display:block;margin-top:8px;min-height:36px;padding:0 12px;border-radius:999px;border:1px solid #f08a00;background:var(--card);color:#c2410c;font:inherit;font-size:13px;font-weight:600;cursor:pointer}
.p21-ok{margin:4px 0 0;font-size:13px;color:var(--mute)}
.p21-night{display:block;width:100%;min-height:44px;margin:0 0 10px;padding:8px 14px;border-radius:14px;border:1.5px solid #e8590c;background:var(--card);color:var(--ink);font:inherit;font-size:14px;text-align:left;cursor:pointer}.p21-night b{color:#e8590c}
.p21-st{font-style:normal;color:#e8590c;font-weight:700}
.rm-miss{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;margin:8px 0;padding:8px 10px;border-radius:10px;background:var(--chipon);font-size:13px}.rm-miss .btn{min-height:36px}
.cal button .p21-en{position:absolute;left:2px;bottom:1px;font-size:9px;line-height:1}`;
  document.head.appendChild(st);
})();
