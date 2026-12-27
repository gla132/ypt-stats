// 📚 어휘 학습 → 교재 성취도 자동 연동
// - 단어장 챕터의 단어를 이번 회독에 모두 넘기면(아는·모르는 어느 쪽이든) 그 교재의 같은 번호 단원이 저절로 체크됨
// - 교재를 다 끝낸 뒤 다시 한 챕터를 다 넘기면 다음 회독이 저절로 시작됨
// - MD33000 접두어 = 교재 'MD VOCA 33000'(1~45강), MD 수능 = 'MD VOCA 수능'. 나머지 단어장은 처음 한 챕터를 끝낼 때 교재가 생김
// - 숙어·어휘 카드(복습 일정)와 '독해 담은 단어'는 교재가 아니라 뺌
// - 그날 '단어 테스트' 범위의 단어를 모두 넘기면 오늘 할 일의 테스트가 아는 비율(%)로 저절로 체크됨
// - 넘긴 결과는 📒 퀴즈 기록 › 영어 '📚 어휘 학습'에 챕터별 아는 비율로 (약한 챕터부터)
// - 저장: yp-voc-log {날짜:{단어장id:{'단어|뜻':[아는1|모름0, 챕터]}}} 60일 · yp-voc-seen {단어장id:{r:회독,k:{'단어|뜻':1}}} · yp-voc-bk {made:[만든 교재 toc], filled: 예전 기록 반영함}
const VB_LINK = { 'MD33000 접두어': 'md-33000', 'MD 수능': 'md-suneung', 'MD33000 빈출어': 'vc-freq', 'VOCABIBLE 4.0': 'vc-voca', 'V101': 'vc-v101', '독해 파트별 어휘': 'vc-read', '독해 교재 단어': 'vc-rdbk' };
(() => {
  const add = (k, name, by, items) => { BOOK_TOC[k] = { name, by, sub: '단어', unit: '장', items, note: '어휘 학습 단어장과 같은 챕터예요. 챕터를 다 넘기면 저절로 체크돼요.' }; };
  const nums = n => [...Array(n)].map((_, i) => [`${i + 1}챕터`, '']);
  add('vc-freq', 'MD33000 빈출어', '어휘 학습', nums(45));
  add('vc-voca', '보카바이블', '어휘 학습', nums(39));
  add('vc-v101', 'V101', '어휘 학습', [['1챕터', ''], ['20챕터', '']]);
  add('vc-read', '독해 파트별 어휘', '어휘 학습', nums(18));
  add('vc-rdbk', '독해 교재 단어', '어휘 학습', [['제목·주제', ''], ['목적·어조', ''], ['내용 일치', ''], ['내용 추론·빈칸', ''], ['추가자료', '']]);
})();
if (typeof BK_NAMES === 'object') { BK_NAMES['yp-voc-seen'] = '어휘 학습'; BK_NAMES['yp-voc-bk'] = '어휘 학습'; BK_NAMES['yp-voc-log'] = '어휘 학습'; }

