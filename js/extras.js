// 추가 기능: 주간 계획판 · 교재 진도표 · 간격 복습 · 라이벌 · 모의고사 점수 · ⓘ 설명 · 아래 탭 바 · 손가락 동작
const xGet = (k, def) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? def : v; } catch { return def; } };
const xSet = (k, v) => localStorage.setItem(k, JSON.stringify(v));
const xMd = x => `${+x.slice(5, 7)}/${+x.slice(8)} (${wdOf(x)})`;
const xUid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
// 그날 공부한 시간 (오늘은 실시간 기록이 더 크면 그걸로)
const actOf = (d, day) => day === d.period.end ? Math.max((d.wide || {})[day] || 0, d.today.minutes) : ((d.wide || {})[day] || 0);
// 두 번 눌러야 지워지는 버튼
function armDelete(btn, fn) {
  if (btn.dataset.armed) return fn();
  btn.dataset.armed = '1'; const t = btn.textContent; btn.textContent = '한 번 더 누르면 삭제';
  setTimeout(() => { if (btn.isConnected) { delete btn.dataset.armed; btn.textContent = t; } }, 3000);
}

function renderExtras(d) {
  renderWeekPlan(d);
  renderBooks(d);
  renderReviews(d);
  renderScores(d);
  if (typeof renderMore === 'function') renderMore(d);   // today.js
}

// ---- 8) 주간 계획판: 월~일 실제 vs 목표, 남은 목표를 남은 날에 나눔
function weekLeft(d) {
  const end = d.period.end, ws = d.week.start, we = addDays(ws, 6);
  let past = 0; for (let x = ws; x < end; x = addDays(x, 1)) past += actOf(d, x);
  const L = []; for (let x = end; x <= we; x = addDays(x, 1)) if (!isRest(x)) L.push(x);
  const left = goals().weekly - past;
  return { past, left, L, per: left > 0 && L.length ? Math.round(left / L.length / 10) * 10 : null };
}
function weekPerDay(d, day) {
  const end = d.period.end, we = addDays(d.week.start, 6);
  if (day < end || day > we) return null;
  return weekLeft(d).per;
}
function renderWeekPlan(d) {
  const box = $('weekBody'); if (!box) return;
  if (typeof nextWeekApply === 'function') nextWeekApply(d);   // 지난주에 '다음 주에 적용'한 과목 목표
  const end = d.period.end, ws = d.week.start, g = goals(), W = weekLeft(d);
  const days7 = [...Array(7)].map((_, i) => addDays(ws, i));
  const done = days7.filter(x => x <= end).reduce((a, x) => a + actOf(d, x), 0), rest = Math.max(0, g.weekly - done);
  const rows = days7.map(x => {
    const a = x <= end ? actOf(d, x) : 0, r = isRest(x);
    const tg = r ? 0 : x < end ? dayGoal(d, x) : (W.per != null ? W.per : dayGoal(d, x));
    const ok = tg && a >= tg, cls = x === end ? ' today' : x > end ? ' future' : '';
    const pct = tg ? Math.min(100, a / tg * 100) : a ? 100 : 0;
    const right = r ? (a ? `🌿 ${hm(a)}` : '🌿 쉬는 날') : x > end ? `목표 ${hm(tg)}` : `${hm(a)} / ${hm(tg)}${ok ? ' ✓' : ''}`;
    return `<div class="wk-row${cls}"><span class="wk-d">${wdOf(x)}<small>${+x.slice(8)}</small></span>
      <div class="gb-track"><i class="${ok ? 'done' : ''}" style="width:${pct}%"></i></div><span class="wk-v">${right}</span></div>`;
  }).join('');
  // 과목별: 과목마다 이번 주 목표 vs 한 시간, 남은 날 하루 몇 분 (목표가 없으면 최근 비율로 나눈 하루 분량)
  const sg = subjGoals(), subs = Object.keys(sg).filter(k => sg[k] > 0), nL = W.L.length;
  let split = '';
  if (subs.length) split = `<div class="subhead">과목별 목표 <small><a href="#" id="sgEdit">목표 바꾸기</a></small></div>` + subs.map(k => {
    const now = d.week.subjects[k] || 0, goal = sg[k], r = now / goal, per = nL ? Math.ceil(Math.max(0, goal - now) / nL / 10) * 10 : 0;
    return `<div class="wk-sub"><span class="wk-sn"><i class="dot" style="background:${subjectColor(k)}"></i>${esc(k)}</span><div class="gb-track"><i style="width:${Math.min(100, r * 100)}%;background:${subjectColor(k)}"></i></div>
      <span class="wk-v">${hm(now)} / ${hm(goal)}${r >= 1 ? ' <b class="up">✓</b>' : per ? `<small>하루 ${hm(per)}</small>` : ''}</span></div>`;
  }).join('');
  else {
    const parts = W.per && nL ? Object.entries(allocFor(d, W.per).alloc).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]) : [];
    split = `<div class="subhead">과목별 <small><a href="#" id="sgEdit">과목별 목표 정하기</a></small></div>` +
      (parts.length ? `<div class="alloc">하루 나누기 (최근 기록 비율): ${parts.map(([k, v]) => `<span><i class="dot" style="background:${subjectColor(k)}"></i> ${esc(k)} ${hm(v)}</span>`).join(' · ')}</div>` : '') +
      '<p class="insight" style="color:var(--mute);margin-top:4px">과목마다 이번 주 목표를 정하면, 한 시간과 남은 날 하루 몇 분씩인지 보여 줘요.</p>';
  }
  split += '<div class="goalform" id="sgForm" hidden></div>';
  const msg = done >= g.weekly ? '이번 주 목표를 채웠어요! 🎉 남은 날은 복습 위주로 가볍게 가도 돼요.'
    : W.per != null ? `${(SET.restDays || []).length ? '쉬는 날을 빼고 ' : ''}남은 <b>${W.L.length}일</b>에 똑같이 나눴어요.${SET.weekFollow ? ' 하루 목표도 이 숫자를 따라가요.' : ''}` : '';
  box.innerHTML = `<div class="gb-text" style="margin-bottom:8px"><span>이번 주 <b>${hm(done)}</b> / ${hm(g.weekly)}</span><span>${rest ? `남은 ${hm(rest)}` : '달성 ✓'}</span></div>
    ${rows}<p class="insight" style="margin-top:10px">${msg}</p>
    <label class="set-row" style="border:0;padding-bottom:0"><span>하루 목표를 이번 주 남은 양에 맞추기<div class="d">켜면 오늘·남은 날의 하루 목표가 위 숫자로 바뀌어요</div></span>
    <input type="checkbox" class="sw" id="wkFollow" ${SET.weekFollow ? 'checked' : ''} aria-label="하루 목표를 주간 계획에 맞추기"></label>`;
  box.insertAdjacentHTML('beforeend', split);
  $('wkFollow').onchange = e => { saveSet({ weekFollow: e.target.checked }); if (data) render(data); };
  $('sgEdit').onclick = e => { e.preventDefault(); sgEditOpen(); };
  if (typeof nextWeekHtml === 'function') { box.insertAdjacentHTML('beforeend', nextWeekHtml(d)); bindNextWeek(d); }
  setTLDR('weekBody', W.per != null && done < g.weekly ? `남은 ${W.L.length}일 동안 하루 ${hm(W.per)}씩 하면 주간 목표 ${hm(g.weekly)}을 채워요.` : done >= g.weekly ? '이번 주 목표를 채웠어요.' : '');
}

