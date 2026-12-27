// 12-27 편입 탭 없앰(A안): 홈 '📈 지금 진도 상황' 카드 — 책·기출 진도 막대 + 목표 %·디데이 칩,
// '디데이 계획 ›'을 누르면 목표·도전과제 카드와 디데이 플래너(예전 편입 탭에 있던 것)가 카드 안에서 열림.
// 진도는 새로 적는 게 아니라 이미 있는 교재 진도(yp-books)·기출 체크표(yp-rm-past)에서 읽기만 함. 저장: yp-pg {open}
const pgGet = () => { try { return JSON.parse(localStorage.getItem('yp-pg')) || {}; } catch { return {}; } };
// 앱 어휘 학습(feat-vocab.js)의 아는 단어 수: yp-voc-st {세트id:{'단어|뜻':'k'|'l'}}에서 'k'만 셈. 전체 수는 단어장(vcBase)이 불러와졌을 때만
function pgVocKnown() {
  let st = {}; try { st = JSON.parse(localStorage.getItem('yp-voc-st')) || {}; } catch { st = {}; }
  let n = 0, t = 0; const base = typeof vcBase !== 'undefined' && Array.isArray(vcBase) ? vcBase : null;
  Object.keys(st).forEach(id => { n += Object.values(st[id] || {}).filter(v => v === 'k').length; });
  if (base && typeof vcCount === 'function') t = base.reduce((a, x) => a + vcCount(x), 0);
  return { n, t };
}
function pgRows() {
  const B = (typeof books === 'function' ? books() : []), R = typeof rmGet === 'function' ? rmGet() : { schools: [], target: 2028 };
  const pct = (done, total) => total ? Math.round(done / total * 100) : 0;
  const one = (ic, nm, key, color) => {
    const b = typeof rmBook === 'function' ? rmBook(B, key) : null; if (!b) return null;
    return { ic, nm, sub: `${b.done}/${b.total}${(b.round || 1) > 1 ? ` · ${b.round}회독` : ''}`, p: pct(b.done, b.total), color };
  };
  const rows = [one('🇬🇧', '문법 이론', 'kim-grammar', subjectColor('문법')), one('📖', '30 CODE 구문독해', 'kim-code30', subjectColor('독해')), one('🔤', '어휘 MD33000', 'md-33000', subjectColor('단어'))];
  // 12-27 학습기 합치기: 학습기 목차의 분야별 성취도(gq2-catpct, 학습기가 목차를 그릴 때 저장)를 같은 줄에 붙임. 논리는 교재가 없어 따로 한 줄
  let cp = null; try { cp = (JSON.parse(localStorage.getItem('gq2-catpct')) || {}).p || null; } catch { cp = null; }
  if (cp) {
    const tag = (r, c) => { if (r && cp[c] != null) r.sub += ` · 퀴즈 성취 ${cp[c]}%`; };
    tag(rows[0], '문법'); tag(rows[1], '독해'); tag(rows[2], '어휘·숙어');
    // 12-28 어휘 합치기: 앱 어휘 학습에서 '알아요'로 한 단어 수(yp-voc-st, 읽기만)를 같은 줄에 붙임. 글자 수 때문에 % 는 안 붙임
    const kn = pgVocKnown(); if (kn.n) rows[2].sub += ` · 아는 ${kn.n.toLocaleString()}단어`;
    if (cp['논리'] != null) rows.splice(2, 0, { ic: '🧩', nm: '논리 퀴즈', sub: `퀴즈 성취 ${cp['논리']}%`, p: cp['논리'], color: '#e0902b', go: 'study|en' });
  }
  const jh = B.filter(b => /^jh-/.test(b.toc || ''));
  if (jh.length) { const d = jh.reduce((a, b) => a + b.done, 0), t = jh.reduce((a, b) => a + b.total, 0); rows.push({ ic: '➗', nm: '수학 THE 개념', sub: `${d}/${t}`, p: pct(d, t), color: subjectColor('수학') }); }
  const P = typeof xGet === 'function' ? xGet('yp-rm-past', {}) : {}, mine = (R.schools || []).map(s => typeof rmSchool === 'function' ? rmSchool(s) : null).filter(Boolean);
  if (mine.length) { const n = Object.keys(P).filter(k => mine.some(s => k.startsWith(s.id + '|'))).length, t = mine.length * 5; rows.push({ ic: '📄', nm: '기출 체크', sub: `${n}/${t}칸`, p: pct(n, t), color: '#a855f7' }); }
  else rows.push({ ic: '📄', nm: '기출 체크', sub: '학습 › 기출에서 학교 고르기', p: 0, color: '#a855f7', go: 'study|past' });
  return rows.filter(Boolean);
}
// 12-28 시기 안내: ① 상반기/하반기 영어 비중(김영편입 학습가이드) ② 정병권 101→401 단계를 앱 5단계·영어 진도표와 연결
// 앱 단계(이론·유형·심화·기출·실전)와 정병권 번호(101·201·301·401·D-시리즈)를 나란히 놓고, 각 단계에 걸린 교재의 진도 %를 보여 줌. 새로 적는 건 없음.
const PG_JBK = [['theory', '101', '기초', ['kim-grammar', 'kim-code30']], ['type', '201', '기본', ['kim-gram-g1', 'kim-read-g1']], ['deep', '301', '심화', ['kim-gram-g2', 'kim-read-g2']], ['past', '401', '실전', null], ['final', 'D', '파이널', null]];
function pgGuideHtml(d) {
  if (typeof rmGet !== 'function' || typeof rmStages !== 'function') return null;
  const R = rmGet(), T = R.target, y = T - 1, end = d.period.end, S = rmStages(T), cur = rmStageNow(T, end), B = typeof books === 'function' ? books() : [];
  const half = end < `${y}-07-01` ? '상반기' : '하반기', up = half === '상반기' ? '어휘·문법' : '독해·논리';
  const pctOf = keys => { if (!keys) return null; let dn = 0, tt = 0; keys.forEach(k => { const b = rmBook(B, k); if (b) { dn += b.done; tt += b.total; } }); return tt ? Math.round(dn / tt * 100) : null; };
  const P = xGet('yp-rm-past', {}), mine = (R.schools || []).map(rmSchool).filter(Boolean);
  const pastP = mine.length ? Math.round(Object.keys(P).filter(k => mine.some(s => k.startsWith(s.id + '|'))).length / (mine.length * 5) * 100) : null;
  const md = x => `${+x.slice(5, 7)}/${+x.slice(8, 10)}`;
  const pills = PG_JBK.map(([k, no, nm, keys]) => { const st = S.find(z => z.k === k), p = k === 'past' ? pastP : pctOf(keys), on = k === cur.k;
    return `<li class="${on ? 'on' : end > st.to ? 'past' : ''}"><b>${no} ${nm}</b><span>${md(st.from)}~${md(st.to)}</span><i>${on ? '지금' : p == null ? '' : p + '%'}</i></li>`; }).join('');
  const cj = PG_JBK.find(x => x[0] === cur.k), nx = PG_JBK[PG_JBK.findIndex(x => x[0] === cur.k) + 1];
  const exam = `${y}-12-18`, dd = [100, 70, 40, 10].map(n => { const x = new Date(Date.parse(exam) - n * 86400e3).toISOString().slice(0, 10); return `D-${n} ${md(x)}`; }).join(' · ');
  return `<summary><span>🗓 ${half} · <b>${up}</b> 더 두껍게 · 정병권 <b>${cj[1]} ${cj[2]}</b></span></summary>
    <div class="pg-g1"><b>${half}엔 ${up}↑</b> ${half === '상반기' ? '(하반기엔 독해·논리↑)' : '(상반기엔 어휘·문법↑)'} · 어휘는 시험 직전까지 매일 · 출제 비중은 독해 > 논리 > 문법·어휘 <small>김영편입 영어 학습가이드</small></div>
    <div class="pg-g2"><b>정병권 영어 101→401</b> (김영편입 LOGIC-TREE 문법·독해·논리 같은 번호 체계)</div>
    <ol class="pg-jb">${pills}</ol>
    <div class="pg-g1">지금 '${cur.name}' 단계 = 정병권 ${cj[1]} ${cj[2]}${nx ? ` → 다음 ${nx[1]} ${nx[2]}(${md(S.find(z => z.k === nx[0]).from)}~)` : ''}. 오른쪽 %는 진도표에 있는 교재 진도(101=문법 이론·30 CODE, 201=기출 1단계, 301=기출 2단계, 401=기출 체크표).</div>
    <div class="pg-g1">파이널 D-시리즈(각 40일)는 시험을 ${md(exam)}쯤으로 보면 ${dd}. <small>시험일은 가정이에요</small></div>`;
}
function pgChips(d) {
  const keys = document.getElementById('keys-goals'), out = [];
  if (keys) { const v = [...keys.querySelectorAll('.v')].map(x => x.textContent.trim()), l = [...keys.querySelectorAll('.k')].map(x => x.textContent.trim());
    const g = l.map((t, i) => /디데이|^오늘/.test(t) ? '' : `${esc(t)} <b>${esc(v[i] || '-')}</b>`).filter(Boolean).slice(0, 2); if (g.length) out.push(`🎯 ${g.join(' · ')}`); }
  const dd = d && (d.ddays || [])[0]; if (dd) out.push(`⏳ ${esc(dd.title || '디데이')} <b>D-${dd.left}</b>`);
  return out;
}
function pgBuild() {
  let card = document.getElementById('pgCard'); if (card) return card;
  const home = document.getElementById('homeCard'); if (!home) return null;
  const stage = document.getElementById('rmStage'); if (stage) { stage.classList.add('t5-gone'); delete stage.dataset.page; }   // 편입 단계 카드는 화면에서 뺌
  card = document.createElement('section'); card.className = 'card pg-card'; card.id = 'pgCard';
  card.innerHTML = '<h2>📈 지금 진도 상황</h2><div id="pgRows"></div><details class="pg-guide" id="pgGuide"></details><div class="pg-chips" id="pgChips"></div><div class="pg-plan" id="pgPlan" hidden></div>';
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
  try { const g = card.querySelector('#pgGuide'), h = pgGuideHtml(d); if (g && h) { const o = g.open; g.innerHTML = h; g.open = o; } } catch (e) { console.warn(e); }
  const ch = pgChips(d), open = !!pgGet().open;
  card.querySelector('#pgChips').innerHTML = ch.map(x => `<span>${x}</span>`).join('') + `<button type="button" class="pg-btn" id="pgPlanBtn" aria-expanded="${open}">${open ? '디데이 계획 ▴' : '디데이 계획 ›'}</button>`;
  card.querySelector('#pgPlan').hidden = !open;
  card.querySelector('#pgPlanBtn').onclick = () => pgPlanToggle();
}
if (typeof render === 'function') {
  const pgRender0 = render;
  render = function (d) { const r = pgRender0.apply(this, arguments); try { renderPgCard(d); } catch (e) { console.error(e); } return r; };
}
