// 기능: 홈 맨 위 '지금' 카드
//  - 열품타로 공부 중이면 그 과목 오늘 할 일 (바로 체크·빨리 넣기)
//  - 그 과목 할 일이 없으면 교재 다음 분량·할 일 제안 바로 담기
//  - 그 과목 할 일을 다 끝내면 다음에 할 과목 안내
//  - 할 일 하나를 '📌 지금 할 것'으로 고정 (yp-now-pin {date, key, title})
Object.assign(BK_NAMES, { 'yp-now-pin': '지금 할 것' });
const nowNorm = s => String(s || '').replace(/\s+/g, '').toLowerCase();
function nowSubMatch(a, b) { a = nowNorm(a); b = nowNorm(b); return !!a && !!b && (a === b || a.includes(b) || b.includes(a)); }
function nowElapsed(t) {   // 지금 이어지는 공부가 몇 분째인지 (기록에 아직 안 들어간 시간)
  const rec = (t.blocks || []).reduce((x, b) => x + b.minutes, 0);
  return Math.max(0, t.minutes - rec);
}
function nowTodoCard() {
  let box = $('nowTodo');
  if (!box) {
    const hero = document.querySelector('section.hero'); if (!hero) return null;
    hero.insertAdjacentHTML('beforebegin', '<section class="card now-todo" id="nowTodo" data-hk="지금 카드" hidden></section>');
    box = $('nowTodo');
  }
  return box;
}

// ---- 📌 지금 할 것
function nowPinGet(d, items) {
  const P = xGet('yp-now-pin', null); if (!P || P.date !== d.period.end) return null;
  const it = items.find(x => x.key === P.key && x.title === P.title) || items.find(x => x.title === P.title);
  if (!it || it.done) { xSet('yp-now-pin', null); return null; }   // 끝냈거나 없어지면 고정 풀기
  return it;
}
function nowPinSet(d, it) {
  const P = xGet('yp-now-pin', null), same = P && P.date === d.period.end && P.title === it.title;
  xSet('yp-now-pin', same ? null : { date: d.period.end, key: it.key, title: it.title, sub: it.sub || '', m0: nowSubMin(d, it.sub), at: Date.now() });
  if (data) render(data);
  if (!same) window.scrollTo({ top: 0, behavior: 'smooth' });
}
function addPinButtons(box, d, items, pinned) {   // 오늘 할 일 줄마다 📌 버튼 붙이기
  if (!box) return;
  box.querySelectorAll('label.ti-row:not(.done) input[data-tk]:not([disabled])').forEach(c => {
    const row = c.closest('label'); if (row.querySelector('.tpin')) return;
    const it = items.find(x => x.key === c.dataset.tk); if (!it) return;
    const on = pinned && pinned.key === it.key;
    const b = document.createElement('button');
    b.className = 'q tpin' + (on ? ' on' : ''); b.type = 'button'; b.textContent = '📌';
    b.setAttribute('aria-label', on ? '지금 할 것 풀기' : '지금 할 것으로 고정');
    b.onclick = e => { e.preventDefault(); e.stopPropagation(); nowPinSet(d, it); };
    const src = row.querySelector('.src'); src ? src.after(b) : row.appendChild(b);
  });
}

// ---- 3) 그 과목 할 일이 없을 때: 교재 다음 분량 + 할 일 제안
function nowBookOffers(d, cur) {
  const end = d.period.end;
  return books().filter(b => nowSubMatch(b.sub, cur) && b.done < b.total).map(b => {
    const P = bookPace(d, b), n = Math.min(P.left, P.per || Math.max(1, Math.ceil(P.left / 14)));
    return { b, n, span: bkSpan(b, b.done + 1, b.done + n), extra: P.per && P.todayN >= P.per };
  }).slice(0, 2);
}
function nowSuggOffers(d, cur, items) {
  let S = null; try { S = buildSuggestions(d); } catch { return []; }
  const have = new Set(items.map(x => x.title));
  return (S.out[d.period.end] || []).filter(x => x.kind !== 'rep' && x.why !== '진도표' && !have.has(x.title) && nowSubMatch(x.subject, cur)).slice(0, 2);
}

// ---- 5) 다음에 할 과목: 남은 할 일 중 맨 앞(직접 바꾼 순서 그대로)의 과목
function nowNextSub(d, items, cur) {
  const left = items.filter(x => !x.done && x.sub && !nowSubMatch(x.sub, cur) && x.src !== 'ypt');
  const first = left[0] || items.find(x => !x.done && x.sub && !nowSubMatch(x.sub, cur)); if (!first) return null;
  const same = items.filter(x => !x.done && x.sub === first.sub);
  return { sub: first.sub, n: same.length, first, mins: same.reduce((a, x) => a + (x.est || 0), 0) };
}

