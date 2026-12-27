// 12-27 편입 탭 없앰(A안): 홈 '📈 지금 진도 상황' 카드 — 책·기출 진도 막대 + 목표 %·디데이 칩,
// '디데이 계획 ›'을 누르면 목표·도전과제 카드와 디데이 플래너(예전 편입 탭에 있던 것)가 카드 안에서 열림.
// 진도는 새로 적는 게 아니라 이미 있는 교재 진도(yp-books)·기출 체크표(yp-rm-past)에서 읽기만 함. 저장: yp-pg {open}
const pgGet = () => { try { return JSON.parse(localStorage.getItem('yp-pg')) || {}; } catch { return {}; } };
function pgRows() {
  const B = (typeof books === 'function' ? books() : []), R = typeof rmGet === 'function' ? rmGet() : { schools: [], target: 2028 };
  const pct = (done, total) => total ? Math.round(done / total * 100) : 0;
  const one = (ic, nm, key, color) => {
    const b = typeof rmBook === 'function' ? rmBook(B, key) : null; if (!b) return null;
    return { ic, nm, sub: `${b.done}/${b.total}${(b.round || 1) > 1 ? ` · ${b.round}회독` : ''}`, p: pct(b.done, b.total), color };
  };
  const rows = [one('🇬🇧', '문법 이론', 'kim-grammar', '#3b8df0'), one('📖', '30 CODE 구문독해', 'kim-code30', '#b95fd3'), one('🔤', '어휘 MD33000', 'md-33000', '#13a52b')];
  // 12-27 학습기 합치기: 학습기 목차의 분야별 성취도(gq2-catpct, 학습기가 목차를 그릴 때 저장)를 같은 줄에 붙임. 논리는 교재가 없어 따로 한 줄
  let cp = null; try { cp = (JSON.parse(localStorage.getItem('gq2-catpct')) || {}).p || null; } catch { cp = null; }
  if (cp) {
    const tag = (r, c) => { if (r && cp[c] != null) r.sub += ` · 퀴즈 성취 ${cp[c]}%`; };
    tag(rows[0], '문법'); tag(rows[1], '독해'); tag(rows[2], '어휘·숙어');
    if (cp['논리'] != null) rows.splice(2, 0, { ic: '🧩', nm: '논리 퀴즈', sub: `퀴즈 성취 ${cp['논리']}%`, p: cp['논리'], color: '#e0902b', go: 'study|en' });
  }
  const jh = B.filter(b => /^jh-/.test(b.toc || ''));
  if (jh.length) { const d = jh.reduce((a, b) => a + b.done, 0), t = jh.reduce((a, b) => a + b.total, 0); rows.push({ ic: '➗', nm: '수학 THE 개념', sub: `${d}/${t}`, p: pct(d, t), color: '#c04f12' }); }
  const P = typeof xGet === 'function' ? xGet('yp-rm-past', {}) : {}, mine = (R.schools || []).map(s => typeof rmSchool === 'function' ? rmSchool(s) : null).filter(Boolean);
  if (mine.length) { const n = Object.keys(P).filter(k => mine.some(s => k.startsWith(s.id + '|'))).length, t = mine.length * 5; rows.push({ ic: '📄', nm: '기출 체크', sub: `${n}/${t}칸`, p: pct(n, t), color: '#a855f7' }); }
  else rows.push({ ic: '📄', nm: '기출 체크', sub: '학습 › 기출에서 학교 고르기', p: 0, color: '#a855f7', go: 'study|past' });
  return rows.filter(Boolean);
}
function pgChips(d) {
  const keys = document.getElementById('keys-goals'), out = [];
  if (keys) { const v = [...keys.querySelectorAll('.v')].map(x => x.textContent.trim()), l = [...keys.querySelectorAll('.k')].map(x => x.textContent.trim());
    const g = l.map((t, i) => /디데이/.test(t) ? '' : `${esc(t)} <b>${esc(v[i] || '-')}</b>`).filter(Boolean).slice(0, 2); if (g.length) out.push(`🎯 ${g.join(' · ')}`); }
  const dd = d && (d.ddays || [])[0]; if (dd) out.push(`⏳ ${esc(dd.title || '디데이')} <b>D-${dd.left}</b>`);
  return out;
}
function pgBuild() {
  let card = document.getElementById('pgCard'); if (card) return card;
  const home = document.getElementById('homeCard'); if (!home) return null;
  const stage = document.getElementById('rmStage'); if (stage) { stage.classList.add('t5-gone'); delete stage.dataset.page; }   // 편입 단계 카드는 화면에서 뺌
  card = document.createElement('section'); card.className = 'card pg-card'; card.id = 'pgCard';
  card.innerHTML = '<h2>📈 지금 진도 상황</h2><div id="pgRows"></div><div class="pg-chips" id="pgChips"></div><div class="pg-plan" id="pgPlan" hidden></div>';
  home.after(card);
  const plan = card.querySelector('#pgPlan');
  ['goalCard', 'ddayCard'].forEach(x => { const e = document.getElementById(x); if (e) { delete e.dataset.page; e.style.marginTop = '10px'; plan.appendChild(e); } });
  return card;
}
function pgPlanToggle(open) {
  const card = pgBuild(); if (!card) return;
  const plan = card.querySelector('#pgPlan'), on = open == null ? plan.hidden : open;
  plan.hidden = !on; localStorage.setItem('yp-pg', JSON.stringify({ open: on }));
  const b = card.querySelector('#pgPlanBtn'); if (b) { b.setAttribute('aria-expanded', on); b.textContent = on ? '디데이 계획 ▴' : '디데이 계획 ›'; }
}
function pgShowPlan() { pgPlanToggle(true); setTimeout(() => { const c = document.getElementById('pgCard'); if (c) c.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 120); }
function renderPgCard(d) {
  const card = pgBuild(); if (!card) return;
  const rows = pgRows();
  card.querySelector('#pgRows').innerHTML = rows.map(r => `<${r.go ? 'button type="button" data-pgo="' + r.go + '"' : 'div'} class="pg-row"><span class="pg-l"><b>${r.ic} ${esc(r.nm)}</b><i>${esc(r.sub)}${r.go ? '' : ` · ${r.p}%`}</i></span><span class="pg-bar" role="progressbar" aria-valuenow="${r.p}" aria-valuemin="0" aria-valuemax="100" aria-label="${esc(r.nm)}"><u style="width:${Math.max(r.p, r.p > 0 ? 3 : 0)}%;background:${r.color}"></u></span></${r.go ? 'button' : 'div'}>`).join('');
  card.querySelectorAll('[data-pgo]').forEach(b => b.onclick = () => { const [pg, sub] = b.dataset.pgo.split('|'); t5SetSub(pg, sub); location.hash = '#' + pg; });
  const ch = pgChips(d), open = !!pgGet().open;
  card.querySelector('#pgChips').innerHTML = ch.map(x => `<span>${x}</span>`).join('') + `<button type="button" class="pg-btn" id="pgPlanBtn" aria-expanded="${open}">${open ? '디데이 계획 ▴' : '디데이 계획 ›'}</button>`;
  card.querySelector('#pgPlan').hidden = !open;
  card.querySelector('#pgPlanBtn').onclick = () => pgPlanToggle();
}
if (typeof render === 'function') {
  const pgRender0 = render;
  render = function (d) { const r = pgRender0.apply(this, arguments); try { renderPgCard(d); } catch (e) { console.error(e); } return r; };
}