// ---- 9) 교재 진도표
const books = () => xGet('yp-books', []);
const saveBooks = b => xSet('yp-books', b);
const UNITS = { Day: ['Day ', ''], '강': ['', '강'], Unit: ['Unit ', ''], '쪽': ['', '쪽'], '장': ['', '장'], '회': ['', '회'], '문제': ['', '번'], '개': ['', '개'] };
const unitTxt = (u, a, b) => { const [p, s] = UNITS[u] || ['', u]; return a === b ? `${p}${a}${s}` : `${p}${a}~${b}${s}`; };
const unitN = (u, n) => u === 'Day' || u === 'Unit' ? `${u} ${n}개` : `${n}${(UNITS[u] || ['', u])[1] || u}`;
function bookPace(d, b) {
  const end = d.period.end, due = b.due && b.due >= end ? b.due : null;
  const todayN = (b.log || []).filter(l => l.date === end).reduce((a, l) => a + l.n, 0);
  let days = 0; if (due) for (let x = end; x <= due && days < 400; x = addDays(x, 1)) if (!isRest(x)) days++;
  const left = Math.max(0, b.total - b.done);
  return { left, todayN, days, due, per: due && days ? Math.max(1, Math.ceil((left + todayN) / days)) : null };
}
// 진도 +n (복습 알림 켠 교재는 1·3·7일 복습 거리도 만듦) / 오늘 마지막 기록 되돌리기
function bookAdd(id, n, end) {
  const B = books(), b = B.find(x => x.id === id); if (!b) return;
  n = Math.min(n, b.total - b.done); if (n <= 0) return;
  const U = bkUnitsAt(b, b.done + 1, b.done + n), label = bkSpan(b, b.done + 1, b.done + n, true);   // 목차 체크표를 쓰면 안 한 단원부터
  const S = bkMarked(b); U.forEach(u => S.add(u)); bkSetMarks(b, S);
  const lid = b.rev ? xUid() : null;
  if (lid) { const L = xGet('yp-learn', []); L.push({ id: lid, label: `${b.name} ${label}`, sub: b.sub, date: end }); xSet('yp-learn', L.filter(x => x.date >= addDays(end, -30))); }
  b.log = (b.log || []).concat({ date: end, n: U.length, lid, u: U }).slice(-80);
  saveBooks(B);
}
function bookUndo(id, end) {
  const B = books(), b = B.find(x => x.id === id); if (!b) return;
  const i = (b.log || []).map(l => l.date).lastIndexOf(end); if (i < 0) return;
  const l = b.log.splice(i, 1)[0];
  if (l.u) { const S = bkMarked(b); l.u.forEach(u => S.delete(u)); bkSetMarks(b, S); } else { b.done = Math.max(0, b.done - l.n); delete b.marks; }
  if (l.lid) xSet('yp-learn', xGet('yp-learn', []).filter(x => x.id !== l.lid));
  saveBooks(B);
}
// 단어책 테스트 범위: 회독이 늘수록 넓게 (1회독 = 어제·오늘, 2회독 = 최근 5일치, 3회독부터 = 책 전체를 돌아가며)
const isVocabBook = b => b.unit === 'Day' || b.sub === '단어';
function bookTest(b, done, day, per) {
  if (!isVocabBook(b) || !per) return null;
  const r = b.round || 1, T = b.total, sun = addDays(day, 6 - WD.indexOf(wdOf(day)));
  const weekly = day === (isRest(sun) ? addDays(sun, -1) : sun);
  if (r === 1) {
    if (done < 1) return null;
    return weekly ? { a: Math.max(1, done - 7 * per + 1), b: done, why: '1회독 · 이번 주 누적', weekly } : { a: Math.max(1, done - 2 * per + 1), b: done, why: '1회독 · 어제·오늘 범위' };
  }
  if (r === 2) {
    const top = Math.max(done, Math.min(T, per));
    return weekly ? { a: 1, b: top, why: '2회독 · 처음부터 누적', weekly } : { a: Math.max(1, top - 5 * per + 1), b: top, why: '2회독 · 최근 5일치' };
  }
  if (weekly) return { a: 1, b: T, why: `${r}회독 · 전체 실전 테스트`, weekly };
  const ch = Math.max(5, per * 3), n = Math.ceil(T / ch), i = Math.floor(Date.parse(day) / 86400e3) % n;
  return { a: i * ch + 1, b: Math.min(T, (i + 1) * ch), why: `${r}회독 · 책 전체를 돌아가며` };
}
function bookTestToday(d, b) {
  const P = bookPace(d, b), cur = Math.min(b.total, b.done + Math.max(0, (P.per || 0) - P.todayN));
  return bookTest(b, cur, d.period.end, P.per || Math.max(1, Math.round(b.total / 30)));
}
// 다음 회독: 처음부터, 마감일은 지난 회독 걸린 날의 60% 뒤 (최소 7일). '○회독 시작' 버튼과 어휘 학습 자동 연동(feat-vocabbook.js)이 같이 씀
function bkStartRound(b, end) {
  const r = b.round || 1, from = (b.rounds || []).slice(-1)[0], took = Math.max(7, Math.round((Date.parse(end) - Date.parse((from && from.at) || b.start || addDays(end, -30))) / 86400e3));
  b.rounds = (b.rounds || []).concat({ r, at: end }); b.round = r + 1; b.done = 0; delete b.marks; b.due = addDays(end, Math.max(7, Math.ceil(took * 0.6)));
  b.plan = { from: end, done: 0, due: b.due };
}
let bookFormOpen = false, bookEdit = null;
function renderBooks(d) {
  const box = $('bookBody'); if (!box) return;
  const end = d.period.end; bookPlanInit(end); const B = books();
  const dd = (d.ddays || [])[0], defDue = dd && dd.date > end ? String(dd.date).slice(0, 10) : addDays(end, 30);
  const subs = subjList(d), rOpts = cur => [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(r => `<option value="${r}" ${r === cur ? 'selected' : ''}>${r}회독</option>`).join('');
  box.innerHTML = (B.length ? B.map(b => {
    const P = bookPace(d, b), pct = b.total ? Math.round(b.done / b.total * 100) : 0, fin = b.done >= b.total, r = b.round || 1;
    const status = fin ? `🎉 ${r}회독 끝!` : P.per ? `하루 ${unitN(b.unit, P.per)}씩 · ${xMd(P.due)}까지 ${P.days}일` : '마감일이 지났어요. 수정에서 날짜를 바꿔 주세요';
    const tt = fin ? null : bookTestToday(d, b);
    const done = (b.rounds || []).map(x => `${x.r}회독 ${xMd(x.at).replace(/ \(.\)/, '')}`).join(' · ');
    return `<div class="book" data-id="${b.id}">
      <div class="bk-top"><span><i class="dot" style="background:${subjectColor(b.sub)}"></i> <b>${esc(b.name)}</b> <span class="bk-round">${r}회독</span></span><span>${b.done}/${b.total} · ${pct}%</span></div>
      <div class="gb-track"><i class="${fin ? 'done' : ''}" style="width:${pct}%"></i></div>
      <div class="bk-sub">${status}${P.todayN ? ` · 오늘 +${P.todayN}${P.per && P.todayN >= P.per ? ' ✓' : ''}` : ''}${b.rev ? ' · 복습 알림' : ''}</div>
      ${fin ? '' : bookForecastHtml(d, b)}
      ${(() => { const T = tocOf(b), u = fin ? null : bkNextUnit(b); return T && u && T[u - 1] ? `<div class="bk-sub">다음: <b>${esc(T[u - 1][0])}</b> ${esc(T[u - 1][1])}</div>` : ''; })()}
      ${fin ? '' : bookLateHtml(d, b)}
      ${tt ? (() => { const v = xGet('yp-test-done', {})[`${b.id}|${end}`]; return `<div class="bk-test"><span>📝 오늘 테스트: <b>${bkRange(b, tt.a, tt.b)}</b> <small>${tt.why}</small></span>${v ? `<b class="bk-ok">✓${v > 1 ? ` ${v}%` : ''}</b>` : `<button class="btn" data-bscore>결과 넣기</button>`}</div>${!v && scoreAsk === 't:' + b.id ? scoreAskHtml({ key: 't:' + b.id }) : ''}`; })() : ''}
      ${testStatsHtml(b)}
      ${bookTocHtml(b)}
      ${done ? `<div class="bk-sub">끝낸 회독: ${done}</div>` : ''}
      ${bookEdit === b.id ? `<div class="goalform" style="margin:8px 0 0"><label>목차 <select data-be="toc"><option value="">없음</option>${Object.entries(BOOK_TOC).filter(([, v]) => v.items).map(([k, v]) => `<option value="${k}" ${b.toc === k ? 'selected' : ''}>${esc(v.name)}</option>`).join('')}</select></label><label>회독 <select data-be="round">${rOpts(r)}</select> 전체 <input type="number" data-be="total" min="1" value="${b.total}"> 한 것 <input type="number" data-be="done" min="0" value="${b.done}"></label>
        <label>마감일 <input type="date" data-be="due" value="${b.due || defDue}" style="width:150px"></label><button class="btn primary" data-bsave>저장</button></div>` : ''}
      <div class="bk-btns">${fin ? `<button class="btn" data-bround>${r + 1}회독 시작</button>` : `<button class="btn" data-bn="1">+1</button>${P.per && P.per - P.todayN > 1 ? `<button class="btn" data-bn="${P.per - P.todayN}">+${P.per - P.todayN} (오늘 남은 분량)</button>` : ''}
        ${P.todayN ? '<button class="btn" data-bundo>되돌리기</button>' : ''}`}${tocOf(b) ? `<button class="btn" data-btoc>${bookToc === b.id ? '목차 닫기' : '📑 목차 체크'}</button>` : ''}<button class="btn" data-bedit>${bookEdit === b.id ? '닫기' : '수정'}</button><button class="btn" data-bdel>삭제</button></div>
    </div>`;
  }).join('') : '<div class="empty">교재를 넣으면 마감일까지 하루 분량을 계산해 할 일 제안에 넣어 줘요.</div>') +
    `<div class="goalform bk-form" id="bookForm" ${bookFormOpen ? '' : 'hidden'}>
      <label>목록에서 고르기 <select id="bkPreset" style="max-width:190px"><option value="">직접 입력</option>${Object.entries(BOOK_TOC).map(([k, v]) => `<option value="${k}">${esc(v.name)}</option>`).join('')}</select></label>
      <div class="bk-note" id="bkNote" hidden></div>
      <label>교재 이름 <input type="text" id="bkName" placeholder="예: MVP VOCA" style="width:150px;text-align:left"></label>
      <label>과목 <select id="bkSub">${subs.map(s => `<option>${esc(s)}</option>`).join('')}</select>
        단위 <select id="bkUnit">${Object.keys(UNITS).map(u => `<option>${u}</option>`).join('')}</select></label>
      <label>전체 <input type="number" id="bkTotal" min="1" inputmode="numeric" value="30"> 이미 한 것 <input type="number" id="bkDone" min="0" inputmode="numeric" value="0"></label>
      <label>지금 <select id="bkRound">${rOpts(1)}</select> 째</label>
      <label>마감일 <input type="date" id="bkDue" value="${defDue}" style="width:150px"></label>
      <label><input type="checkbox" id="bkRev" checked style="width:auto"> 한 만큼 1·3·7일 뒤 복습 알림</label>
      <button class="btn primary" id="bkSave">저장</button>
    </div>
    <div style="display:flex;justify-content:flex-end;margin-top:8px"><button class="btn" id="bkAdd">${bookFormOpen ? '닫기' : '＋ 교재 추가'}</button></div>`;
  $('bkAdd').onclick = () => { bookFormOpen = !bookFormOpen; renderBooks(d); };
  const sub = $('bkSub'); if (sub) sub.onchange = () => { $('bkRev').checked = sub.value === '단어'; $('bkUnit').value = sub.value === '단어' ? 'Day' : sub.value === '수학' ? '문제' : '강'; };
  if (sub && subs.includes('단어')) { sub.value = '단어'; $('bkUnit').value = 'Day'; }
  const pre = $('bkPreset'); if (pre) pre.onchange = () => {
    const P = BOOK_TOC[pre.value]; $('bkNote').hidden = !P; if (!P) return;
    if (![...sub.options].some(o => o.value === P.sub)) sub.insertAdjacentHTML('beforeend', `<option>${esc(P.sub)}</option>`);
    $('bkName').value = P.name; sub.value = P.sub; $('bkUnit').value = P.unit; $('bkRev').checked = P.sub === '단어';
    $('bkTotal').value = P.items ? P.items.length : ''; $('bkNote').textContent = `${P.by} · ${P.note}`;
    if (!P.items) $('bkTotal').focus();
  };
  $('bkSave').onclick = () => {
    const name = $('bkName').value.trim(), total = Math.max(1, +$('bkTotal').value || 0), done = Math.min(total, Math.max(0, +$('bkDone').value || 0));
    if (!name) { $('bkName').focus(); return; }
    if (!$('bkTotal').value) { $('bkTotal').focus(); return; }
    const B2 = books(); B2.push({ id: xUid(), name: name.slice(0, 30), sub: $('bkSub').value, unit: $('bkUnit').value, total, done, due: $('bkDue').value || defDue, rev: $('bkRev').checked, round: +$('bkRound').value || 1, rounds: [], start: end, log: [], plan: { from: end, done, due: $('bkDue').value || defDue }, toc: ($('bkPreset') && BOOK_TOC[$('bkPreset').value] && BOOK_TOC[$('bkPreset').value].items) ? $('bkPreset').value : undefined });
    saveBooks(B2); bookFormOpen = false; if (data) render(data);
  };
  box.querySelectorAll('[data-bscore]').forEach(btn => btn.onclick = () => { const id = btn.closest('.book').dataset.id; scoreAsk = scoreAsk === 't:' + id ? null : 't:' + id; renderBooks(d); });
  if (box.querySelector('.score-ask')) bindScoreAsk(box, d, todayItems(d));
  drawTestCharts(box);
  box.querySelectorAll('.book').forEach(el => {
    const id = el.dataset.id, upd = fn => { const B2 = books(), b = B2.find(x => x.id === id); if (b) { fn(b); saveBooks(B2); } if (data) render(data); };
    el.querySelectorAll('[data-bn]').forEach(btn => btn.onclick = () => { bookAdd(id, +btn.dataset.bn, end); if (data) render(data); });
    const u = el.querySelector('[data-bundo]'); if (u) u.onclick = () => { bookUndo(id, end); if (data) render(data); };
    const rd = el.querySelector('[data-bround]'); if (rd) rd.onclick = () => upd(b => bkStartRound(b, end));
    el.querySelector('[data-bedit]').onclick = () => { bookEdit = bookEdit === id ? null : id; renderBooks(d); };
    const sv = el.querySelector('[data-bsave]'); if (sv) sv.onclick = () => { const v = k => el.querySelector(`[data-be="${k}"]`).value; bookEdit = null; upd(b => {
      const nd = Math.max(0, +v('done') || 0), nt = Math.max(1, +v('total') || b.total);
      if (nd !== b.done || nt !== b.total) { delete b.marks; b.total = nt; b.done = Math.min(nt, nd); }
      b.round = +v('round') || 1; b.due = v('due') || b.due; b.toc = v('toc') || undefined; bkReplan(b, end); }); };
    const tc = el.querySelector('[data-btoc]'); if (tc) tc.onclick = () => { bookToc = bookToc === id ? null : id; renderBooks(d); };
    const bk = B.find(x => x.id === id); if (bk) { bindBookToc(el, bk, end); bindBookLate(el, d, bk); }
    el.querySelector('[data-bdel]').onclick = e => armDelete(e.target, () => { saveBooks(books().filter(x => x.id !== id)); if (data) render(data); });
  });
  const act = B.filter(b => b.done < b.total), today = act.map(b => [b, bookPace(d, b)]).filter(([, P]) => P.per && P.todayN < P.per);
  setTLDR('bookBody', act.length ? (today.length ? `오늘 진도가 남은 교재 ${today.length}권이에요.` : '오늘 진도를 다 했어요 ✓') : '');
}

// ---- 10) 간격 복습: 공부한 범위를 1·3·7일 뒤에 다시
const REV_STEPS = [1, 3, 7];
function learnedItems(d) {
  const L = xGet('yp-learn', []).slice(), seen = new Set(L.map(x => x.label + x.date));
  ((d.todos && d.todos.items) || []).filter(isDoneTodo).forEach(x => {
    const m = String(x.title || '').match(/day\s*(\d+)(?:\s*[~\-–]\s*(?:day\s*)?(\d+))?/i); if (!m) return;
    const a = +m[1], b = m[2] ? +m[2] : a, date = String(x.date || '').slice(0, 10);
    if (!date || b < a || b - a > 30) return;
    const label = `${x.subject ? x.subject + ' ' : ''}Day ${a === b ? a : a + '~' + b}`;
    if (seen.has(label + date)) return; seen.add(label + date);
    L.push({ id: `t:${date}:${x.subject || ''}:${a}-${b}`, label, sub: x.subject || '단어', date });
  });
  return L;
}
function reviewsDue(d, day, withDone) {
  const done = xGet('yp-rev-done', {}), end = d.period.end, out = [];
  const gap = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86400e3);
  learnedItems(d).forEach(L => {
    const steps = REV_STEPS.map((k, si) => ({ k, step: si + 1, due: addDays(L.date, k), key: `${L.id}|${k}` }));
    const item = (s, isDone) => ({ key: steps.filter(x => x.k <= s.k).map(x => x.key).join(','), label: L.label, sub: L.sub, step: s.step, due: s.due, late: Math.max(0, gap(s.due, day)), done: isDone });
    if (day !== end) { const s = steps.find(x => x.due === day && !done[x.key]); if (s) out.push(item(s, false)); return; }
    // 오늘: 밀린 단계가 여러 개면 가장 최근 단계 하나만 (3일 넘게 밀린 건 다음 단계 때 다시 나옴)
    const dt = steps.filter(x => done[x.key] === end).pop();
    if (withDone && dt) { out.push(item(dt, true)); return; }
    const s = steps.filter(x => x.due <= end && !done[x.key]).pop();
    if (s && s.due >= addDays(end, -3)) out.push(item(s, false));
  });
  return out.sort((a, b) => a.done - b.done || a.due.localeCompare(b.due));
}
function renderReviews(d) {
  const box = $('revBody'); if (!box) return;
  const end = d.period.end, R = reviewsDue(d, end, true), left = R.filter(r => !r.done).length;
  const nxt = [1, 2].map(i => [i, reviewsDue(d, addDays(end, i)).length]);
  box.innerHTML = (R.length ? R.map(r => `<label class="rev${r.done ? ' done' : ''}"><input type="checkbox" data-rk="${esc(r.key)}" ${r.done ? 'checked' : ''}>
      <span><i class="dot" style="background:${subjectColor(r.sub)}"></i> ${esc(r.label)}</span><span class="why rep">${r.step}번째 복습${r.late ? ` · ${r.late}일 밀림` : ''}</span></label>`).join('')
    : '<div class="empty">오늘 복습할 것이 없어요.</div>') +
    `<div class="gb-text" style="margin-top:8px"><span>${nxt.map(([i, n]) => `${['', '내일', '모레'][i]} ${n}개`).join(' · ')}</span></div>
    <p class="insight" style="color:var(--mute)">교재 진도표에서 ＋를 누르거나, 열품타 할 일에 'Day 12~13'처럼 적고 완료하면 1일·3일·7일 뒤에 여기 떠요.</p>`;
  box.querySelectorAll('[data-rk]').forEach(c => c.onchange = () => {
    const D = xGet('yp-rev-done', {}); c.dataset.rk.split(',').forEach(k => { if (c.checked) D[k] = D[k] || end; else if (D[k] === end) delete D[k]; });
    const lim = addDays(end, -40); Object.keys(D).forEach(k => { if (D[k] < lim) delete D[k]; });
    xSet('yp-rev-done', D); renderReviews(d);
  });
  setTLDR('revBody', R.length ? (left ? `오늘 복습 ${left}개 남았어요.` : '오늘 복습을 다 했어요 ✓') : '');
}
// 할 일 제안에 진도표·복습 넣기 (buildSuggestions 에서 부름)
function extraSuggest(d, days, push) {
  books().forEach(b => {
    if (b.done >= b.total) return;
    const P = bookPace(d, b); if (!P.per) return;
    let cur = b.done;
    days.forEach((day, di) => {
      if (isRest(day) || cur >= b.total) return;
      const n = di === 0 ? Math.max(0, P.per - P.todayN) : P.per; if (!n) return;
      const from = cur + 1, to = Math.min(b.total, cur + n); cur = to;
      push(day, `${b.name} ${bkSpan(b, from, to)}`, b.sub, '진도표', 'next', 3);
      if (di > 0) { const t = bookTest(b, cur, day, P.per); if (t) push(day, `${b.name} ${bkRange(b, t.a, t.b)} 테스트`, b.sub, '단어 테스트', 'rep', 2); }
    });
  });
  days.forEach(day => reviewsDue(d, day).forEach(r => push(day, `${r.label} 복습 (${r.step}번째)`, r.sub, '복습 1·3·7', 'rep', 2)));
}