let vbDirty = false;
const vbDay = () => (typeof data !== 'undefined' && data && data.period && data.period.end) || (d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`)(new Date(Date.now() - 5 * 3600e3));
const vbSet = id => VB_LINK[id] && (vcBase || []).find(s => s.id === id);

// 연동할 교재. 없으면 만들되, 사용자가 지운 교재는 다시 만들지 않음
function vbBook(set, make) {
  const toc = VB_LINK[set.id], B = books(), name = BOOK_TOC[toc] && BOOK_TOC[toc].name;
  const b = B.find(x => x.toc === toc) || B.find(x => x.name === name && x.total === set.ch.length);
  if (b || !make) return b;
  const S = xGet('yp-voc-bk', {}), made = S.made || [];
  if (made.includes(toc) || xGet('yp-books-seed', []).includes(toc)) return null;
  const start = vbDay(), total = set.ch.length, due = addDays(start, Math.max(7, total));
  const n = { id: xUid(), name, sub: '단어', unit: BOOK_TOC[toc].unit, total, done: 0, due, rev: true, round: 1, rounds: [], start, log: [], plan: { from: start, done: 0, due }, toc };
  B.push(n); saveBooks(B);
  xSet('yp-voc-bk', Object.assign(S, { made: made.concat(toc) }));
  return n;
}
// 지금 모으는 회독: 교재를 다 끝냈으면 다음 회독
const vbRound = b => !b ? 1 : (b.round || 1) + (b.done >= b.total ? 1 : 0);
const vbChapterDone = (ch, k) => ch.w.every(w => k[w[2] || vcKey(w)]);

// ---- 그날 넘긴 결과 (테스트 자동 체크·퀴즈 기록)
function vbLog(c, ok) {
  const L = xGet('yp-voc-log', {}), day = vbDay(), D = L[day] = L[day] || {}, m = D[c.s] = D[c.s] || {};
  const prev = m[c.k] || null;
  m[c.k] = [ok ? 1 : 0, c.n];
  const lim = addDays(day, -60); Object.keys(L).forEach(k => { if (k < lim) delete L[k]; });
  xSet('yp-voc-log', L);
  return { day, prev };
}
// 오늘 할 일의 '단어 테스트': 범위의 단어를 오늘 다 넘겼으면 아는 비율로 체크
function vbTests(set) {
  if (typeof data === 'undefined' || !data || !data.period || typeof todayItems !== 'function') return [];
  const b = vbBook(set); if (!b) return [];
  const m = (xGet('yp-voc-log', {})[vbDay()] || {})[set.id] || {}, out = [];
  todayItems(data).filter(it => it.src === 'test' && it.bid === b.id && !it.done).forEach(it => {
    const words = set.ch.slice(it.ta - 1, it.tb).flatMap(ch => ch.w.map(w => w[2] || vcKey(w)));
    if (!words.length || !words.every(k => m[k])) return;
    // 0·1은 '점수 없음'과 헷갈리므로 2%부터
    testSave(data, it, Math.max(2, Math.round(words.filter(k => m[k][0]).length / words.length * 100)));
    out.push(it); vbDirty = true;
  });
  return out;
}

// 카드 하나를 넘길 때마다. 돌려주는 값은 되돌리기용
function vbSeen(c, ok) {
  const set = vbSet(c.s); if (!set) return null;
  const log = vbLog(c, ok);
  let b = vbBook(set);
  const seen = xGet('yp-voc-seen', {}), r = vbRound(b);
  const m = seen[c.s] && seen[c.s].r === r ? seen[c.s] : (seen[c.s] = { r, k: {} });
  const h = { s: c.s, k: c.k, added: !m.k[c.k], units: [], id: '', prev: null, log, tests: [] };
  m.k[c.k] = 1; xSet('yp-voc-seen', seen);
  set.ch.forEach((ch, i) => {
    if (!ch.w.some(w => (w[2] || vcKey(w)) === c.k) || !vbChapterDone(ch, m.k)) return;
    b = vbBook(set, true); if (!b || i + 1 > b.total) return;
    const day = vbDay();
    if (b.done >= b.total) {   // 다음 회독 시작
      const B = books(), x = B.find(y => y.id === b.id);
      h.prev = JSON.parse(JSON.stringify(x)); bkStartRound(x, day); saveBooks(B); b = x;
    }
    if (bkMarked(b).has(i + 1)) return;
    bkMark(b.id, i + 1, true, day); h.id = b.id; h.units.push(i + 1); vbDirty = true;
    b = vbBook(set);
  });
  h.tests = vbTests(set);
  return h;
}
function vbUndo(h) {
  if (!h) return;
  if (h.log) {
    const L = xGet('yp-voc-log', {}), m = L[h.log.day] && L[h.log.day][h.s];
    if (m) { if (h.log.prev) m[h.k] = h.log.prev; else delete m[h.k]; xSet('yp-voc-log', L); }
  }
  if (h.tests && h.tests.length && typeof data !== 'undefined' && data) { h.tests.forEach(it => testUndo(data, it)); vbDirty = true; }
  if (h.added) { const seen = xGet('yp-voc-seen', {}); if (seen[h.s]) { delete seen[h.s].k[h.k]; xSet('yp-voc-seen', seen); } }
  h.units.forEach(u => bkMark(h.id, u, false, vbDay()));
  if (h.prev) saveBooks(books().map(x => x.id === h.prev.id ? h.prev : x));
  if (h.units.length || h.prev) vbDirty = true;
}

// 학습 기록(yp-voc-st)에 이미 있는데 교재·퀴즈 기록에 안 든 것을 저절로 맞춤 (앱을 열 때·학습을 닫을 때마다, 여러 번 해도 같은 결과)
// - 퀴즈 기록: 아는·모르는 표시는 있는데 yp-voc-log에 없는 단어를 넣음. 날짜는 단어 통계(yp-voc-n)의 마지막 날, 없으면 오늘
// - 교재: 1회독 중이고 아직 안 끝난 교재만, 단어를 다 넘긴 챕터를 체크로 맞춤(체크를 지우지는 않음). 오늘 분량으로는 세지 않음 → 다음 할 일 제안이 그 뒤 챕터부터 나옴
function vbSync() {
  if (!vcBase || typeof vcSt !== 'object') return;
  const today = vbDay(), lim = addDays(today, -60);
  const L = xGet('yp-voc-log', {}), N = (xGet('yp-voc-n', {}) || {}).w || {}, seen = xGet('yp-voc-seen', {});
  let logChanged = false, seenChanged = false;
  Object.keys(VB_LINK).forEach(id => {
    const set = vbSet(id), st = vcSt[id]; if (!set || !st || !Object.keys(st).length) return;
    // 1) 퀴즈 기록 채우기. 날짜 모르는 옛 표시는 단어장마다 딱 한 번만 '오늘'로 넣음(60일 지나 로그에서 지워진 단어를 또 넣지 않게)
    const BK = xGet('yp-voc-bk', {}), first = !(BK.logFilled || []).includes(id);
    const have = new Set(); Object.keys(L).forEach(day => { if (L[day][id]) Object.keys(L[day][id]).forEach(k => have.add(k)); });
    set.ch.forEach(ch => ch.w.forEach(w => {
      const k = w[2] || vcKey(w), v = st[k]; if (!v || have.has(k)) return;
      const d = N[id] && N[id][k] && N[id][k][4], dated = d && d >= lim && d <= today; if (!dated && !first) return;
      const day = dated ? d : today;
      ((L[day] = L[day] || {})[id] = L[day][id] || {})[k] = [v === 'k' ? 1 : 0, ch.n]; logChanged = true;
    }));
    if (first) xSet('yp-voc-bk', Object.assign(xGet('yp-voc-bk', {}), { logFilled: (BK.logFilled || []).concat(id) }));
    // 2) 교재 체크 맞추기
    let b = vbBook(set);
    if (b && ((b.round || 1) > 1 || b.done >= b.total)) return;   // 몇 회독째인지 모르는 예전 기록은 건드리지 않음
    if (!seen[id] || seen[id].r !== 1) { if (seen[id]) return; seen[id] = { r: 1, k: {} }; }
    Object.keys(st).forEach(k => { if (!seen[id].k[k]) { seen[id].k[k] = 1; seenChanged = true; } });
    const full = set.ch.map((ch, i) => vbChapterDone(ch, st) ? i + 1 : 0).filter(Boolean); if (!full.length) return;
    b = vbBook(set, true); if (!b) return;
    const B = books(), x = B.find(y => y.id === b.id), M = bkMarked(x), miss = full.filter(u => u <= x.total && !M.has(u)); if (!miss.length) return;
    miss.forEach(u => M.add(u)); bkSetMarks(x, M); saveBooks(B); vbDirty = true;
  });
  if (logChanged) { Object.keys(L).forEach(k => { if (k < lim) delete L[k]; }); xSet('yp-voc-log', L); }
  if (seenChanged) xSet('yp-voc-seen', seen);
  if (logChanged || seenChanged) xSet('yp-voc-bk', Object.assign(xGet('yp-voc-bk', {}), { filled: 1 }));
  if (logChanged) vbDirty = true;
}
function vbRefresh() {
  if (typeof renderLearnStats === 'function') renderLearnStats();
  if (!vbDirty) return;
  vbDirty = false;
  if (typeof data !== 'undefined' && data && typeof render === 'function') render(data);
}

if (typeof vcMove === 'function') {
  const vbMove0 = vcMove;
  vcMove = function (dir, speed) {
    const before = vcS && vcS.i < vcS.keys.length ? vcS.m.get(vcS.keys[vcS.i]) : null, n = vcS ? vcS.hist.length : 0;
    vbMove0.apply(this, arguments);
    if (!before || !vcS || vcS.hist.length <= n) return;
    try { vcS.hist[vcS.hist.length - 1].vb = vbSeen(before, dir === 1); vcSave(); } catch (e) { console.error(e); }
  };
  const vbUndo0 = vcUndo;
  vcUndo = function () {
    const h = vcS && vcS.hist[vcS.hist.length - 1];
    vbUndo0.apply(this, arguments);
    try { if (h) vbUndo(h.vb); } catch (e) { console.error(e); }
  };
  const vbClose0 = vcClose;
  vcClose = function () { vbClose0.apply(this, arguments); vcAfterPaint(() => { try { vbSync(); vbRefresh(); } catch (e) { console.error(e); } }); };
  const vbLoaded0 = vcMarkQuiz;   // 단어장을 다 읽은 뒤 불림
  vcMarkQuiz = function () { vbLoaded0.apply(this, arguments); try { vbSync(); vbRefresh(); } catch (e) { console.error(e); } };
}

// ---- 📒 퀴즈 기록 › 영어: 어휘 학습 (하루·단어장·챕터 = 한 회차, 점수 = 아는 단어 수)
const vbShort = id => id === 'VOCABIBLE 4.0' ? '보카바이블' : id === '독해 파트별 어휘' ? '독해 어휘' : id === '독해 교재 단어' ? '독해 교재' : id.replace(/^MD33000 /, '');
function vbAtt() {
  const att = [];
  Object.entries(xGet('yp-voc-log', {})).forEach(([day, D]) => Object.entries(D).forEach(([set, m]) => {
    const by = {};
    Object.values(m).forEach(([ok, n]) => { const x = by[n] = by[n] || [0, 0]; x[0] += ok; x[1]++; });
    Object.entries(by).forEach(([n, [score, total]]) => att.push({ ts: Date.parse(`${day}T12:00:00`), unit: `${set}#${n}`, unitName: `${vbShort(set)} ${n}챕터`, mode: 'test', score, total }));
  }));
  return att;
}
function vbStats() {
  const att = vbAtt(), last = {};
  att.slice().sort((a, b) => a.ts - b.ts).forEach(a => { last[a.unit] = a; });   // 통과 = 마지막으로 본 날 아는 비율 80% 이상
  const progress = Object.fromEntries(Object.values(last).map(a => [a.unit, { passed: a.score / a.total >= .8 }]));
  const wrong = Object.keys(VB_LINK).reduce((n, id) => n + Object.values(vcSt[id] || {}).filter(v => v === 'l').length, 0);
  return { att, state: { progress }, wrong };
}
addEventListener('DOMContentLoaded', () => {
  if (typeof LEARN_SRC === 'undefined') return;
  LEARN_SRC.en.list.push({ id: 'voc', name: '📚 어휘 학습', open: '#study', wrongBtn: false, top: 8, load: vbStats,
    units: () => {   // 약한 챕터부터
      const sum = {};
      vbAtt().forEach(a => { const x = sum[a.unit] = sum[a.unit] || { id: a.unit, name: a.unitName, freq: 1, s: 0, t: 0 }; x.s += a.score; x.t += a.total; });
      return Object.values(sum).sort((a, b) => a.s / a.t - b.s / b.t);
    } });
});
addEventListener('load', () => { try { vbSync(); vbRefresh(); } catch (e) { console.error(e); } });
