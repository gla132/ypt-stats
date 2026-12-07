// 기능: 자주 쓰는 카드 기록 (폰 localStorage에만, 밖으로 안 보냄)
//  - 카드가 화면에 1.5초 넘게 60% 이상 보이면 '봄' 1번 (페이지를 열 때마다 한 번씩)
//  - 카드 안을 누르면 '누름' 1번 (1초 안에 여러 번은 한 번)
//  - 페이지 연 횟수도 같이 셈 → 설정 '📈 자주 쓰는 카드'에서 덜 쓰는 카드 줄이기(접기·숨기기), 많이 쓰는 카드 키우기(페이지 맨 위로)
Object.assign(BK_NAMES, { 'yp-card-use': '카드 사용 기록' });
const CU_KEEP = 30, CU_MIN_DAYS = 5;
const cuDay = () => (typeof data !== 'undefined' && data && data.period) ? data.period.end : new Date(Date.now() + (9 - DAY_START) * 3600e3).toISOString().slice(0, 10);
const cuPage = () => (location.hash || '').replace('#', '') || 'home';
function cuBump(kind, key, n) {   // kind: c(카드) / p(페이지), 값 [봄, 누름]
  const U = xGet('yp-card-use', {}), day = cuDay(); U[day] = U[day] || { c: {}, p: {} };
  const box = U[day][kind] = U[day][kind] || {}, v = box[key] = box[key] || [0, 0]; v[n] = (v[n] || 0) + 1;
  const days = Object.keys(U).sort(); days.slice(0, Math.max(0, days.length - CU_KEEP)).forEach(x => delete U[x]);
  xSet('yp-card-use', U);
}
function cuPageOf(sec) { const pg = sec.closest('.page'); return pg ? pg.id.replace('page-', '') : 'home'; }

// ---- 기록
const cuSeen = new Set(), cuTimers = new Map(); let cuTapAt = {};
const cuIO = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => {
  const s = e.target, k = s.dataset.hk; if (!k) return;
  if (e.isIntersecting && (e.intersectionRatio >= 0.6 || e.intersectionRect.height >= innerHeight * 0.5) && !document.hidden) {
    if (cuSeen.has(k) || cuTimers.has(s)) return;
    cuTimers.set(s, setTimeout(() => { cuTimers.delete(s); if (s.offsetHeight && !cuSeen.has(k)) { cuSeen.add(k); cuBump('c', k, 0); } }, 1500));
  } else if (cuTimers.has(s)) { clearTimeout(cuTimers.get(s)); cuTimers.delete(s); }
}), { threshold: [0, 0.25, 0.5, 0.6, 0.75, 1] }) : null;
function cuWatch() { if (!cuIO) return; document.querySelectorAll('section.card[data-hk]').forEach(s => { if (!s.dataset.cuw) { s.dataset.cuw = 1; cuIO.observe(s); } }); }
document.addEventListener('click', e => {
  const s = e.target.closest && e.target.closest('section.card[data-hk]'); if (!s) return;
  const k = s.dataset.hk, now = Date.now(); if (now - (cuTapAt[k] || 0) < 1000) return;
  cuTapAt[k] = now; cuBump('c', k, 1);
}, true);
let cuLastVisit = '';
function cuVisit() { const pgk = cuPage() + '|' + Math.floor(Date.now() / 2000); if (pgk === cuLastVisit) return; cuLastVisit = pgk; cuSeen.clear(); cuBump('p', cuPage(), 0); setTimeout(cuWatch, 300); }
window.addEventListener('hashchange', cuVisit);
document.addEventListener('visibilitychange', () => { if (!document.hidden) cuSeen.clear(); });
setTimeout(() => { if (!cuLastVisit) cuVisit(); }, 800);

// ---- 많이 쓰는 카드를 페이지 맨 위로 (SET.cardTop = [카드 이름])
const cuFirst = s => [...s.parentNode.children].find(x => x.matches('section.card[data-hk]') && x.id !== 'nowTodo' && (x === s || (!x.hidden && !x.classList.contains('card-off'))));   // 홈은 '오늘' 큰 카드 아래부터
function cuApplyTop() {
  (SET.cardTop || []).slice().reverse().forEach(k => {
    const s = [...document.querySelectorAll('section.card[data-hk]')].find(x => x.dataset.hk === k); if (!s) return;
    const first = cuFirst(s);
    if (first && first !== s && s.compareDocumentPosition(first) & Node.DOCUMENT_POSITION_PRECEDING) first.before(s);
  });
}
function cuTopSet(k, on) { saveSet({ cardTop: on ? [k, ...(SET.cardTop || []).filter(x => x !== k)] : (SET.cardTop || []).filter(x => x !== k) }); if (on) cuApplyTop(); else location.reload(); }
setTimeout(() => { cuApplyTop(); cuWatch(); }, 500);