// ---- 6) 그룹 라이벌: 바로 위 사람과 오늘·이번 주 비교
let rivalList = null, rivalNow = null;
const rivalLine = () => rivalNow ? `⚔️ ${esc(rivalNow.name)}${rivalNow.gap > 0 ? `까지 <b>${hm(rivalNow.gap)}</b>` : `보다 <b>${hm(-rivalNow.gap)}</b> 앞서요`}` : '';
function renderRival(list, d) {
  const box = $('rivalBody'); if (!box) return;
  if (list) rivalList = list; else list = rivalList;
  const groups = (list || []).filter(x => x && (x.members || []).some(m => m.is_me));
  if (!groups.length) { box.innerHTML = '<div class="empty">그룹 기록이 있어야 라이벌을 정할 수 있어요.</div>'; setTLDR('rivalBody', ''); return; }
  const end = d.period.end, ws = d.week.start, mine = d.week.total, seen = new Set(), others = [];
  // 여러 그룹에 같은 사람이 있으면 한 번만
  groups.forEach(g => g.members.filter(m => !m.is_me).forEach(m => { if (seen.has(m.name)) return; seen.add(m.name);
    others.push(Object.assign({}, m, { tot: m.total_study_minutes || 0, gname: g.group_name || '', gend: String(g.end_date || end).slice(0, 10) })); }));
  others.sort((a, b) => b.tot - a.tot);
  if (!others.length) { box.innerHTML = '<div class="empty">그룹에 다른 사람이 없어요.</div>'; return; }
  const auto = others.filter(m => m.tot > mine).sort((a, b) => a.tot - b.tot)[0] || others[0];
  const R = others.find(m => m.name === SET.rival) || auto;
  // 그룹 기록에 없는 날 = 공부 안 한 날 (그룹 기록이 아직 안 올라온 날은 모름)
  const dayMin = day => { const x = (R.daily || []).find(y => String(y.date).slice(0, 10) === day); return x ? x.study_minutes || 0 : day <= R.gend ? 0 : null; };
  const days = [...Array(WD.indexOf(wdOf(end)) + 1)].map((_, i) => addDays(ws, i));
  let win = 0, lose = 0;
  const marks = days.map(x => {
    const a = actOf(d, x), b = dayMin(x);
    if (b == null) return `<span class="rv-day"><b>${wdOf(x)}</b>–</span>`;
    const r = a > b ? (win++, 'win') : a < b ? (lose++, 'lose') : 'tie';
    return `<span class="rv-day ${r}" title="${xMd(x)} 나 ${hm(a)} · 라이벌 ${hm(b)}"><b>${wdOf(x)}</b>${r === 'win' ? '승' : r === 'lose' ? '패' : '무'}</span>`;
  }).join('');
  const rt = dayMin(end), top = Math.max(mine, R.tot, 1);
  const bar = (who, v, cls) => `<div class="rv-bar"><span>${who}</span><div class="gb-track"><i class="${cls}" style="width:${Math.max(2, v / top * 100)}%"></i></div><b>${hm(v)}</b></div>`;
  const leftDays = 7 - days.length + 1, gap = R.tot - mine;
  const msg = gap <= 0 ? `이번 주 <b>${hm(-gap)}</b> 앞서 있어요. 이대로 지켜요!` : `이번 주 <b>${hm(gap)}</b> 뒤에 있어요. 남은 ${leftDays}일 동안 하루 ${hm(Math.ceil(gap / leftDays / 10) * 10)}만 더 하면 따라잡아요.`;
  box.innerHTML = `<div class="rv-head2"><span>🆚 <b>${esc(R.name)}</b>${R === auto && !SET.rival ? ' <small>(자동: 바로 위)</small>' : ''}</span>
      <select id="rivalSel" aria-label="라이벌 바꾸기"><option value="">자동 (바로 위 사람)</option>${groups.map(g => `<optgroup label="${esc(g.group_name || '그룹')}">${others.filter(m => m.gname === (g.group_name || '')).map(m => `<option value="${esc(m.name)}" ${SET.rival === m.name ? 'selected' : ''}>${esc(m.name)} · ${hm(m.tot)}</option>`).join('')}</optgroup>`).join('')}</select></div>
    ${groups.length > 1 ? `<div class="gb-text" style="margin-top:2px"><span>${esc(R.gname)}</span></div>` : ''}
    <div class="subhead">이번 주</div>${bar('나', mine, '')}${bar('라이벌', R.tot, 'rival')}
    <div class="subhead">오늘</div>${rt == null ? '<div class="gb-text"><span>라이벌의 오늘 기록은 아직 그룹에 안 올라왔어요.</span></div>' : bar('나', actOf(d, end), '') + bar('라이벌', rt, 'rival')}
    <div class="subhead">요일별 승부 · ${win}승 ${lose}패</div><div class="rv-days">${marks}</div>
    <p class="insight">${msg}</p>`;
  $('rivalSel').onchange = e => { saveSet({ rival: e.target.value }); renderRival(null, d); };
  rivalNow = { name: R.name, gap };
  const hr = $('hcRival'); if (hr) hr.innerHTML = rivalLine();
  if (typeof renderGroupHist === 'function') renderGroupHist(groups, R, d);
  setTLDR('rivalBody', gap <= 0 ? `${esc(R.name)}보다 ${hm(-gap)} 앞서요.` : `${esc(R.name)}까지 ${hm(gap)} 남았어요.`);
}