function renderNowTodo(d) {
  const box = nowTodoCard(); if (!box) return;
  const t = d.today, end = d.period.end, items = todayItems(d), pinned = nowPinGet(d, items);
  const cur = t.is_studying && t.current_subject && t.date === end ? t.current_subject : null;
  addPinButtons($('todayBody'), d, items, pinned); markHistEst($('todayBody'), items);
  if (!cur && !pinned) { box.hidden = true; box.innerHTML = ''; return; }
  let html = '', bindList = [];
  if (pinned) {
    html += `<div class="nt-pin"><div class="nt-pin-h">📌 지금 할 것</div>${itemRow(pinned, false)}${nowPinBar(d, pinned)}</div>`;
    bindList.push(pinned);
  }
  if (cur) {
    const all = items.filter(x => nowSubMatch(x.sub, cur) && (!pinned || x.key !== pinned.key)), left = all.filter(x => !x.done), done = all.length - left.length;
    const el = nowElapsed(t), col = subjectColor(cur);
    box.style.setProperty('--nt', col);
    html += `<div class="nt-head"><span class="live">${esc(cur)} 공부 중</span>${el ? `<small>${hm(el)}째</small>` : ''}<a class="nt-all" href="#todo">할 일 전체 ›</a></div>`;
    if (left.length) {
      html += `<div class="nt-sub"><i class="dot" style="background:${col}"></i> 지금 할 ${esc(cur)} 할 일 <b>${left.length}개</b>${done ? ` <small>· ${done}개 끝</small>` : ''}</div>` +
        left.slice(0, 4).map(it => itemRow(it, false)).join('') +
        (left.length > 4 ? `<div class="nt-more">그리고 ${left.length - 4}개 더 · <a href="#todo">할 일에서 보기</a></div>` : '');
      bindList.push(...all);
    } else if (!(pinned && nowSubMatch(pinned.sub, cur))) {   // 📌 고정한 게 이 과목이면 그것부터
      const BD = books().filter(b => nowSubMatch(b.sub, cur) && !all.some(x => x.src === 'book' && x.id === b.id)).map(b => ({ b, n: bookPace(d, b).todayN })).filter(x => x.n > 0);
      if (done) html += `<div class="nt-sub">✓ 오늘 ${esc(cur)} 할 일 ${done}개를 다 했어요.</div>`;
      BD.forEach(x => { html += `<div class="nt-sub">✓ 오늘 ${esc(x.b.name)} ${unitN(x.b.unit, x.n)} 했어요. <button class="lnk" data-nundo="${esc(x.b.id)}">되돌리기</button></div>`; });
      const N = done && !pinned ? nowNextSub(d, items, cur) : null;
      if (N) html += `<div class="nt-next"><div>👉 다음은 <b style="color:${subjectColor(N.sub)}">${esc(N.sub)}</b> 차례예요 <small>· 할 일 ${N.n}개${N.mins ? `, 약 ${hm(N.mins)}` : ''}</small></div>
        <div class="nt-next-t"><i class="dot" style="background:${subjectColor(N.sub)}"></i> ${esc(N.first.title)}</div>
        <button class="btn" data-npin="${esc(N.first.key)}">📌 이걸 지금 할 것으로</button></div>`;
      else if (done && !items.some(x => !x.done)) html += `<div class="nt-next">🎉 오늘 할 일을 모두 끝냈어요. 지금 하는 공부는 덤이에요.</div>`;
      const TM = nowTomorrow(d, cur);
      if (TM.length) html += `<div class="nt-pull"><div>📥 내일 ${esc(cur)} 할 일 <b>${TM.length}개</b>를 오늘 해 둘까요?</div>` +
        TM.slice(0, 3).map(x => `<div class="nt-pull-t"><i class="dot" style="background:${subjectColor(x.subject || cur)}"></i> ${esc(x.title)}<button class="btn" data-npull="${x.j}">오늘로</button></div>`).join('') +
        (TM.length > 1 ? `<button class="btn nt-pull-all" data-npull="all">${TM.length}개 다 오늘로</button>` : '') + `</div>`;
      const BO = nowBookOffers(d, cur), SO = TM.length ? [] : nowSuggOffers(d, cur, items);
      if (!done && !BD.length && !BO.length && !SO.length) html += `<div class="nt-sub">오늘 ${esc(cur)} 할 일이 아직 없어요. 지금 하는 걸 적어 두면 바로 체크할 수 있어요.</div>`;
      if (BO.length || SO.length) {
        html += `<div class="nt-sub">${done || BD.length ? `${esc(cur)}${jo(cur, "을/를")} 더 한다면` : `오늘 ${esc(cur)} 할 일이 없어요. 이건 어때요?`}</div>` +
          BO.map(o => `<div class="sug nt-offer"><span class="pri p1">교재</span><span><i class="dot" style="background:${subjectColor(o.b.sub || cur)};margin-right:5px"></i>${esc(o.b.name)} ${esc(o.span)}</span>
            <span class="why">${o.extra ? '오늘 분량 넘어 더' : '다음 분량'}</span><button class="btn" data-nbook="${esc(o.b.id)}" data-n="${o.n}" aria-label="끝냈어요">✓ 했어요</button></div>`).join('') +
          SO.map(s => `<div class="sug nt-offer"><span class="pri p${s.pri}">${PRI[s.pri]}</span><span>${esc(s.title)}</span>
            <span class="why ${s.kind}">${esc(s.why)}</span><button data-nadd="${esc(s.title)}" data-s="${esc(s.subject || cur)}" aria-label="오늘 할 일에 담기">＋</button></div>`).join('');
      }
    }
    html += `<form class="nt-add" id="ntAdd"><input id="ntIn" placeholder="${esc(cur)} 할 일 빨리 넣기 (예: 기출 10문제)" maxlength="60" enterkeyhint="done"><button class="btn" type="submit">넣기</button></form>`;
  } else box.style.setProperty('--nt', 'var(--warn)');
  box.innerHTML = html; box.hidden = false;
  bindItems(box, d, bindList);
  addPinButtons(box, d, items, pinned); markHistEst(box, items);
  const pinRow = box.querySelector('.nt-pin .tpin'); if (pinRow) { pinRow.textContent = '풀기'; pinRow.classList.add('tmv'); }
  box.querySelectorAll('[data-npin]').forEach(b => b.onclick = () => { const it = items.find(x => x.key === b.dataset.npin); if (it) nowPinSet(d, it); });
  box.querySelectorAll('[data-nbook]').forEach(b => b.onclick = () => { bookAdd(b.dataset.nbook, +b.dataset.n, end); if (data) render(data); });
  box.querySelectorAll('[data-npull]').forEach(b => b.onclick = () => { nowPull(d, cur, b.dataset.npull); if (data) render(data); });
  box.querySelectorAll('[data-nundo]').forEach(b => b.onclick = () => { bookUndo(b.dataset.nundo, end); if (data) render(data); });
  box.querySelectorAll('[data-nadd]').forEach(b => b.onclick = () => {
    const p = myPlan(); p[end] = p[end] || [];
    if (!p[end].some(x => x.title === b.dataset.nadd)) p[end].push({ title: b.dataset.nadd, subject: b.dataset.s, done: false });
    savePlan(p); if (data) render(data);
  });
  const f = $('ntAdd'); if (f) f.onsubmit = e => {
    e.preventDefault();
    const v = $('ntIn').value.trim(); if (!v) return;
    const p = myPlan(); p[end] = p[end] || [];
    if (!p[end].some(x => x.title === v)) p[end].push({ title: v, subject: cur, done: false });
    savePlan(p); if (data) render(data);
  };
}
// 오늘 할 일 그리는 renderMore 뒤에 붙여서 같이 다시 그림 (다른 파일은 건드리지 않음)
if (typeof renderMore === 'function') {
  const _renderMoreNow = renderMore;
  renderMore = function (d) { _renderMoreNow(d); try { renderNowTodo(d); } catch (e) { console.error(e); } if (typeof applyHidden === 'function') applyHidden(); };
}

