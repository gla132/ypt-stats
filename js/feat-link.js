// 🔗 연동 빈 곳 잇기 (2026-12-27 Yoon 고름). feat-auto.js 뒤에서 읽음 — 한 일은 홈 '🔗 저절로 된 일'에 보이고 거기서 되돌림
//  1 문법 단원 통과(학습기 U1~U20) → 김영편입 문법이론 교재의 같은 Chapter 진도
//  3 수학 공식집 묶음 '외웠어요'(tfb-v1.done) → 오늘 수학 할 일 체크
//  4 한 Chapter에 해당하는 공식 묶음을 다 외우면 → 장황 THE 개념 교재의 그 Chapter 진도
//  5 편입 기출 체크표에 적은 점수 → 모의고사 점수 그래프(yp-scores, id 'past:학교|연도')
//  8 퀴즈를 끝까지 푼 만큼(통과 못 해도) → 오늘 그 단원 퀴즈 할 일 체크 + 문법은 교재 같은 Chapter 진도 (lkAttempt, 저장 yp-auto-st.attTs = 이미 본 풀이 시각)
//  7 틀린 수학 공식·유형 → 할 일 › 수학 '💡 추천'
//  9 영어 독해 R1~R7 단원 통과(학습기) → 30 CODE 구문독해 교재의 같은 Code 진도 (논리 L은 대응 교재가 없어 제외, R8은 자작 지문이라 제외)
// 10 오늘 공부가 목표 절반 미만(저녁 8시 뒤)이거나 요즘 슬럼프면 컨디션 칸에 '😫 힘들었나요?' 한 줄 (탭 한 번 = 😫 기록 → 가벼운 계획)
// 손으로 한 기록은 덮지 않음: 교재는 아직 안 한 단원만 더하고, 점수는 이 파일이 만든 줄만 고침
// 저장: yp-auto-st.gram(이미 본 통과 단원) · .math(이미 본 외운 묶음) · .mathCh(교재에 옮긴 Chapter) · .past{체크표 칸: '점수/만점'}

// ---- 1) 문법 단원 → 교재 Chapter
function lkGramBook() {
  const B = books(), b = B.find(x => x.toc === 'kim-grammar') || B.find(x => x.name === BOOK_TOC['kim-grammar'].name);
  return { B, b };
}
// 문법 단원 하나 → 교재의 같은 Chapter 아직 안 한 단원 체크 (통과·풀이 둘 다 씀). saveBooks는 부른 쪽에서
function lkGramMark(id, b, T, end, L, why) {
  const n = +id.slice(1), M = bkMarked(b), pre = `Ch${n} `;
  const U = T.map((it, i) => it[1].startsWith(pre) && i < b.total && !M.has(i + 1) ? i + 1 : 0).filter(Boolean);
  if (!U.length) return false;   // U0(문장성분)이거나 이미 손으로 다 체크한 Chapter
  U.forEach(u => M.add(u)); bkSetMarks(b, M);
  b.log = (b.log || []).concat({ date: end, n: U.length, lid: null, u: U }).slice(-80);
  auAdd(L, end, 'gram', `${b.name} ${T[U[0] - 1][1].split(' · ')[0]} ${U.length}개 단원 체크`, why, { id: b.id, u: U, day: end });
  return true;
}
function lkGram(d, L, S) {
  const end = d.period.end, now = auPassed('gq2-state').filter(id => /^U\d+$/.test(id));
  if (!S.gram) { S.gram = now; return false; }   // 처음엔 지금 상태만 기억
  const fresh = now.filter(id => !S.gram.includes(id)); if (!fresh.length) return false;
  S.gram = S.gram.concat(fresh);
  const { B, b } = lkGramBook(), T = b && tocOf(b); if (!T) return false;
  let ch = false;
  fresh.forEach(id => { if (lkGramMark(id, b, T, end, L, `문법 ${id} 통과`)) ch = true; });
  if (ch) saveBooks(B);
  return ch;
}
// 교재 진도 되돌리기 (문법·수학 같이)
AU_UNDO.gram = AU_UNDO.chap = x => {
  const B = books(), b = B.find(z => z.id === x.u.id); if (!b) return;
  const M = bkMarked(b); x.u.u.forEach(u => M.delete(u)); bkSetMarks(b, M);
  const i = (b.log || []).findIndex(l => l.date === x.u.day && String(l.u) === String(x.u.u));
  if (i >= 0) b.log.splice(i, 1);
  saveBooks(B);
};