// ---- 7) 모의고사 점수 기록
const scores = () => xGet('yp-scores', []).slice().sort((a, b) => a.date.localeCompare(b.date));
let scoreFormOpen = false;
function studiedBetween(d, a, b) {   // a 다음 날 ~ b 날까지 공부시간 (기록이 없는 구간이면 null)
  const w = d.wide || {}, first = Object.keys(w).sort()[0];
  if (!first || addDays(a, 1) < first) return null;
  let s = 0; for (let x = addDays(a, 1); x <= b; x = addDays(x, 1)) s += x === d.period.end ? actOf(d, x) : (w[x] || 0);
  return s;
}
function renderScores(d) {
  const box = $('scoreBody'); if (!box) return;
  const S = scores(), end = d.period.end, pc = s => Math.round(s.score / s.max * 1000) / 10;
  let html = '';
  if (S.length >= 2) html += `<div class="chartwrap" id="scoreWrap"><div class="tip" id="scoreTip"></div></div>`;
  if (S.length) {
    const last = S[S.length - 1], prev = S[S.length - 2];
    if (prev) { const df = Math.round((pc(last) - pc(prev)) * 10) / 10, st = studiedBetween(d, prev.date, last.date);
      html += `<p class="insight">지난 시험보다 <b class="${df >= 0 ? 'up' : 'down'}">${df >= 0 ? '▲' : '▼'} ${Math.abs(df)}%p</b>${st != null ? ` · 그 사이 ${hm(st)} 공부했어요` : ''}.</p>`; }
    html += S.slice().reverse().map((s, i, arr) => {
      const p = arr[i + 1], df = p ? Math.round((pc(s) - pc(p)) * 10) / 10 : null, st = p ? studiedBetween(d, p.date, s.date) : null;
      return `<div class="sc-row"><div><div>${esc(s.name)}</div><div class="d">${xMd(s.date)}${st != null ? ` · 지난 시험 뒤 ${hm(st)} 공부` : ''}</div></div>
        <span class="sc-v"><b>${s.score}</b>/${s.max} · ${pc(s)}%${df != null ? ` <b class="${df >= 0 ? 'up' : 'down'}">${df >= 0 ? '▲' : '▼'}${Math.abs(df)}</b>` : ''}<button class="q" data-sdel="${s.id}" aria-label="삭제">✕</button></span></div>`;
    }).join('');
  } else html += '<div class="empty">모의고사를 볼 때마다 점수를 넣으면 변화와 그 사이 공부시간을 보여 줘요.</div>';
  html += `<div class="goalform" id="scoreForm" ${scoreFormOpen ? '' : 'hidden'}>
      <label>시험 이름 <input type="text" id="scName" placeholder="예: 3월 모의고사" style="width:150px;text-align:left"></label>
      <label>본 날 <input type="date" id="scDate" value="${end}" style="width:150px"></label>
      <label>점수 <input type="number" id="scScore" min="0" inputmode="decimal"> / 만점 <input type="number" id="scMax" min="1" inputmode="numeric" value="${S.length ? S[S.length - 1].max : 100}"></label>
      <button class="btn primary" id="scSave">저장</button></div>
    <div style="display:flex;justify-content:flex-end;margin-top:8px"><button class="btn" id="scAdd">${scoreFormOpen ? '닫기' : '＋ 점수 추가'}</button></div>`;
  box.innerHTML = html;
  if (S.length >= 2) scoreChart($('scoreWrap'), $('scoreTip'), S.map(s => ({ date: s.date, name: s.name, v: pc(s), txt: `${s.score}/${s.max}` })));
  $('scAdd').onclick = () => { scoreFormOpen = !scoreFormOpen; renderScores(d); };
  $('scSave').onclick = () => {
    const score = +$('scScore').value, max = +$('scMax').value || 100;
    if (!$('scScore').value || score < 0 || score > max) { $('scScore').focus(); return; }
    const L = xGet('yp-scores', []); L.push({ id: xUid(), date: $('scDate').value || end, name: ($('scName').value.trim() || '모의고사').slice(0, 30), score, max });
    xSet('yp-scores', L); scoreFormOpen = false; renderScores(d);
  };
  box.querySelectorAll('[data-sdel]').forEach(b => b.onclick = () => armDelete(b, () => { xSet('yp-scores', xGet('yp-scores', []).filter(x => x.id !== b.dataset.sdel)); renderScores(d); }));
  setTLDR('scoreBody', S.length ? `최근 ${esc(S[S.length - 1].name)} ${pc(S[S.length - 1])}%예요.` : '');
}
// 점수 선 그래프: 한 줄이라 범례 없이, 마지막 점만 숫자
function scoreChart(wrap, tip, pts) {
  wrap.querySelectorAll('svg').forEach(s => s.remove());
  const W = 600, H = cz(220), padL = 44, padR = 40, padT = 26, padB = 34;
  const lo = Math.max(0, Math.floor((Math.min(...pts.map(p => p.v)) - 10) / 10) * 10), hi = 100;
  const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': '모의고사 점수 변화 선 그래프' });
  const y = v => padT + (H - padT - padB) * (1 - (v - lo) / (hi - lo));
  const x = i => pts.length === 1 ? (padL + W - padR) / 2 : padL + 12 + (W - padL - padR - 24) * i / (pts.length - 1);
  const step = hi - lo > 50 ? 20 : 10;
  for (let g = lo; g <= hi; g += step) { el('line', { x1: padL, x2: W - padR, y1: y(g), y2: y(g), class: 'gridline' }, svg); el('text', { x: padL - 8, y: y(g) + 6, 'text-anchor': 'end' }, svg).textContent = g + '%'; }
  el('path', { d: pts.map((p, i) => `${i ? 'L' : 'M'}${x(i)},${y(p.v)}`).join(' '), class: 'sc-line' }, svg);
  const every = Math.ceil(pts.length / 6);
  pts.forEach((p, i) => {
    el('circle', { cx: x(i), cy: y(p.v), r: 7, class: 'sc-dot' }, svg);
    if (i % every === 0 || i === pts.length - 1) el('text', { x: x(i), y: H - 8, 'text-anchor': 'middle' }, svg).textContent = `${+p.date.slice(5, 7)}/${+p.date.slice(8)}`;
    if (i === pts.length - 1) el('text', { x: x(i), y: y(p.v) - 12, 'text-anchor': 'middle', class: 'sc-lbl' }, svg).textContent = p.v + '%';
    const slot = (W - padL - padR) / pts.length;
    const hit = el('rect', { x: x(i) - slot / 2, y: 0, width: slot, height: H, class: 'hit' }, svg);
    const show = () => { tip.innerHTML = `${xMd(p.date)} ${esc(p.name)} <b>${p.txt} (${p.v}%)</b>`; tip.style.left = `${x(i) / W * 100}%`; tip.style.top = `${y(p.v) / H * 100}%`; tip.classList.add('show'); fitTip(tip); };
    hit.addEventListener('pointerenter', show); hit.addEventListener('click', show);
    hit.addEventListener('pointerleave', () => tip.classList.remove('show'));
  });
  wrap.appendChild(svg);
  chartTable(wrap, ['날짜', '시험', '점수'], pts.map(p => [xMd(p.date), p.name, `${p.txt} (${p.v}%)`]));
}