// ---- 3) 📌 지금 할 것 진행 막대: 고정한 뒤 그 과목(과목 없으면 전체) 공부 시간이 얼마나 늘었는지
function nowSubMin(d, sub) {
  const t = d.today; if (!sub) return t.minutes;
  return (t.subjects || []).filter(s => nowSubMatch(s.subject, sub)).reduce((a, s) => a + s.minutes, 0);
}
function nowPinBar(d, it) {
  const P = xGet('yp-now-pin', null); if (!P || P.m0 == null) return '';
  const did = Math.max(0, nowSubMin(d, it.sub) - P.m0), est = it.est || 0;
  if (!est) return did ? `<div class="nt-bar-t">고정한 뒤 ${hm(did)} 공부했어요</div>` : '';
  const pct = Math.min(100, did / est * 100), over = did - est;
  return `<div class="nt-bar"><i class="${over > 0 ? 'over' : ''}" style="width:${pct}%"></i></div>
    <div class="nt-bar-t"><span>예상 ${hm(est)} 중 <b>${hm(did)}</b></span><span>${over > 0 ? `예상보다 ${hm(over)} 더` : did ? `${hm(est - did)} 남음` : '열품타로 시작하면 채워져요'}</span></div>`;
}

// ---- 4) 공부 중인 과목의 내일 할 일 당겨 오기 (내 계획만)
function nowTomorrow(d, cur) {
  const tom = addDays(d.period.end, 1);
  return (myPlan()[tom] || []).map((x, j) => Object.assign({ j }, x)).filter(x => !x.done && nowSubMatch(x.subject, cur));
}
function nowPull(d, cur, which) {
  const end = d.period.end, tom = addDays(end, 1), P = myPlan(), T = P[tom] || [];
  const js = which === 'all' ? nowTomorrow(d, cur).map(x => x.j) : [+which];
  P[end] = P[end] || [];
  const got = js.map(j => T[j]).filter(Boolean);
  js.sort((a, b) => b - a).forEach(j => T.splice(j, 1));
  got.forEach(x => { if (!P[end].some(y => y.title === x.title)) P[end].push({ title: x.title, subject: x.subject || cur, done: false, pulled: true }); });
  if (!T.length) delete P[tom];
  savePlan(P);
}

