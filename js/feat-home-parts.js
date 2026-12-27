// 홈 C안(파트 동그라미) · 할 일 D안(파트 탭) · 어휘 '다음 범위 학습' (2026-12-27)
// - 다른 파일의 함수는 감싸서 덧붙임. 저장 키: yp-voc-range {단어장탭:{last:[챕터], size, counted:[챕터], read:{챕터:회독수}}}
const HP_PARTS = [
  ['gram', '문법', '#3b8df0', /문법|영문법|grammar/i],
  ['math', '수학', '#c04f12', /수학|미적|미분|적분|급수|선형|행렬|통계|공업/],
  ['read', '독해', '#b95fd3', /독해|논리|구문|reading|30 ?code/i],
  ['voca', '어휘', '#13a52b', /단어|어휘|숙어|voca/i],
];
const HP_ETC = ['etc', '기타', '#8a93a6'];
function hpPartOf(it) {   // 과목 이름 먼저, 없으면 제목으로
  const find = s => ['voca', 'math', 'read', 'gram'].map(k => HP_PARTS.find(p => p[0] === k)).find(p => p[3].test(s || ''));
  return (find(it.sub) || find(it.title) || HP_ETC)[0];
}
function hpGroups(items) {
  const G = HP_PARTS.map(([k, name, color]) => ({ k, name, color, L: [] }));
  G.push({ k: HP_ETC[0], name: HP_ETC[1], color: HP_ETC[2], L: [] });
  items.forEach(it => G.find(g => g.k === hpPartOf(it)).L.push(it));
  G.forEach(g => { g.done = g.L.filter(x => x.done).length; g.pct = g.L.length ? g.done / g.L.length * 100 : 0; });
  return G.filter(g => g.k !== 'etc' || g.L.length);
}
// '지금 할 것' = 고정한 것 → 지금(다음) 교시 과목 → 남은 첫 번째
function hpNow(d, items) {
  const left = items.filter(x => !x.done);
  let N = null; try { N = nextClass(d); } catch {}
  let pin = null; try { pin = nowPinGet(d, items); } catch {}
  const cls = N ? hpPartOf({ sub: N.r.sub }) : '';
  const it = (pin && !pin.done && pin) || (cls && cls !== 'etc' && left.find(x => hpPartOf(x) === cls)) || left[0] || null;
  return { it, N };
}