// ---- 4) 그래프 아래 '표로 보기'
function chartTable(wrap, head, rows) {
  let det = wrap._tbl;
  if (!det || !det.isConnected) {
    det = document.createElement('details'); det.className = 'tblv';
    det.innerHTML = '<summary>표로 보기</summary><table></table>';
    wrap.after(det); wrap._tbl = det;
  }
  det.querySelector('table').innerHTML = `<tr>${head.map(h => `<th>${esc(h)}</th>`).join('')}</tr>` + rows.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('');
}
const tipCells = tip => {
  const strip = s => String(s || '').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').trim();
  const m = String(tip || '').match(/^([\s\S]*?)<b>([\s\S]*?)<\/b>([\s\S]*)$/);
  return m ? [strip(m[1]), strip(m[2] + m[3])] : [strip(tip), ''];
};

// ---- 3) ⓘ 설명: 카드 제목 옆 ⓘ를 누르면 아래에서 설명이 올라옴
const GLOSS = {
  '이번 주 리포트': '이번 주(월요일부터) 공부시간·목표 달성·과목 비율을 한눈에 정리해요. 아래 탭에서 오늘·이번 주·이번 달 회고를 골라 잘한 점과 부족한 점을 볼 수 있어요.',
  '리포트': '고른 기간의 공부시간·목표 달성·과목 비율을 정리해요. 회고 탭에서 오늘·이번 주·이번 달을 골라 지난 기간과 비교해요.',
  '할 일 제안': '최근 할 일, 과목별 공부 비율, 교재 진도표, 복습 일정으로 날짜별 할 일을 만들어요. 중요도 높음 = 적게 했거나 밀린 과목, 보통 = 이어서 할 것, 낮음 = 여유 있을 때.',
  '목표·도전과제': '하루·주간 목표를 얼마나 채웠는지, 칸마다 정한 도전과제(집중·할 일·시간표·이번 달·순위)를 얼마나 했는지 막대로 보여요.',
  '일별 공부시간': '날마다 과목별로 쌓은 막대가 공부시간이에요. 위쪽 선은 그날 처음 시작한 시각과 마지막으로 끝낸 시각(열품타 기준)이에요. 아래 "과목별"은 기간 동안 과목마다 공부한 시간과 비율이고, 과목을 누르면 그 과목만의 일별 그래프가 열려요.',
  '공부 패턴 진단': '최근 30일 기록으로 공부 시간대, 잘 되는 시간, 집중 길이, 쉬는 시간, 요일 습관을 진단해요. 줄을 누르면 자세한 카드로 가요.',
  '집중과 쉬기': '"집중" 탭은 한 번에 이어서 공부한 시간(집중)이 목표 길이를 넘은 횟수를 세요. 최근 7일 중 4일 이상 하루 목표 횟수를 채우면 다음 레벨(10분 더 길게)로 올리자고 제안해요. 아래 "집중 끊김"은 같은 과목을 5분 이하로 멈췄다 다시 시작한 횟수예요. 가장 많이 끊기는 2시간을 찾아서 그 시간 공부·쉬는 길이를 제안해요. "쉬기" 탭은 공부 기록 사이의 빈 시간이에요. 열품타는 쉬는 시간을 따로 재지 않아서, 빈 시간 = 쉬었거나 다른 일을 한 시간이에요. 쉬는 길이에 따라 그다음 집중이 얼마나 길었는지도 보여요.',
  '언제 잘 되나': '시간대별 탭은 고른 기간 동안 시간대(1시간 단위)마다 공부한 시간을 더한 거예요. 하루는 오전 5시에 시작해요. 요일별 탭은 요일마다 평균 공부시간이에요. 공부 안 한 날도 0분으로 넣어 계산해요.',
  '달력': '날마다 공부한 시간을 색 진하기로 보여 줘요. 진할수록 많이 했고, ✓는 하루 목표 달성, 🌿는 쉬는 날, 📝는 모의고사 본 날, 🎯는 디데이예요. 날짜를 누르면 그날 기록과 컨디션이 보여요.',
  '그룹 순위·라이벌': '맨 위는 그룹마다 이번 주 내 순위와 1위·평균·한 단계 위까지 남은 시간이에요. 그 아래 라이벌은 나보다 바로 위에 있는 사람(또는 직접 고른 사람)과 오늘·이번 주 공부시간, 요일별 승부예요. 맨 아래는 지난 3주와 이번 주의 그룹 순위 흐름이에요. 내 시간은 개인 기록, 다른 사람은 그룹 기록으로 다시 계산하고, 지난 주 기록은 한 번 받으면 폰에 저장해 둬요.',
  '내 시간표': '직접 만드는 하루 시간표예요. 칸을 누르면 바꿀 수 있고, 평일·주말 틀을 저장해 두면 다음 날에 자동으로 넣어요. 오늘은 지난 칸마다 그 시간에 그 과목을 실제로 한 시간과 실행률(%)이 붙고, 아래에서 지난 날 실행률을 볼 수 있어요.',
  '추천 시간표': '최근 30일 습관(잘 되는 시간, 집중 길이, 식사 시간)과 과목 배분으로 만든 시간표예요. "내 시간표에 넣기"로 옮겨서 고칠 수 있어요.',
  '이번 주 계획': '이번 주 목표에서 이미 한 시간을 빼고, 남은 날(쉬는 날 제외)에 똑같이 나눠요. 켜 두면 하루 목표가 매일 자동으로 바뀌어요. 아래 "과목별 목표"에서 과목마다 이번 주 목표를 정하면, 지금까지 한 시간과 남은 날 하루 몇 분씩 해야 하는지 보여 줘요. 할 일 제안의 과목 나누기에도 쓰여요.',
  '교재 진도표': '교재의 전체 분량과 마감일을 넣으면 하루 분량을 계산해요. 오늘 한 만큼 ＋를 누르면 진도가 오르고, 할 일 제안에도 다음 범위가 들어가요. 단어책은 회독 수에 따라 테스트 범위를 제안해요: 1회독은 어제·오늘 범위, 2회독은 최근 5일치, 3회독부터는 책 전체를 돌아가며, 일요일엔 누적 테스트. 테스트를 체크할 때 맞힌 비율을 고르면, 80%가 안 된 범위는 다음 날 다시 테스트에 나와요. "목록에서 고르기"로 넣은 교재는 진도 제안에 목차 제목이 같이 나와요. "📑 목차 체크"를 누르면 단원 목록이 펼쳐져서, 순서대로 안 푸는 책도 한 단원씩 체크할 수 있어요. 처음 계획보다 2일치 넘게 밀리면 "마감일 미루기"와 "하루 분량 늘리기" 중에서 고를 수 있어요.',
  '오늘 복습': '한 번 공부한 범위를 1일·3일·7일 뒤에 다시 보면 오래 기억해요. 교재 진도표나 열품타 할 일(Day 12~13처럼 적은 것)에서 자동으로 만들어요.',
  '모의고사 점수': '시험을 볼 때마다 점수를 넣으면 점수 변화와 그 사이 공부한 시간을 보여 줘요. 이 폰에만 저장돼요.',
  '내 성장 기록': '지금까지 쌓은 시간, 공부한 날, 최고 기록과 과목별 연속 공부일이에요. 쉬는 날로 정한 요일은 연속일이 끊기지 않아요.',
  '오늘 한눈에': '다음 교시, 오늘 할 일, 아직 못 채운 도전과제, 라이벌, 컨디션을 한 장에 모았어요. 줄을 누르면 그 페이지로 가요.',
  '할 일': '"오늘" 탭은 내 계획, 반복 할 일, 오늘 복습, 교재 진도·테스트, 열품타 할 일을 한 목록에 모았어요. "반복 할 일"에 한 번 만들어 두면 고른 요일마다 알아서 들어가요. 체크하면 진도·복습 기록도 같이 바뀌어요. 줄을 길게 누르고 끌면 순서를 바꿀 수 있고, 바꾼 순서대로 시간표 칸에 할 일이 붙어요. "복사"를 누르면 남은 할 일을 열품타에 붙여 넣기 좋게 한 번에 복사해요. 열품타 할 일은 열품타 앱에서만 체크할 수 있고, 맨 아래 "지난 7일 열품타 할 일"을 펼치면 과목별 완료와 실제 공부시간을 볼 수 있어요. 할 일마다 내 기록으로 계산한 걸릴 시간이 붙고, 남은 목표 시간과 비교해 줘요. 맨 위 입력칸에 "문법 Unit 3"처럼 쓰면 과목을 알아서 골라 담아요. 못 한 계획·반복 할 일은 "내일로"를 누르면 내일 계획으로 넘어가고, 저녁 6시부터는 남은 것을 한 번에 넘기는 버튼이 생겨요. 3번 넘게 미룬 계획은 반씩 나누거나 지우자고 물어봐요. 반복 할 일은 빠지지 않고 한 날을 세서 🔥 연속 기록을 붙여요(7·14·30일엔 축하). 맨 아래 "예상과 실제"는 체크한 할 일의 예상 시간과 그날 그 과목 실제 공부 시간을 비교하고, 3일 넘게 쌓이면 과목마다 예상 시간을 실제에 맞게 고쳐 잡아요. "내일·모레·일주일" 탭은 앞으로 할 일 제안이에요. ＋로 담으면 그날 "오늘" 탭에 나와요. 중요도 높음 = 적게 했거나 밀린 과목, 보통 = 이어서 할 것, 낮음 = 여유 있을 때.',
  '시험 시간 적응': '편입 시험이 열리는 시간에 공부하는 습관이 있는지 봐요. 켜 두면 추천 시간표의 시작 시각을 매주 30분씩 당겨서 시험 시간에 맞춰요.',
  '컨디션과 공부': '하루 마무리나 홈에서 고른 컨디션과 그날 공부시간을 비교해요. 3일 이상 기록하면 보여요.',
  '디데이 플래너': '디데이까지 남은 날과 더 채울 공부시간으로 하루에 얼마나 해야 하는지 계산해요.',
};
function setupGlossary() {
  document.querySelectorAll('section.card > h2').forEach(h2 => {
    if (h2.querySelector('.info')) return;
    const first = h2.firstChild; if (!first) return;
    const title = (first.textContent || '').trim();
    const key = Object.keys(GLOSS).find(k => title.startsWith(k)) || (h2.querySelector('#reportTitle') ? '리포트' : null);
    if (!key) return;
    const wrap = document.createElement('span'); wrap.className = 'h2t';
    h2.insertBefore(wrap, first); wrap.appendChild(first);
    const b = document.createElement('button'); b.className = 'info'; b.type = 'button'; b.textContent = 'ⓘ'; b.setAttribute('aria-label', '설명 보기');
    b.onclick = e => { e.preventDefault(); e.stopPropagation(); const t = (wrap.firstChild.textContent || key).trim(); openSheet(t, `<p>${GLOSS[key]}</p>`); if (typeof sheetHide === 'function') sheetHide(h2.closest('section')); };
    wrap.appendChild(b);
  });
}

