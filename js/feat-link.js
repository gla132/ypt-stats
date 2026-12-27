// 🔗 연동 빈 곳 잇기 (2026-12-27 Yoon 고름). feat-auto.js 뒤에서 읽음 — 한 일은 홈 '🔗 저절로 된 일'에 보이고 거기서 되돌림
//  1 문법 단원 통과(학습기 U1~U20) → 김영편입 문법이론 교재의 같은 Chapter 진도
//  5 편입 기출 체크표에 적은 점수 → 모의고사 점수 그래프(yp-scores, id 'past:학교|연도')
//  7 틀린 수학 공식·유형 → 할 일 › 수학 '💡 추천'
// 손으로 한 기록은 덮지 않음: 교재는 아직 안 한 단원만 더하고, 점수는 이 파일이 만든 줄만 고침
// 저장: yp-auto-st.gram(이미 본 통과 단원) · yp-auto-st.past{체크표 칸: '점수/만점'}

// ---- 1) 문법 단원 → 교재 Chapter
function lkGramBook() {
  const B = books(), b = B.find(x => x.toc === 'kim-grammar') || B.find(x => x.name === BOOK_TOC['kim-grammar'].name);
  return { B, b };
}
function lkGram(d, L, S) {
  const end = d.period.end, now = auPassed('gq2-state').filter(id => /^U\d+$/.test(id));
  if (!S.gram) { S.gram = now; return false; }   // 처음엔 지금 상태만 기억
  const fresh = now.filter(id => !S.gram.includes(id)); if (!fresh.length) return false;
  S.gram = S.gram.concat(fresh);
  const { B, b } = lkGramBook(), T = b && tocOf(b); if (!T) return false;
  let ch = false;
  fresh.forEach(id => {
    const n = +id.slice(1), M = bkMarked(b), pre = `Ch${n} `;
    const U = T.map((it, i) => it[1].startsWith(pre) && i < b.total && !M.has(i + 1) ? i + 1 : 0).filter(Boolean);
    if (!U.length) return;   // U0(문장성분)이거나 이미 손으로 다 체크한 Chapter
    U.forEach(u => M.add(u)); bkSetMarks(b, M);
    b.log = (b.log || []).concat({ date: end, n: U.length, lid: null, u: U }).slice(-80); ch = true;
    auAdd(L, end, 'gram', `${b.name} ${T[U[0] - 1][1].split(' · ')[0]} ${U.length}개 단원 체크`, `문법 ${id} 통과`, { id: b.id, u: U, day: end });
  });
  if (ch) saveBooks(B);
  return ch;
}
AU_UNDO.gram = x => {
  const B = books(), b = B.find(z => z.id === x.u.id); if (!b) return;
  const M = bkMarked(b); x.u.u.forEach(u => M.delete(u)); bkSetMarks(b, M);
  const i = (b.log || []).findIndex(l => l.date === x.u.day && String(l.u) === String(x.u.u));
  if (i >= 0) b.log.splice(i, 1);
  saveBooks(B);
};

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
AU_MORE.push(lkGram, lkPast);
Object.assign(AU_KIND, { gram: '📘', score: '📈' });

// ---- 7) 틀린 수학 → 추천
function lkMathRows() {
  let X = {}; try { X = JSON.parse(localStorage.getItem('tfx-v1')) || {}; } catch {}
  const open = (X.notes || []).filter(n => n && !n.done && !n.del), due = open.filter(n => !(n.next > Date.now())).length;
  // 예전 공식 노트(tfq-v1)의 오답은 학습기에 오답 화면이 아직 있을 때만
  let q = 0; if (typeof mnNotes !== 'function') try { q = ((JSON.parse(localStorage.getItem('tfq-v1')) || {}).wrong || []).length; } catch {}
  const go = () => { t5Math(); setTimeout(() => mnGo('wrong'), 150); };
  const out = [];
  if (q) out.push({ part: 'math', title: `틀린 공식 ${q}개 다시 풀기`, why: '공식 노트 오답', go });
  if (due) out.push({ part: 'math', title: `수학 오답 ${due}개 다시 보기`, why: `유형 오답노트 ${open.length}개 중 오늘 볼 것`, go });
  return out;
}