// ---------- 어휘: 회독한 범위 기억 → 다음 같은 만큼 ----------
const hpVocStore = () => vcGet('yp-voc-range', {});
function hpVocNext(tab) {
  if (typeof vcTab !== 'function') return null;
  tab = tab || vcTab(); if (!tab) return null;
  const nums = vcChapters(tab); if (!nums.length) return null;
  const rec = hpVocStore()[tab.id];
  let last = rec && rec.last ? rec.last.filter(n => nums.includes(n)) : [], size = rec && rec.size || 0;
  if (!last.length) {   // 이 기능 전에 다 넘긴 챕터(모든 단어에 아는·모르는 기록이 있음)도 회독한 것으로
    const full = nums.filter(n => vcCards(tab, [n]).every(c => vcStatus(c)));
    if (!full.length) return null;
    last = full; size = Math.max(1, Math.min(vcSel(tab).length, full.length));
  }
  let i = nums.indexOf(Math.max(...last)) + 1, again = false;
  if (i >= nums.length) { i = 0; again = true; }
  const next = nums.slice(i, i + Math.max(1, size));
  return { tab, next, last, again, words: vcCards(tab, next).length };
}
const hpRange = a => a.length > 1 && a[a.length - 1] - a[0] === a.length - 1 ? `${a[0]}~${a[a.length - 1]}챕터` : a.length > 6 ? `${a[0]}챕터부터 ${a.length}개` : `${a.join('·')}챕터`;
function hpVocStart() {
  const V = hpVocNext(); if (!V) return false;
  vcSaveSel(V.tab, V.next);
  const all = vcCards(V.tab, V.next), un = vcOpt().unknownOnly ? all.filter(c => vcStatus(c) === 'l') : all;
  vcStart(un.length ? un : all, V.tab.label, 1);
  return true;
}
function hpVocRecord() {   // 카드를 넘길 때마다: 이번 묶음에서 끝까지 본 챕터를 단어장마다 적음
  if (typeof vcS === 'undefined' || !vcS || !vcS.m) return;
  const first = vcS.first || vcS.base;
  if (!vcS.hpCh || vcS.hpCh.m !== vcS.m) {
    const map = new Map();
    vcSets().forEach(s => s.ch.forEach(c => c.w.forEach(w => map.set(vcId({ s: s.id, k: vcKey(w) }), c.n))));
    vcS.hpCh = { m: vcS.m, map };
  }
  const passed = new Set(vcS.round > 1 ? first : vcS.keys.slice(0, vcS.i));
  const bySet = new Map();   // 세트 id(=탭 id) → {챕터: 다 봤나}
  first.forEach(id => {
    const n = vcS.hpCh.map.get(id); if (n == null) return;
    const set = id.split('\u0001')[0], need = bySet.get(set) || bySet.set(set, new Map()).get(set);
    need.set(n, (need.get(n) ?? true) && passed.has(id));
  });
  const S = hpVocStore(); let changed = false;
  bySet.forEach((need, set) => {
    const done = [...need].filter(x => x[1]).map(x => x[0]).sort((a, b) => a - b); if (!done.length) return;
    const r = S[set] || (S[set] = { read: {} });
    const fresh = done.filter(n => !(r.counted || []).includes(n)); if (!fresh.length) return;
    r.read = r.read || {}; fresh.forEach(n => { r.read[n] = (r.read[n] || 0) + 1; });
    r.counted = (r.counted || []).concat(fresh); r.last = r.counted.slice().sort((a, b) => a - b); r.size = need.size;
    changed = true;
  });
  if (changed) vcPut('yp-voc-range', S);
}
function hpVocCard() {   // 어휘 시작 화면의 '다음 범위' 단추
  const box = document.getElementById('vcBody'), start = box && box.querySelector('.vc-start[data-v="start"]');
  if (!start || box.querySelector('.hp-vnext')) return;
  const V = hpVocNext(); if (!V) return;
  const rec = hpVocStore()[V.tab.id], times = rec && rec.read ? Math.max(0, ...V.last.map(n => rec.read[n] || 0)) : 0;
  start.closest('#vcBody').querySelector('.vc-pick').insertAdjacentHTML('afterend', `<div class="hp-vbox"><small>지난번 ${hpRange(V.last)} 회독${times > 1 ? ` (${times}번째)` : ''}</small>
    <button type="button" class="hp-vnext">▶ 다음 ${V.next.length}챕터 학습 · ${hpRange(V.next)} (${V.words}단어)${V.again ? ' · 처음부터 다시 회독' : ''}</button></div>`);
  box.querySelector('.hp-vnext').onclick = e => { e.stopPropagation(); hpVocStart(); };
}
if (typeof vcStart === 'function') {
  const hpStart0 = vcStart;
  vcStart = function (cards, title, round) {
    if (round === 1 && cards.length) { const S = hpVocStore(); Object.values(S).forEach(r => { r.counted = []; }); vcPut('yp-voc-range', S); }
    return hpStart0.apply(this, arguments);
  };
  const hpDraw0 = vcDraw;
  vcDraw = function () { const r = hpDraw0.apply(this, arguments); try { hpVocRecord(); } catch (e) { console.error(e); } return r; };
  const hpVc0 = vcRender;
  vcRender = function () { const r = hpVc0.apply(this, arguments); try { hpVocCard(); hpVocHome(); } catch (e) { console.error(e); } return r; };
}