// ---- 아래에서 올라오는 판 (설명·더보기 함께 씀)
function openSheet(title, html) {
  let s = $('sheet');
  if (!s) {
    s = document.createElement('div'); s.id = 'sheet'; s.className = 'sheet';
    s.innerHTML = '<div class="sheet-card" role="dialog" aria-modal="true"><div class="sheet-grip"></div><h3 id="sheetTitle"></h3><div id="sheetBody"></div><button class="btn primary" id="sheetClose">닫기</button></div>';
    document.body.appendChild(s);
    s.onclick = e => { if (e.target === s) closeSheet(); };
    $('sheetClose').onclick = closeSheet;
  }
  $('sheetTitle').textContent = title; $('sheetBody').innerHTML = html;
  s.hidden = false; requestAnimationFrame(() => s.classList.add('open'));
}
function closeSheet() { const s = $('sheet'); if (!s) return; s.classList.remove('open'); setTimeout(() => { s.hidden = true; }, 220); }

// ---- 1) 아래 탭 바: 홈 · 할 일 · 학습 · 기록 · 편입 (더보기 없음 — 나머지는 페이지 위 토글, feat-tabs5.js)
const TABS = [['', '🏠', '홈'], ['todo', '📝', '할 일'], ['study', '✏️', '학습'], ['stats', '📊', '기록'], ['goals', '🎓', '편입']];
const MORE = [];   // 예전 더보기 목록 (비어 있으면 더보기 버튼 안 만듦)
function goTab(id) {
  closeSheet();
  const cur = location.hash.slice(1);
  if (id === cur) { window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
  if (!cur) location.hash = id;                 // 홈에서 → 새 페이지 (뒤로 가면 홈)
  else location.replace('#' + id);              // 페이지끼리 → 바꿔치기 (뒤로 가기가 쌓이지 않음)
}
function setupTabbar() {
  const bar = document.createElement('nav'); bar.className = 'tabbar'; bar.id = 'tabbar'; bar.setAttribute('aria-label', '아래 메뉴');
  bar.innerHTML = TABS.map(([id, ic, nm]) => `<button data-tab="${id}"><span class="ti">${ic}</span><span>${nm}</span></button>`).join('') + (MORE.length ? '<button data-tab="more"><span class="ti">☰</span><span>더보기</span></button>' : '');
  document.body.appendChild(bar);
  bar.querySelectorAll('button').forEach(b => b.onclick = () => {
    if (b.dataset.tab !== 'more') return goTab(b.dataset.tab);
    openSheet('더보기', `<div class="more-grid">${MORE.map(id => PAGES.find(p => p.id === id)).map(p => `<button class="gtile" data-more="${p.id}"><span class="gi">${p.icon}</span><span class="gn">${p.name}</span></button>`).join('')}</div>`);
    $('sheetBody').querySelectorAll('[data-more]').forEach(x => x.onclick = () => goTab(x.dataset.more));
  });
  const mark = () => { const id = location.hash.slice(1), t = MORE.includes(id) ? 'more' : (typeof T5_ALIAS !== 'undefined' && T5_ALIAS[id] ? T5_ALIAS[id][0] : id); bar.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.tab === t)); };
  window.addEventListener('hashchange', mark); mark();
  document.body.classList.add('has-tabbar');
}

