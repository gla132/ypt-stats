// 📒 퀴즈 기록: 영어·수학 퀴즈 통계 (A안 한 장 + B안의 단원 회차 펼치기·약점)
// - 화면: section#secLearnStats (지금은 통계 페이지 맨 아래, 앱 구조가 바뀌면 '기록' 탭으로 data-page만 옮기면 됨)
// - 새 학습기를 붙일 땐 LEARN_SRC 해당 과목에 한 줄 추가 (att = 풀이 기록 키, state = 진행 키, bank = 문항 파일, open = 여는 주소)
// - 저장 키 새로 만들지 않음: 퀴즈가 쓴 gq2-att / gq2-state 를 읽기만. 고른 과목만 SET 대신 yp-learn-subj 에 기억
const LEARN_SRC = {
  en: { name: '🔤 영어', list: [{ id: 'gq2', name: '✏️ 영어 퀴즈', att: 'gq2-att', state: 'gq2-state', bank: ['quiz/bank.js', 'quiz/bank2.js'], open: '#quiz',
    units: () => (window.BANK || []).map(u => ({ id: u.id, name: u.name, freq: (window.FREQ || {})[u.id] || (typeof QZ_GICHUL !== 'undefined' && QZ_GICHUL[u.id] ? QZ_GICHUL[u.id][1] : 1) })), qinfo: qid => lsQinfo(qid) }] },
  ma: { name: '📐 수학', list: [{ id: 'mq', name: '📐 미분학 공식 카드 (예전 퀴즈)', past: true, att: 'mq-att', state: 'mq-state',
    units: () => (typeof MQ_UNITS === 'undefined' ? [] : MQ_UNITS.map(u => ({ id: u.id, name: u.name, freq: 1 }))),
    qinfo: qid => { const m = /^(M\d+)-(\d+)$/.exec(qid || ''), u = m && typeof MQ_UNITS !== 'undefined' && MQ_UNITS.find(x => x.id === m[1]), c = u && u.c[+m[2]]; return c ? { t: c[0] } : null; } }] },
};
const LS_DAYS = 14;
// 과목 칸(영어 학습기 도서의 cat): 도서 id → 칸. quiz/catmap.json(동기화 때 자동으로 만듦)을 받아 새 도서도 맞춤, 못 받으면 아래 표
const LS_CATS = ['문법', '논리', '독해', '어휘·숙어'];
let lsCatMap = { kimyoung: '문법', gichul1: '문법', 'idiom-pyeonip': '어휘·숙어', 'idiom-md-suneung': '어휘·숙어', 'idiom-md-33000': '어휘·숙어', 'idiom-vocabible': '어휘·숙어', 'cat-logic': '논리', 'cat-reading': '독해', 'cat-vocab': '어휘·숙어' };
fetch('quiz/catmap.json').then(r => r.ok ? r.json() : null).then(o => { if (o) { Object.entries(o).forEach(([k, v]) => { lsCatMap[k] = v[0]; }); renderLearnStats(); } }).catch(() => {});
const lsCatOf = a => lsCatMap[a.book] || (/^idiom/.test(a.book || '') ? '어휘·숙어' : '문법');
// 칸별 목표 정답률: 학습기 설정(gq2-goal)을 그대로 읽음. 판정도 학습기와 같은 규칙(최근 14일 모든 풀이, 10문항 이상일 때)
const LS_GOAL_DAYS = 14, LS_GOAL_MIN = 10;
function lsGoals() { const g = (lsRead('gq2-goal') || {}).g || {}; const o = {}; LS_CATS.forEach(c => { const v = +g[c]; o[c] = v >= 50 && v <= 100 ? v : 80; }); return o; }
function lsCatGoalRows() {
  const from = Date.now() - LS_GOAL_DAYS * 864e5, G = lsGoals(), acc = {};
  (lsRead('gq2-att') || []).forEach(a => { if (!a || a.ts < from || !a.total) return; const c = lsCatOf(Object.assign({ book: 'kimyoung' }, a.book ? a : {})); const x = acc[c] = acc[c] || [0, 0]; x[0] += a.score || 0; x[1] += a.total; });
  return LS_CATS.map(c => { const [r, t] = acc[c] || [0, 0], p = t ? Math.round(r / t * 100) : null; return { c, goal: G[c], p, t, under: t >= LS_GOAL_MIN && p < G[c] }; });
}
// 📗 수학 공식 노트(수학 학습기, feat-mathnote.js)를 수학 칸 맨 위에
LEARN_SRC.ma.list.unshift({ id: 'tfq', name: '📗 공식 노트 (예전 퀴즈)', past: true, load: lsTfq, units: () => MN_BOOKS_LS.map(([k, n]) => ({ id: k, name: n, freq: 1 })) });
// 수학 퀴즈는 12-27에 없앰: 예전 기록(tfq-v1)만 퀴즈 기록 모양으로 바꿔 읽음: 회차 = 학습기 '최근 풀이', 단원 = 권, 통과 = 권 공식을 다 풀어 보고 정답률 80% 이상
const MN_BOOKS_LS = [['df', '미분학'], ['in', '적분학'], ['sr', '급수'], ['la', '선형대수'], ['mv', '다변수미적분'], ['em', '공학수학']];
const MN_OLD_TOTAL = { df: 26, in: 31, sr: 17, la: 24, mv: 27, em: 23 };   // 퀴즈를 풀던 때의 권별 공식 수
function lsTfq() {
  const R = lsRead('tfq-v1') || {}, s = R.s || {}, nm = Object.fromEntries(MN_BOOKS_LS);
  const MODE_NM = { day: '📅 오늘 10개 복습', pair: '🔀 헷갈리는 짝' };   // 학습기 판 1797224341~ 새 풀이 방식(bk는 'all')
  const att = (R.log || []).filter(l => l && l.d).map(l => ({ ts: l.d, unit: MODE_NM[l.mode] ? l.mode : l.bk, unitName: MODE_NM[l.mode] || (l.bk === 'all' ? '전체 섞기' : nm[l.bk] || l.bk),
    mode: l.mode === 'wrong' ? 'wrong' : 'test', counted: l.mode !== 'flash', score: +l.ok || 0, total: +l.n || 0 })).filter(a => a.total);
  const progress = {};
  MN_BOOKS_LS.forEach(([k]) => {
    const mine = Object.keys(s).filter(id => id.slice(0, 2).toLowerCase() === k), c = mine.reduce((a, id) => a + (s[id].c || 0), 0), w = mine.reduce((a, id) => a + (s[id].w || 0), 0);
    progress[k] = { passed: mine.length >= MN_OLD_TOTAL[k] && c + w > 0 && c / (c + w) >= .8 };
  });
  const unitRate = {};   // 권별 정답률은 공식별 기록(s)으로: '전체' 섞어 푼 것도 권마다 나눠 셈
  MN_BOOKS_LS.forEach(([k]) => { let c = 0, w = 0; Object.keys(s).forEach(id => { if (id.slice(0, 2).toLowerCase() === k) { c += s[id].c || 0; w += s[id].w || 0; } }); if (c + w) unitRate[k] = Math.round(c / (c + w) * 100); });
  return { att, state: { progress }, wrong: (R.wrong || []).length, unitRate };
}
let lsOpenUnit = null;