// ---------- 학습 바로가기 ----------
const hpStudyEn = () => { t5SetSub('study', 'en'); if (location.hash.slice(1) !== 'study') location.hash = 'study'; else t5Apply('study', true); };
function hpGo(k) {
  if (k === 'gram') quizOpenCat('문법');
  else if (k === 'read') quizOpenCat('독해');
  else if (k === 'math') { if (typeof t5MathReady === 'function' && t5MathReady()) t5Math(); else location.hash = 'mathq'; }
  else { hpStudyEn(); setTimeout(() => { const s = document.getElementById('secVoca'); if (s) window.scrollTo(0, s.getBoundingClientRect().top + window.scrollY - 80); }, 120); }
}
function hpVocHome() {
  const b = document.querySelector('#homeBody .hp-voc'); if (!b) return;
  let V = null; try { V = hpVocNext(); } catch (e) { console.error(e); }
  b.hidden = !V; if (!V) return;
  b.innerHTML = `<span>📚 어휘 이어서 <b>${hpRange(V.next)}</b> · ${V.words}단어</span><span>›</span>`;
  b.onclick = () => { hpStudyEn(); setTimeout(hpVocStart, 120); };
}

// ---------- 홈 (C안) ----------
let hpMoreOpen = false;
let hpSel = '', hpAsked = '';   // 할 일에서 고른 파트 탭 (앱을 켜 둔 동안)
const HP_GO = [['gram', '문법 퀴즈'], ['math', '공식 카드'], ['read', '독해 연습'], ['voca', '단어 카드']];
const hpSeeAll = new Set();
let hpSeen = null;   // 방금 담은 할 일은 그 파트 탭을 골라 바로 보이게
function hpToTodo(part) {
  if (part) hpSel = part;
  t5SetSub('todo', 'plan');
  const p0 = document.querySelector('#planSeg button[data-p="0"]'); if (p0 && !p0.classList.contains('on')) p0.click();
  if (location.hash.slice(1) !== 'todo') location.hash = 'todo'; else t5Apply('todo', true);
  if (data) renderTodayList(data);
}
if (typeof HC_ROWS !== 'undefined') {   // '다음 교시'·'오늘 할 일' 두 줄 → '파트별 진도' 한 줄
  ['next', 'todo'].forEach(k => { const i = HC_ROWS.findIndex(r => r[0] === k); if (i >= 0) HC_ROWS.splice(i, 1); });
  HC_ROWS.unshift(['parts', '📊 파트별 진도', b => b.querySelector(':scope > .hp-parts'), true]);
}
if (typeof hcAutoOrder === 'function') {
  const hpAuto0 = hcAutoOrder;
  hcAutoOrder = function () { const o = hpAuto0.apply(this, arguments); return o && ['parts', ...o.filter(k => k !== 'parts')]; };
}
function hpHome(d) {
  const box = document.getElementById('homeBody'), hc = document.getElementById('homeCard');
  if (!box || !hc || hc.hidden || !d || !d.period) return;
  const items = todayItems(d), G = hpGroups(items), { it, N } = hpNow(d, items), rest = isRest(d.period.end);
  box.querySelectorAll(':scope > .hp-parts, :scope > .hp-more').forEach(x => x.remove());
  const next = box.querySelector(':scope > a.hc-row[href="#timetable"]'); if (next) next.remove();
  const todo = box.querySelector(':scope > .hc-sec a[href="#todo"]'); if (todo) todo.closest('.hc-sec').remove();
  const when = !N || rest ? '' : N.now ? `${tclock(N.r.e)}까지 ${N.r.sub}` : `${tclock(N.r.s)} ${N.r.sub}`;
  const line = it ? `<b>지금</b> <span>${esc(it.title.replace(/^📺\s*/, '').split(' · ')[0])}</span>` : `<span>${rest ? '🌿 오늘은 쉬는 날이에요' : items.length ? '오늘 할 일을 다 했어요 ✓' : '오늘 할 일이 아직 없어요'}</span>`;
  box.insertAdjacentHTML('afterbegin', `<div class="hp-parts">
    <div class="hp-circles">${G.map(g => `<button type="button" data-hp="${g.k}" aria-label="${g.name} ${g.L.length}개 중 ${g.done}개 끝, 할 일에서 보기">
      <span class="hp-ring" style="--p:${g.pct};--c:${g.color}"><i>${g.L.length ? `${g.done}/${g.L.length}` : '–'}</i></span><b>${g.name}</b></button>`).join('')}</div>
    <button type="button" class="hp-now">${line}${when ? `<em>⏰ ${esc(when)}</em>` : ''}</button>
    <div class="hp-k">학습 바로가기</div>
    <div class="hp-go">${HP_GO.map(([k, t]) => `<button type="button" data-go="${k}" style="--c:${HP_PARTS.find(p => p[0] === k)[2]}">${t}</button>`).join('')}</div>
    <button type="button" class="hp-voc" hidden></button></div>`);
  box.querySelectorAll('[data-hp]').forEach(b => b.onclick = () => hpToTodo(b.dataset.hp));
  box.querySelector('.hp-now').onclick = () => hpToTodo(it ? hpPartOf(it) : '');
  box.querySelectorAll('[data-go]').forEach(b => b.onclick = () => hpGo(b.dataset.go));
  hpVocHome();
  // 진도 · 앱 순공 · 도전과제 · 컨디션은 '더 보기' 안으로
  const ch = box.querySelector(':scope > .hc-sec a[href="#goals"]');
  const rows = [box.querySelector(':scope > .hc-books'), box.querySelector(':scope > .hc-appt'), ch && ch.closest('.hc-sec'), box.querySelector(':scope > .hc-mood')].filter(Boolean);
  if (!rows.length) return;
  const det = document.createElement('details'); det.className = 'hp-more'; det.open = hpMoreOpen;
  det.innerHTML = '<summary><span>더 보기</span><small>진도 · 순공 · 도전과제 · 컨디션</small></summary>';
  rows.forEach(x => det.appendChild(x));
  det.addEventListener('toggle', () => { hpMoreOpen = det.open; });
  box.insertBefore(det, box.querySelector(':scope > .hv-sw, :scope > .hc-bk, :scope > .goal-eta'));
}
if (typeof renderHomeCard === 'function') {
  const hpHome0 = renderHomeCard;
  renderHomeCard = function (d) { const r = hpHome0.apply(this, arguments); try { hpHome(d); } catch (e) { console.error(e); } return r; };
}