// ---- 3·4) 수학 공식집 '외웠어요'
// 교재 Chapter(BOOK_TOC 키, 번호) ← 공식집 묶음 '권|번호' 전부
const LK_MATH = {
  'jh-diff': { 1: ['df|1', 'df|2'], 2: ['df|3'], 3: ['df|4'], 4: ['df|5'] },
  'jh-integ': { 1: ['in|1'], 2: ['in|2'], 3: ['in|3'], 4: ['in|4'], 5: ['in|5', 'in|6'] },
  'jh-series': { 1: ['mv|6'], 2: ['mv|7'] },
  'jh-linear': { 1: ['la|4', 'la|5'], 2: ['la|1', 'la|2', 'la|3'], 3: ['la|6', 'la|9'], 4: ['la|7'], 5: ['la|8'] },
  'jh-multi': { 1: ['mv|1', 'mv|2'], 2: ['mv|3'], 3: ['mv|4'], 4: ['mv|5'], 5: ['mv|5'], 6: ['mv|8', 'em|1', 'em|2'] },
  'jh-eng': { 1: ['em|3', 'em|4', 'em|5', 'em|6', 'em|7', 'em|8'], 2: ['em|9'], 3: ['em|10'] },
};
const lkDone = () => { try { return (JSON.parse(localStorage.getItem('tfb-v1')) || {}).done || {}; } catch { return {}; } };
let lkNames = null, lkNamesBusy = false;   // {'df|1': ['미분법', '역삼각함수와 쌍곡선함수']}
function lkLoadNames() {
  if (lkNames || lkNamesBusy) return; lkNamesBusy = true;
  fetch('mathquiz/ids.json').then(r => r.json()).then(o => {
    const N = {}; (o.books || []).forEach(([bk, book, groups]) => groups.forEach(g => { N[`${bk}|${g[0]}`] = [book, g[1]]; }));
    lkNames = N; if (data) render(data);
  }).catch(() => { lkNamesBusy = false; });
}
// 3) 새로 외운 묶음 → 오늘 할 일의 '공식' 줄 체크. 다른 묶음 이름이 적힌 줄은 안 건드림
function lkMathTodo(d, L, S) {
  const done = Object.keys(lkDone()), seen = S.math || [], fresh = done.filter(k => !seen.includes(k));
  if (!fresh.length) return false;
  if (!lkNames) { lkLoadNames(); return false; }
  S.math = seen.concat(fresh);
  const end = d.period.end, P = myPlan(), flat = t => String(t || '').replace(/\s/g, ''), all = Object.values(lkNames).map(x => flat(x[1]));
  let ch = false;
  fresh.forEach(k => {
    const nm = lkNames[k]; if (!nm) return;
    const mine = flat(nm[1]);
    const x = (P[end] || []).find(x => {
      const t = flat(x.title);
      if (x.done || !t.includes('공식') || hpPartOf({ sub: x.subject, title: x.title }) !== 'math') return false;
      if (t.includes(mine)) return true;
      const books = [...new Set(Object.values(lkNames).map(n => flat(n[0])))].filter(b => t.includes(b));
      return !all.some(n => t.includes(n)) && (!books.length || books.includes(flat(nm[0])));
    });
    if (!x) return;
    x.done = true; ch = true;
    auAdd(L, end, 'qzc', x.title, `공식 '${nm[1]}' 외움`, { day: end, title: x.title });
  });
  if (ch) savePlan(P);
  return ch;
}
// 4) Chapter의 묶음을 다 외웠으면 교재 진도. 교재가 아직 진도표에 없으면 생긴 뒤에 옮김
function lkMathBook(d, L, S) {
  const done = lkDone(), end = d.period.end, moved = S.mathCh || (S.mathCh = []);
  const B = books(); let ch = false;
  Object.entries(LK_MATH).forEach(([toc, chs]) => {
    const b = B.find(x => x.toc === toc), T = b && tocOf(b); if (!T) return;
    Object.entries(chs).forEach(([n, need]) => {
      const key = `${toc}|${n}`; if (moved.includes(key) || !need.every(k => done[k])) return;
      moved.push(key);
      const M = bkMarked(b), U = T.map((it, i) => it[1].startsWith(`Ch${n} `) && i < b.total && !M.has(i + 1) ? i + 1 : 0).filter(Boolean);
      if (!U.length) return;
      U.forEach(u => M.add(u)); bkSetMarks(b, M);
      b.log = (b.log || []).concat({ date: end, n: U.length, lid: null, u: U }).slice(-80); ch = true;
      auAdd(L, end, 'chap', `${b.name} ${T[U[0] - 1][1].split(' · ')[0]} ${U.length}개 체크`, '공식집 다 외움', { id: b.id, u: U, day: end });
    });
  });
  if (ch) saveBooks(B);
  return ch;
}
window.addEventListener('storage', e => { if (e.key === 'tfb-v1' && data) render(data); });