// ---- 5) 끝낸 할 일 시간 기록 → 다음 비슷한 할 일 예상 시간 (yp-done-log)
// 걸린 시간 = 체크할 때 그 과목 공부 시간 − 시작점(📌 고정한 때, 아니면 오늘 그 과목 마지막 체크 때, 아니면 0)
Object.assign(BK_NAMES, { 'yp-done-log': '할 일 걸린 시간', 'yp-sub-mark': '할 일 걸린 시간' });
const doneKey = (sub, title) => nowNorm(sub) + '|' + nowNorm(String(title).replace(/\(.*?\)|\d+(\s*~\s*\d+)?/g, '#'));
const titleNum = t => { const m = String(t).match(/(\d+)\s*~\s*(\d+)/); if (m && +m[2] >= +m[1]) return +m[2] - +m[1] + 1; const n = String(t).match(/(\d+)\s*(문제|개|쪽|p|페이지|문항|지문|강|회)/); return n ? +n[1] : 0; };
function doneRecord(d, it) {
  if (!['plan', 'rpt'].includes(it.src)) return;
  const end = d.period.end, sub = it.sub || '', now = nowSubMin(d, sub);
  const M = xGet('yp-sub-mark', {}); if (M.date !== end) { M.date = end; M.s = {}; }
  const P = xGet('yp-now-pin', null), pinned = P && P.date === end && P.title === it.title && P.m0 != null;
  const from = pinned ? P.m0 : (M.s[nowNorm(sub)] || 0), act = now - from;
  M.s[nowNorm(sub)] = now; xSet('yp-sub-mark', M);
  const base = itemEst(d, it);
  if (act < 3 || act > Math.max(180, (base || 30) * 4)) return;   // 너무 짧거나 길면 믿기 어려워서 안 적음
  const L = xGet('yp-done-log', []).filter(x => !(x.date === end && x.title === it.title));
  L.push({ date: end, title: it.title, sub, k: doneKey(sub, it.title), n: titleNum(it.title), act, est: base, pin: !!pinned });
  xSet('yp-done-log', L.filter(x => x.date >= addDays(end, -60)).slice(-300));
}
function doneUnrecord(d, it) { const end = d.period.end; xSet('yp-done-log', xGet('yp-done-log', []).filter(x => !(x.date === end && x.title === it.title))); }
function doneHist(it) {   // 같은 과목·숫자만 다른 할 일의 최근 기록 (최대 5개 중간값)
  if (!['plan', 'rpt'].includes(it.src) || minsIn(it.title)) return null;
  const k = doneKey(it.sub, it.title), n = titleNum(it.title);
  const H = xGet('yp-done-log', []).filter(x => x.k === k).slice(-5); if (!H.length) return null;
  const vals = H.map(x => n && x.n ? x.act / x.n * n : x.act).sort((a, b) => a - b);
  const m = Math.max(5, Math.round(vals[Math.floor(vals.length / 2)] / 5) * 5);
  return { m, cnt: H.length, last: H[H.length - 1] };
}
if (typeof estAdj === 'function') {
  const _estAdjNow = estAdj;
  estAdj = function (d, it, base) { const h = doneHist(it); if (h) { it.estH = h; return h.m; } return _estAdjNow(d, it, base); };
}
if (typeof toggleToday === 'function') {
  const _toggleNow = toggleToday;
  toggleToday = function (d, it, on, p) { try { if (on) doneRecord(d, it); else doneUnrecord(d, it); } catch (e) { console.error(e); } return _toggleNow(d, it, on, p); };
}
function markHistEst(box, items) {   // 지난 기록으로 잡은 예상에 '지난번 기준' 표시
  if (!box) return;
  box.querySelectorAll('label.ti-row input[data-tk]').forEach(c => {
    const it = items.find(x => x.key === c.dataset.tk), e = c.closest('label').querySelector('.est');
    if (!it || !it.estH || !e || e.querySelector('.hist')) return;
    e.insertAdjacentHTML('beforeend', ` <span class="hist" title="최근 ${it.estH.cnt}번 실제 걸린 시간">· 지난번 기준</span>`);
  });
}