// ---------- 할 일 (D안): 파트 탭, 고른 파트만 ----------
function hpTodo(d) {
  const box = document.getElementById('todayBody'); if (!box) return;
  const items = todayItems(d), rows = [...box.querySelectorAll(':scope > .ti-row')];
  // 💡 파트별 학습 추천 (feat-suggest.js)
  const S = typeof sgFor === 'function' ? sgFor(d, items) : {}, hasS = k => !!(S[k] && S[k].length);
  if (!items.length) hpSeen = { day: d.period.end, t: new Set() };
  if ((!items.length || !rows.length) && !Object.keys(S).some(hasS)) return;
  const note = typeof sgWeekNote === 'function' ? sgWeekNote(d) : null;
  const G = hpGroups(items), now = hpNow(d, items).it;
  if (hasS('etc') && !G.some(g => g.k === 'etc')) G.push({ k: HP_ETC[0], name: HP_ETC[1], color: HP_ETC[2], L: [], done: 0, pct: 0 });
  const added = hpSeen && hpSeen.day === d.period.end ? items.filter(x => x.src === 'plan' && !hpSeen.t.has(x.title)) : [];
  added.forEach(x => { hpSel = hpPartOf(x); hpSeeAll.add(hpSel); });
  hpSeen = { day: d.period.end, t: new Set(items.map(x => x.title)) };
  const byKey = new Map(rows.map(r => [(r.querySelector('[data-tk]') || {}).dataset?.tk, r]));
  // 줄 아래에 붙는 것(점수 묻기·'시간 재며 풀기')은 그 줄을 따라감
  const tails = new Map(rows.map(r => { const L = []; for (let x = r.nextElementSibling; x && x.matches('.score-ask, .at-vt'); x = x.nextElementSibling) L.push(x); return [r, L]; }));
  const asks = g => g.L.some(x => (tails.get(byKey.get(x.key)) || []).some(t => t.matches('.score-ask')));
  // 점수를 묻는 줄이 새로 생기면 그 파트를 보여 줌
  const asking = G.find(asks), askKey = asking ? asking.k : '';
  if (askKey && askKey !== hpAsked) hpSel = askKey;
  hpAsked = askKey;
  const has = k => G.some(g => g.k === k && (g.L.length || hasS(k)));
  const sel = has(hpSel) ? hpSel : now ? hpPartOf(now) : (G.find(g => g.L.length) || G.find(g => hasS(g.k))).k;
  const wrap = document.createElement('div'); wrap.className = 'hp-todo';
  wrap.innerHTML = '<div class="hp-tabs" role="tablist"></div>';
  if (rows.length) rows[0].before(wrap); else box.prepend(wrap);
  const tabs = wrap.firstChild;
  const show = k => {
    wrap.querySelectorAll('.hp-sec').forEach(x => x.classList.toggle('open', x.dataset.k === k));
    tabs.querySelectorAll('button').forEach(x => x.setAttribute('aria-selected', x.dataset.k === k));
  };
  G.forEach(g => {
    const tab = document.createElement('button');
    tab.type = 'button'; tab.dataset.k = g.k; tab.disabled = !has(g.k); tab.setAttribute('role', 'tab'); tab.style.setProperty('--c', g.color);
    tab.innerHTML = `<span>${g.name}</span><b>${g.L.length ? `${g.done}/${g.L.length}` : '–'}</b>`;
    tab.onclick = () => { hpSel = g.k; show(g.k); };
    tabs.appendChild(tab);
    if (!has(g.k)) return;
    const go = HP_GO.find(x => x[0] === g.k);
    const sec = document.createElement('div'); sec.className = 'hp-sec'; sec.dataset.k = g.k; sec.style.setProperty('--c', g.color);
    sec.innerHTML = `<div class="hp-h"><i></i><b>${g.name}${g.L.length ? ` ${g.done}/${g.L.length}` : ''}</b>${go ? `<button type="button">${go[1]} ›</button>` : ''}</div><div class="hp-body ux5-td"></div>`;
    const body = sec.querySelector('.hp-body');
    if (go) sec.querySelector('.hp-h button').onclick = () => hpGo(g.k);
    box.querySelectorAll(':scope > .ti-row').forEach(r => {
      const k = (r.querySelector('[data-tk]') || {}).dataset?.tk;
      if (byKey.get(k) === r && g.L.some(x => x.key === k)) { body.appendChild(r); body.append(...tails.get(r)); }
    });
    // 한 파트에 처음엔 3개까지
    const list = [...body.querySelectorAll(':scope > .ti-row')];
    if (list.length > 3 && !hpSeeAll.has(g.k) && !asks(g)) {
      const over = list.slice(3).flatMap(r => [r, ...tails.get(r)]); over.forEach(x => x.classList.add('hp-over'));
      const more = document.createElement('button'); more.type = 'button'; more.className = 'hp-rest'; more.textContent = `▸ 나머지 ${list.length - 3}개`;
      more.onclick = () => { hpSeeAll.add(g.k); over.forEach(x => x.classList.remove('hp-over')); more.remove(); };
      body.appendChild(more);
    }
    if (typeof sgDraw === 'function') sgDraw(sec, g.k, S[g.k] || [], note, d);
    wrap.appendChild(sec);
  });
  show(sel);
  if (items.length) box.classList.add('hp-on');   // 위의 진행 막대·개수 줄은 파트 탭과 겹쳐서 숨김 (걸릴 시간·복습 예정 줄은 그대로)
}
if (typeof renderTodayList === 'function') {
  const hpTd0 = renderTodayList;
  renderTodayList = function (d) {
    const box = document.getElementById('todayBody'); if (box) box.classList.remove('hp-on');
    const r = hpTd0.apply(this, arguments);
    try { hpTodo(d); } catch (e) { console.error(e); }
    return r;
  };
}
if (typeof BK_NAMES === 'object') BK_NAMES['yp-voc-range'] = '어휘 학습';
addEventListener('hashchange', () => { if (!location.hash.slice(1)) setTimeout(hpVocHome, 0); });
if (typeof vcRender === 'function') vcRender();
// 할 일 위 칩 줄을 뺐으므로, 예전에 고른 과목 거르기는 풀어 둠
if (typeof todoSubj === 'string' && todoSubj) { todoSubj = ''; localStorage.setItem('yp-todo-subj', ''); }