function lsRead(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }
// 하루 = 새벽 5시 기준 (열품타와 같음)
function lsDay(ts) { const d = new Date(ts - 5 * 3600e3); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
function lsLoadBank(src) {   // 문항 유형·난이도를 알려고 퀴즈 문항 파일을 한 번만 불러옴 (window.BANK)
  if (window.BANK || !src.bank || lsLoadBank.busy) return;
  lsLoadBank.busy = true;
  const list = [].concat(src.bank), next = () => { const u = list.shift(); if (!u) return renderLearnStats();   // 순서대로 (bank2.js는 bank.js 뒤)
    if (u === 'quiz/bank.js' && typeof quizBank === 'function') {   // (12-21 속도) feat-quiz.js가 이미 읽은 것을 복사해 씀(같은 파일을 또 받지 않음)
      quizBank().then(w => { ['BANK', 'DIFF', 'FREQ', 'HOT', 'PLANNED'].forEach(k => { if (w[k] !== undefined && window[k] === undefined) window[k] = JSON.parse(JSON.stringify(w[k])); }); })
        .catch(() => {}).then(next);
      return;
    }
    const s = document.createElement('script'); s.src = u; s.onload = next; s.onerror = next; document.head.appendChild(s); };
  next();
}
function lsQinfo(qid) {      // qid 'U1-g3' → {t:'빈칸', d:'중'}
  const m = /^(U\d+)-([gr])(\d+)$/.exec(qid || ''); if (!m || !window.BANK) return null;
  const u = window.BANK.find(x => x.id === m[1]); if (!u) return null;
  const arr = m[2] === 'g' ? u.g : u.r, i = +m[3], x = arr && arr[i]; if (!x) return null;
  const D = (window.DIFF || {})[m[1]] || '', di = m[2] === 'g' ? i : u.g.length + i;
  return { t: x[0], d: D[di] || '중' };
}

function lsStats(src) {
  const raw = src.load ? src.load() : null;
  const att = ((raw ? raw.att : lsRead(src.att)) || []).filter(a => a && a.ts), st = (raw ? raw.state : lsRead(src.state)) || {};
  const set = Object.assign({ count: 10, pass: 8 }, st.settings || {}), prog = st.progress || {};
  const today = lsDay(Date.now()), days = [];
  for (let i = LS_DAYS - 1; i >= 0; i--) days.push(lsDay(Date.now() - i * 86400e3));
  const recent = att.filter(a => days.includes(lsDay(a.ts)));
  const isTest = a => a.mode === 'test' && a.counted !== false;
  const rate = list => { const t = list.reduce((s, a) => s + a.total, 0); return t ? Math.round(list.reduce((s, a) => s + a.score, 0) / t * 100) : null; };
  const byDay = days.map(d => { const l = recent.filter(a => lsDay(a.ts) === d); return { d, n: l.length, r: rate(l.filter(isTest)) }; });
  // 단원별 (시험 풀이만)
  const units = {}, order = [];
  (src.units ? src.units() : []).forEach(u => { units[u.id] = { id: u.id, name: u.name, freq: u.freq, tries: [] }; order.push(u.id); });
  att.filter(a => isTest(a) && (src.id !== 'gq2' || !a.book || a.book === 'kimyoung')).forEach(a => { if (!units[a.unit] && raw) return; if (!units[a.unit]) { units[a.unit] = { id: a.unit, name: a.unitName || a.unit, tries: [] }; order.push(a.unit); } units[a.unit].tries.push(a); });
  const U = order.map(id => { const u = units[id], t = u.tries; return Object.assign(u, { rate: t.length ? rate(t) : raw && raw.unitRate ? raw.unitRate[id] ?? null : null, best: t.length ? Math.max(...t.map(a => a.score)) : null, total: t.length ? t[0].total : set.count, last: t.length ? Math.max(...t.map(a => a.ts)) : null, passed: !!(prog[id] && prog[id].passed), freq: u.freq || 1 }); });
  // 남은 오답 (문항별 가장 최근 결과가 오답)
  const lastBy = {};
  att.slice().sort((a, b) => a.ts - b.ts).forEach(a => (a.answers || []).forEach(r => { lastBy[r.qid] = r.ok; }));
  // 약점: 유형·난이도별 정답률 (모든 풀이의 문항)
  const ty = {}, lv = {};
  att.forEach(a => (a.answers || []).forEach(r => {
    const q = src.qinfo ? src.qinfo(r.qid) : null; if (!q) return;
    const tk = q.t === '구조' ? '해석' : q.t;
    for (const [o, k] of [[ty, tk], [lv, q.d]]) { if (!k) continue; o[k] = o[k] || [0, 0]; o[k][1]++; if (r.ok) o[k][0]++; }
  }));
  // 과목 칸별 (시험 풀이만, 전체 기간) — 영어 학습기만 (book 필드)
  const cats = {};
  if (src.id === 'gq2') att.filter(isTest).forEach(a => { const c = lsCatOf(a); (cats[c] = cats[c] || []).push(a); });
  return { cats: src.id === 'gq2' ? LS_CATS.map(c => ({ c, n: (cats[c] || []).length, r: rate(cats[c] || []), last: (cats[c] || []).length ? rate(cats[c].slice().sort((a, b) => b.ts - a.ts).slice(0, 3)) : null })) : [],
    set, today, recent, byDay, U, wrong: raw && raw.wrong != null ? raw.wrong : Object.values(lastBy).filter(ok => !ok).length,
    avg: rate(recent.filter(isTest)), passed: U.filter(u => u.passed).length, ready: (src.units ? src.units().length : 0) || U.length, ty, lv };
}

function lsChart(byDay) {
  const W = 330, H = 100, bw = W / byDay.length, maxN = Math.max(3, ...byDay.map(x => x.n));
  let s = `<svg class="ls-chart" viewBox="0 0 ${W} ${H + 16}" role="img" aria-label="날짜별 푼 횟수와 정답률">`;
  [0, 50, 100].forEach(y => { s += `<line x1="0" x2="${W}" y1="${H - y * H / 100}" y2="${H - y * H / 100}" class="ls-grid"/>`; });
  const pts = [];
  byDay.forEach((x, i) => {
    const h = x.n / maxN * H * .75;
    if (x.n) s += `<rect x="${i * bw + 3}" y="${H - h}" width="${bw - 6}" height="${h}" rx="3" class="ls-bar"><title>${x.d.slice(5)} · ${x.n}번${x.r != null ? ' · ' + x.r + '%' : ''}</title></rect>`;
    if (x.r != null) pts.push([i * bw + bw / 2, H - x.r * H / 100]);
    if (i === byDay.length - 1 || (i % 4 === 0 && i < byDay.length - 2)) s += `<text x="${i * bw + bw / 2}" y="${H + 13}" class="ls-ax">${+x.d.slice(5, 7)}/${+x.d.slice(8)}</text>`;
  });
  if (pts.length > 1) s += `<polyline points="${pts.map(p => p.join(',')).join(' ')}" class="ls-line"/>`;
  pts.forEach(p => { s += `<circle cx="${p[0]}" cy="${p[1]}" r="3" class="ls-dot"/>`; });
  return s + '</svg>';
}
const lsCol = p => p == null ? '' : p >= 85 ? 'var(--good)' : p >= 70 ? 'var(--warn)' : 'var(--down)';
const lsMD = ts => { const d = new Date(ts); return `${d.getMonth() + 1}/${d.getDate()}`; };

function lsSourceHtml(src) {
  const S = lsStats(src);
  if (src.past && !S.U.some(u => u.tries.length || u.rate != null) && !S.recent.length) return '';   // 안 풀어 본 예전 퀴즈는 칸도 안 보임
  if (!S.recent.length && !S.U.some(u => u.tries.length)) return `<div class="card"><h2>${src.name} 기록</h2><p class="ls-empty">아직 푼 기록이 없어요.</p><button class="ls-go" data-open="${src.open}">풀러 가기</button></div>`;
  const passPct = f => Math.min(S.set.count, S.set.pass + (f >= 3 ? 1 : 0)) / S.set.count * 100;
  const rows = (src.top ? S.U.slice(0, src.top) : S.U).map(u => {   // top: 약한 것 몇 개만
    const st = u.freq >= 3 ? '★★★' : u.freq === 2 ? '★★' : '';
    const open = lsOpenUnit === src.id + u.id;
    const tries = open ? `<div class="ls-tries">${u.tries.slice().sort((a, b) => b.ts - a.ts).slice(0, 8).map(a => `<span>${lsMD(a.ts)} <b>${a.score}/${a.total}</b>${a.passed ? ' ✓' : ''}</span>`).join('')}${u.tries.length > 8 ? `<span>외 ${u.tries.length - 8}번</span>` : ''}</div>` : '';
    return `<button class="ls-row${u.tries.length ? '' : ' off'}" data-u="${src.id + u.id}" ${u.tries.length ? '' : 'disabled'}>
      <span class="ls-n">${esc(u.name)}${st ? ` <i>${st}</i>` : ''}${u.passed ? ' <em>통과</em>' : ''}</span>
      <span class="ls-track"><i style="width:${u.rate || 0}%;background:${lsCol(u.rate)}"></i><b style="left:${passPct(u.freq)}%"></b></span>
      <span class="ls-v">${u.rate == null ? '-' : u.rate + '%'}</span></button>${tries}`;
  }).join('');
  const weakU = S.U.filter(u => (u.tries.length || src.load) && !u.passed && u.rate != null).sort((a, b) => a.rate - b.rate)[0];
  const tyRows = Object.keys(S.ty).map(k => [k === '해석' ? '해석·구조' : k, S.ty[k]]);
  const lvRows = ['하', '중', '상'].filter(k => S.lv[k]).map(k => ['난이도 ' + k, S.lv[k]]);
  const wk = [...tyRows, ...lvRows].map(([k, [ok, n]]) => { const p = Math.round(ok / n * 100); return `<div class="ls-row ls-wk"><span class="ls-n">${k} <small>${n}문항</small></span><span class="ls-track"><i style="width:${p}%;background:${lsCol(p)}"></i></span><span class="ls-v">${p}%</span></div>`; }).join('');
  const weakT = [...tyRows].map(([k, [ok, n]]) => [k, ok / n]).sort((a, b) => a[1] - b[1])[0];
  const weakC = S.cats.filter(c => c.n >= 2).sort((a, b) => a.r - b.r)[0];
  const catHint = weakC && S.cats.filter(c => c.n).length > 1 && weakC.r < 80 ? ` 과목 칸은 <b>${weakC.c}</b>가 가장 약해요(${weakC.r}%).` : '';
  const hint0 = weakU ? `💡 <b>${esc(weakU.name)}</b> 정답률이 ${weakU.rate}%로 가장 낮아요.${weakT && weakT[1] < .8 ? ` 문제 유형은 <b>${weakT[0]}</b>가 약해요(${Math.round(weakT[1] * 100)}%).` : ''}` : S.passed ? `💡 푼 단원은 모두 통과했어요. 다음 단원으로 가 볼까요?` : '';
  const hint = hint0 ? hint0 + catHint : catHint ? '💡' + catHint : '';
  const GR = S.cats.length ? Object.fromEntries(lsCatGoalRows().map(g => [g.c, g])) : {};
  const catRow = c => { const g = GR[c.c] || {}, gl = g.goal ? `<b class="ls-goal" style="left:${g.goal}%" title="목표 ${g.goal}%"></b>` : '';
    const sub = c.n ? `${c.n}번${c.last != null && c.n > 3 ? ` · 최근 3번 ${c.last}%` : ''}` : '아직 안 풀었어요';
    const tag = g.under ? ` <em class="ls-under">목표 아래 · 풀기 ›</em>` : ' <em class="ls-open">풀기 ›</em>';
    return `<button class="ls-row ls-wk ls-cat${c.n ? '' : ' off'}${g.under ? ' under' : ''}" data-cat="${c.c}" aria-label="${c.c} 퀴즈 열기${g.under ? ' (목표 아래)' : ''}"><span class="ls-n">${c.c}${tag}<small>${sub}${g.goal ? ` · 목표 ${g.goal}%${g.p != null && g.t >= LS_GOAL_MIN ? ` (2주 ${g.p}%)` : ''}` : ''}</small></span><span class="ls-track">${c.n ? `<i style="width:${c.r}%;background:${lsCol(c.r)}"></i>` : ''}${gl}</span><span class="ls-v">${c.n ? c.r + '%' : '-'}</span></button>`; };
  const catHtml = S.cats.length ? `<h3 class="ls-h">과목 칸별 정답률 <small>시험 풀이 전체 · 세로선 = 목표 · 누르면 그 칸 퀴즈</small></h3>` + S.cats.map(catRow).join('') : '';
  return `<div class="card"><h2>${src.name} 기록 <small>최근 ${LS_DAYS}일</small></h2>
    <div class="ls-kpis"><div><b>${S.recent.length}</b><span>푼 횟수</span></div><div><b>${S.avg == null ? '-' : S.avg + '%'}</b><span>평균 정답률</span></div><div><b>${S.passed}/${S.ready}</b><span>통과 단원</span></div><div><b class="${S.wrong ? 'ls-bad' : ''}">${S.wrong}</b><span>남은 오답</span></div></div>
    <h3 class="ls-h">날짜별 <small>막대 = 푼 횟수 · 선 = 정답률</small></h3>${lsChart(S.byDay)}
    ${catHtml}
    <h3 class="ls-h">${S.cats.length ? "문법 이론 " : ""}${src.top ? `약한 챕터 ${src.top}개` : "단원별 정답률"} <small>세로선 = 통과 기준 · 누르면 회차</small></h3>${rows}
    ${wk ? `<h3 class="ls-h">약점 <small>유형·난이도별 정답률</small></h3>${wk}` : ''}
    ${hint ? `<div class="ls-hint">${hint}</div>` : ''}
    ${src.past ? '' : `<div class="ls-btns"><button class="ls-go" data-open="${src.open}">퀴즈 열기</button>${S.wrong && src.wrongBtn !== false ? `<button class="ls-go ls-sub" data-open="${src.open}">오답 ${S.wrong}개 다시 풀기</button>` : ''}</div>`}
    <div class="ls-foot">평균은 시험 풀이만(연습·오답노트 다시 풀기 빼고) · 날짜는 새벽 5시 기준 · 기록은 이 폰에만</div></div>`;
}

function lsNotesHtml() {
  if (typeof mnNotes !== 'function') return '';
  const n = mnNotes();
  return `<div class="card"><h2>📝 수학 오답 노트</h2>
    <div class="ls-kpis"><div><b class="${n.due ? 'ls-bad' : ''}">${n.due}</b><span>오늘 다시 풀기</span></div><div><b>${n.open}</b><span>남은 오답</span></div><div><b>${n.done}</b><span>끝낸 오답</span></div></div>
    <div class="ls-btns"><button class="ls-go" data-notes>오답 노트 열기</button></div></div>`;
}
function renderLearnStats() {
  const box = document.getElementById('learnBody'); if (!box) return;
  const subj = LEARN_SRC[localStorage.getItem('yp-learn-subj')] ? localStorage.getItem('yp-learn-subj') : 'en', g = LEARN_SRC[subj];
  g.list.filter(x => x.bank).forEach(lsLoadBank);
  const seg = `<div class="seg small ls-seg">${Object.entries(LEARN_SRC).map(([k, v]) => `<button data-ls="${k}" class="${k === subj ? 'on' : ''}">${v.name}${v.list.length ? '' : ' <small>(곧)</small>'}</button>`).join('')}</div>`;
  box.innerHTML = seg + (subj === 'ma' ? lsNotesHtml() : '') + (g.list.length ? g.list.map(lsSourceHtml).join('') : `<div class="card"><p class="ls-empty">${g.name.slice(3)} 퀴즈는 곧 추가돼요.</p></div>`);
  box.querySelectorAll('[data-ls]').forEach(b => b.onclick = () => { localStorage.setItem('yp-learn-subj', b.dataset.ls); renderLearnStats(); });
  box.querySelectorAll('.ls-row[data-u]').forEach(b => b.onclick = () => { lsOpenUnit = lsOpenUnit === b.dataset.u ? null : b.dataset.u; renderLearnStats(); });
  box.querySelectorAll('.ls-cat[data-cat]').forEach(b => b.onclick = () => { if (typeof quizOpenCat === 'function') quizOpenCat(b.dataset.cat); else location.hash = 'quiz'; });
  box.querySelectorAll('[data-notes]').forEach(b => b.onclick = () => { if (typeof mnGo === 'function') mnGo('notes'); });
  box.querySelectorAll('[data-open]').forEach(b => b.onclick = () => { location.hash = b.dataset.open.slice(1); });
}

(function lsSetup() {
  const anchor = document.querySelector('[data-page]'); if (!anchor) return;
  const sec = document.createElement('section');
  sec.dataset.page = 'stats'; sec.dataset.sub = 'learn'; sec.dataset.ord = '9'; sec.id = 'secLearnStats';
  sec.innerHTML = '<h2 class="ls-title">📒 퀴즈 기록</h2><div id="learnBody"></div>';
  anchor.parentNode.appendChild(sec);
})();
window.addEventListener('load', renderLearnStats);
window.addEventListener('hashchange', () => { if (location.hash === '#stats') renderLearnStats(); });
window.addEventListener('storage', e => { if (e.key && /^(gq2|mq|tfq|tfx)-/.test(e.key)) renderLearnStats(); });