// ---- 2) 손가락 동작: 왼쪽 끝에서 밀면 뒤로 · 맨 위에서 당기면 새로고침
function setupGestures() {
  let sx = 0, sy = 0, mode = null, dx = 0, dy = 0;
  const ptr = document.createElement('div'); ptr.className = 'ptr'; ptr.innerHTML = '<span>⟳</span>'; document.body.appendChild(ptr);
  const edge = document.createElement('div'); edge.className = 'edge-back'; edge.textContent = '‹'; document.body.appendChild(edge);
  const blocked = () => !$('keyBox').hidden || ($('sheet') && !$('sheet').hidden);
  document.addEventListener('touchstart', e => {
    if (e.touches.length !== 1 || blocked()) { mode = null; return; }
    const t = e.touches[0]; sx = t.clientX; sy = t.clientY; dx = dy = 0;
    if (sx < 24 && location.hash.length > 1) mode = 'back';
    else if (window.scrollY <= 0 && !e.target.closest('input,select,textarea,.handle,svg,.chartwrap')) mode = 'pull';
    else mode = null;
  }, { passive: true });
  document.addEventListener('touchmove', e => {
    if (!mode) return;
    const t = e.touches[0]; dx = t.clientX - sx; dy = t.clientY - sy;
    if (mode === 'back') { const p = Math.max(0, Math.min(1, dx / 100)); edge.style.opacity = p; edge.style.transform = `translate(${p * 24}px,-50%)`; edge.classList.toggle('go', dx > 80 && Math.abs(dy) < dx); }
    if (mode === 'pull') {
      if (window.scrollY > 0 || Math.abs(dx) > Math.abs(dy)) { ptr.style.cssText = ''; ptr.classList.remove('go'); mode = null; return; }
      const h = Math.max(0, Math.min(80, dy / 2)); ptr.style.transform = `translate(-50%, ${h - 40}px)`; ptr.style.opacity = Math.min(1, h / 40);
      ptr.firstChild.style.transform = `rotate(${dy * 2}deg)`; ptr.classList.toggle('go', dy > 110);
    }
  }, { passive: true });
  document.addEventListener('touchend', () => {
    if (mode === 'back') {
      edge.style.opacity = 0; edge.style.transform = ''; edge.classList.remove('go');
      if (dx > 80 && Math.abs(dy) < dx) { if (history.length > 1) history.back(); else location.hash = ''; }
    }
    if (mode === 'pull') {
      if (dy > 110 && !loading) { ptr.classList.add('busy'); load(true).finally(() => { ptr.classList.remove('busy', 'go'); ptr.style.cssText = ''; }); }
      else { ptr.classList.remove('go'); ptr.style.cssText = ''; }
    }
    mode = null;
  }, { passive: true });
}

setupGlossary();
setupTabbar();
setupGestures();