// ---- 모아 보기 + 제안
function cuStats() {
  const U = xGet('yp-card-use', {}), days = Object.keys(U).sort(), C = {}, P = {};
  days.forEach(d => {
    Object.entries(U[d].c || {}).forEach(([k, [v, t]]) => { C[k] = C[k] || { k, v: 0, t: 0, days: 0 }; C[k].v += v || 0; C[k].t += t || 0; C[k].days++; });
    Object.entries(U[d].p || {}).forEach(([k, [v]]) => P[k] = (P[k] || 0) + (v || 0));
  });
  const secs = [...document.querySelectorAll('section.card[data-hk]')].filter(s => s.dataset.hk && s.id !== 'nowTodo');
  const pgName = id => id === 'home' ? '홈' : ((typeof PAGES !== 'undefined' && PAGES.find(p => p.id === id)) || { name: id }).name;
  const L = secs.map(s => { const first = cuFirst(s) === s, k = s.dataset.hk, c = C[k] || { k, v: 0, t: 0, days: 0 }, pg = cuPageOf(s); return Object.assign({}, c, { pg, pgName: pgName(pg), visits: P[pg] || 0, score: c.v + c.t * 3, first, col: !!s.dataset.col, colKey: s.dataset.col, off: (SET.hideCards || []).includes(k) }); })
    .filter((x, i, a) => a.findIndex(y => y.k === x.k) === i);
  return { days: days.length, L, P };
}
function cuSuggest(S) {
  if (S.days < CU_MIN_DAYS) return { less: [], more: [] };
  const live = S.L.filter(x => !x.off && x.visits >= 5);
  const less = live.filter(x => x.v + x.t <= Math.max(1, x.visits * 0.1) && !(x.col && localStorage.getItem('yp-col-' + x.colKey) === '1')).sort((a, b) => a.score - b.score).slice(0, 4);
  const top = (SET.cardTop || []);
  const more = live.filter(x => x.t >= 3 && !x.first && !top.includes(x.k)).sort((a, b) => b.score - a.score).slice(0, 3);
  return { less, more };
}
function cuHtml() {
  const S = cuStats(), G = cuSuggest(S), top = SET.cardTop || [];
  const rows = S.L.filter(x => x.score || top.includes(x.k)).sort((a, b) => b.score - a.score), max = Math.max(1, ...rows.map(x => x.score));
  const bar = x => `<div class="cu-row"><span class="cu-k">${top.includes(x.k) ? '⬆️ ' : ''}${esc(x.k)}<small>${esc(x.pgName)}</small></span><span class="cu-b"><i style="width:${x.score / max * 100}%"></i></span><span class="cu-n">${x.v}<small>봄</small> ${x.t}<small>누름</small></span></div>`;
  const sugg = !S.days ? '' : S.days < CU_MIN_DAYS ? `<div class="set-row"><div><div>기록 ${S.days}일째</div><div class="d">${CU_MIN_DAYS}일 넘게 쌓이면 줄일 카드·키울 카드를 골라 드려요</div></div></div>` :
    (G.more.map(x => `<div class="set-row cu-sg"><div><div>⬆️ <b>${esc(x.k)}</b> 키우기</div><div class="d">${esc(x.pgName)}에서 자주 눌렀어요 (${x.t}번). 맨 위로 올리면 바로 보여요</div></div><button class="btn" data-cutop="${esc(x.k)}">맨 위로</button></div>`).join('') +
     G.less.map(x => `<div class="set-row cu-sg"><div><div>⬇️ <b>${esc(x.k)}</b> 줄이기</div><div class="d">${esc(x.pgName)}${jo(x.pgName, '을/를')} ${x.visits}번 열었는데 ${x.v + x.t ? `${x.v + x.t}번만` : '한 번도 안'} 봤어요</div></div>${x.col ? `<button class="btn" data-cucol="${esc(x.colKey)}">접어 두기</button>` : ''}<button class="btn" data-cuhide="${esc(x.k)}">숨기기</button></div>`).join('')) ||
    '<div class="set-row"><div><div>지금은 바꿀 게 없어요 👍</div><div class="d">카드를 고르게 잘 쓰고 있어요</div></div></div>';
  return `<div class="set-group" id="cuGroup"><h3>📈 자주 쓰는 카드 <small>최근 ${Math.min(S.days, CU_KEEP)}일 · 이 폰에만 저장</small></h3>${sugg}
    ${rows.length ? `<details class="cu-all"><summary>카드별 기록 보기 (${rows.length}개)</summary>${rows.map(bar).join('')}</details>` : '<div class="set-row"><div><div>아직 기록이 없어요</div><div class="d">카드를 보거나 누르면 이 폰에 조용히 쌓여요</div></div></div>'}
    ${top.length ? `<div class="set-row last"><div><div>맨 위로 올린 카드</div><div class="d">${top.map(esc).join(', ')}</div></div><button class="btn" id="cuTopReset">처음대로</button></div>` : ''}</div>`;
}
function cuBind(sb) {
  sb.querySelectorAll('[data-cutop]').forEach(b => b.onclick = () => { cuTopSet(b.dataset.cutop, true); renderSettings(); });
  sb.querySelectorAll('[data-cuhide]').forEach(b => b.onclick = () => { saveSet({ hideCards: [...new Set([...(SET.hideCards || []), b.dataset.cuhide])] }); applyHidden(); renderSettings(); });
  sb.querySelectorAll('[data-cucol]').forEach(b => b.onclick = () => {
    localStorage.setItem('yp-col-' + b.dataset.cucol, '1'); const s = document.querySelector(`section[data-col="${b.dataset.cucol}"]`); if (s) s.classList.add('collapsed'); renderSettings();
  });
  const r = $('cuTopReset'); if (r) r.onclick = () => { saveSet({ cardTop: [] }); location.reload(); };
}
if (typeof settingsMore === 'function') {
  const _settingsMoreCu = settingsMore;
  settingsMore = function () { _settingsMoreCu(); const sb = $('setBody'); if (!sb) return; sb.insertAdjacentHTML('beforeend', cuHtml()); cuBind(sb); };
}