// ---- 5) 기출 점수 → 모의고사 그래프
// 같은 칸의 옛 알림 줄은 치움 (점수를 고칠 때마다 줄이 쌓이지 않게)
function lkForget(L, id) { for (let i = L.length - 1; i >= 0; i--) if (L[i].k === 'score' && L[i].u.id === id) L.splice(i, 1); }
function lkPast(d, L, S) {
  const P = xGet('yp-rm-past', {}), seen = S.past || (S.past = {}), end = d.period.end;
  let Sc = xGet('yp-scores', []), ch = false;
  Object.entries(P).forEach(([k, v]) => {
    if (!v || v.s == null || !(v.max > 0) || v.s > v.max || v.s < 0) return;
    const sig = `${v.s}/${v.max}`; if (seen[k] === sig) return;   // 그래프에서 지운 건 점수가 바뀌기 전엔 다시 안 넣음
    seen[k] = sig;
    const [sid, y] = k.split('|'), name = `${(rmSchool(sid) || {}).name || sid} ${y} 기출`, id = 'past:' + k, date = v.at || end;
    const old = Sc.find(s => s.id === id);
    if (old) Object.assign(old, { score: v.s, max: v.max, date });
    else if (Sc.some(s => s.date === date && s.score === v.s && s.max === v.max)) return;   // 같은 점수를 손으로 이미 넣음
    else Sc.push({ id, date, name, score: v.s, max: v.max });
    ch = true; lkForget(L, id); auAdd(L, end, 'score', `${name} ${v.s}/${v.max} → 모의고사 그래프`, '기출 체크표', { id });
  });
  Object.keys(seen).forEach(k => {   // 체크표에서 지우거나 점수를 비우면 그래프에서도 뺌
    if (P[k] && P[k].s != null) return;
    delete seen[k]; lkForget(L, 'past:' + k);
    if (Sc.some(s => s.id === 'past:' + k)) { Sc = Sc.filter(s => s.id !== 'past:' + k); ch = true; }
  });
  if (ch) xSet('yp-scores', Sc);
  return ch;
}
AU_UNDO.score = x => xSet('yp-scores', xGet('yp-scores', []).filter(s => s.id !== x.u.id));

// ---- 8) 퀴즈를 끝까지 푼 만큼 (통과 못 해도): 오늘 그 단원 퀴즈 줄 체크, 문법은 교재 Chapter 진도
function lkAttempt(d, L, S) {
  const end = d.period.end, all = (xGet('gq2-att', []) || []).filter(a => a && a.mode === 'test' && a.counted !== false && a.total > 0 && /^[ULR]\d+$/.test(a.unit || ''));
  const top = all.reduce((m, a) => Math.max(m, a.ts || 0), 0);
  if (S.attTs == null) { S.attTs = top || Date.now(); return false; }   // 처음엔 지금까지 푼 것만 기억 (예전 풀이로 할 일·교재를 건드리지 않음)
  const fresh = all.filter(a => a.ts > S.attTs); if (!fresh.length) return false;
  S.attTs = top;
  const P = myPlan(), { B, b } = lkGramBook(), T = b && tocOf(b); let ch = false, bch = false;
  [...new Set(fresh.map(a => a.unit))].forEach(id => {
    const Q = AU_QZ.find(x => x.ids.includes(id)); if (!Q) return;
    (P[end] || []).forEach(x => {
      if (x.done || !/퀴즈|학습기|세트/.test(x.title) || /TEST/i.test(x.title)) return;
      const nm = Q.nm(id);
      if (!(auHasUnit(x.title, id) || (nm && x.title.includes(nm) && x.title.includes(Q.cat)))) return;
      x.done = true; ch = true;
      auAdd(L, end, 'qzc', x.title, '퀴즈 풀이로 체크', { day: end, title: x.title });
    });
    if (T && /^U\d+$/.test(id) && lkGramMark(id, b, T, end, L, `문법 ${id} 풀이`)) bch = true;
  });
  if (ch) savePlan(P);
  if (bch) saveBooks(B);
  return ch || bch;
}
window.addEventListener('storage', e => { if (e.key === 'gq2-att' && data) render(data); });
// ---- 9) 독해 R1~R7 통과 → 30 CODE 진도 (교재 번호: Pre-Code 1~4 = 1~4번, Code n = 4+n번)
const LK_READ = { R1: [1, 4], R2: [12, 15], R3: [16, 19], R4: [20, 22], R5: [23, 25], R6: [26, 28], R7: [29, 34] };   // 학습기 R단원 '출처 주제'(30 CODE 08~11 …)
function lkRead(d, L, S) {
  const end = d.period.end, now = auPassed('gq2-state-cat-reading').filter(id => LK_READ[id]);
  if (!S.read) { S.read = now; return false; }
  const fresh = now.filter(id => !S.read.includes(id)); if (!fresh.length) return false;
  S.read = S.read.concat(fresh);
  const B = books(), b = B.find(x => x.toc === 'kim-code30'), T = b && tocOf(b); if (!b || !T) return false;
  const M = bkMarked(b); let ch = false;
  fresh.forEach(id => {
    const [a, z] = LK_READ[id], U = []; for (let i = a; i <= z; i++) if (i <= b.total && !M.has(i)) U.push(i);
    if (!U.length) return;
    U.forEach(u => M.add(u)); bkSetMarks(b, M);
    b.log = (b.log || []).concat({ date: end, n: U.length, lid: null, u: U }).slice(-80); ch = true;
    auAdd(L, end, 'chap', `${b.name} ${T[a - 1][0]}~${T[z - 1][0]} ${U.length}개 체크`, `독해 ${id} 통과`, { id: b.id, u: U, day: end });
  });
  if (ch) saveBooks(B);
  return ch;
}
AU_MORE.push(lkGram, lkMathTodo, lkMathBook, lkPast, lkAttempt, lkRead);
Object.assign(AU_KIND, { gram: '📘', chap: '📗', score: '📈' });

// ---- 7) 틀린 수학 → 추천
function lkMathRows() {
  const fresh = typeof mnNotes === 'function';   // 새 공식집(오답 = 유형 오답노트 하나)
  let X = {}; try { X = JSON.parse(localStorage.getItem('tfx-v1')) || {}; } catch {}
  const open = (X.notes || []).filter(n => n && !n.done && !n.del), due = fresh ? mnNotes().due : open.filter(n => !(n.next > Date.now())).length;
  let q = 0; if (!fresh) try { q = ((JSON.parse(localStorage.getItem('tfq-v1')) || {}).wrong || []).length; } catch {}
  const go = h => () => { t5Math(); setTimeout(() => mnGo(h), 150); };
  const out = [];
  if (q) out.push({ part: 'math', title: `틀린 공식 ${q}개 다시 풀기`, why: '공식 노트 오답', go: go('wrong') });
  if (due) out.push({ part: 'math', title: `수학 오답 ${due}개 다시 보기`, why: `유형 오답노트 ${open.length}개 중 오늘 볼 것`, go: go(fresh ? 'notes' : 'wrong') });
  return out;
}

// ---- 10) 힘든 날 제안: 컨디션을 아직 안 골랐고, 저녁 8시 뒤 목표 절반 미만이거나 요즘 계속 부진이면 한 줄 (쉬는 날·😫 고른 뒤·그날 닫은 뒤엔 안 보임)
function lkTired(d, box) {
  try {
    if (!box || box.querySelector('.lk-tired')) return;
    const end = d.period.end, cur = moods()[end] || {};
    if (cur.m || isRest(end) || SET.lkTiredNo === end || nowMin5() < 15 * 60) return;   // 5시 기준 15시간 뒤 = 저녁 8시
    const g = dayGoal(d, end), t = (d.wide || {})[end] || 0, slump = typeof slumpFor === 'function' && slumpFor(d);
    if (!g || !(t < g / 2 || slump)) return;
    const row = box.querySelector('.hc-mood') || box.querySelector('.mood'), at = row && (row.closest('.hc-row') || row);
    if (!at) return;
    at.insertAdjacentHTML('afterend', `<div class="lk-tired" style="display:flex;align-items:center;gap:8px;margin:6px 0;font-size:13px"><span style="flex:1">${slump ? '요즘 공부가 줄었어요.' : `오늘 ${hm(t)} 했고, 목표의 절반이 안 돼요.`} 힘든 하루였나요?</span><button type="button" class="lk-yes" style="font-size:13px;padding:6px 10px;border-radius:10px;border:1px solid var(--blue);background:var(--chipon);color:inherit;cursor:pointer">😫 힘들었어요</button><button type="button" class="lk-no" aria-label="닫기" style="font-size:13px;padding:6px 10px;border:0;background:none;color:inherit;opacity:.6;cursor:pointer">✕</button></div>`);
    const w = at.nextElementSibling;
    w.querySelector('.lk-yes').onclick = () => { const M = moods(), c = M[end] || {}; c.m = 1; M[end] = c; xSet('yp-mood', M); if (data) render(data); };
    w.querySelector('.lk-no').onclick = () => { saveSet({ lkTiredNo: end }); w.remove(); };
  } catch (e) { console.warn(e); }
}
