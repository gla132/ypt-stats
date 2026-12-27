// 학습 추천 한곳에 (2026-12-27 Yoon: '모든 곳에서 학습제안은 할일파트에 다 옮겨')
// - 홈 '지금'·밤 정리 카드, 학습 › 영어(함정 카드·학습기 '학습 제안' 탭), 어휘 카드, 회고 '➡️' 줄에 흩어져 있던 추천을
//   할 일 › 파트 탭(문법·수학·독해·어휘) 아래 '💡 추천'으로 모음. 파트 탭은 feat-home-parts.js hpTodo가 그림.
const sgOpen = new Set();   // '더 보기'를 누른 파트
const sgRead = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch { return d; } };

// 영어 학습기(quiz/)를 열고 준비되면 fn(GQ, 문서)
function sgLearner(fn) {
  location.hash = 'quiz';
  let n = 0;
  const tryIt = () => {
    const f = document.getElementById('quizFrame'), w = f && f.getAttribute('src') && f.contentWindow;
    if (w && w.GQ && w.document.querySelector('#view') && w.document.querySelector('#view').children.length) {
      w.GQ.ensure().then(() => {
        fn(w.GQ, w.document);
        const top = document.querySelector('.top');
        window.scrollTo(0, f.getBoundingClientRect().top + window.scrollY - (top ? top.offsetHeight : 0) - 4);
      });
      return;
    }
    if (++n < 60) setTimeout(tryIt, 250);
  };
  setTimeout(tryIt, 150);
}

// 영어 학습기 기록에서: 다음 단원(12·1월 문법 이론 목표) · 복습 날 된 단원
function sgQuizRows(today) {
  const out = [], G = sgRead('gq2-today', {}) || {}, S = sgRead('gq2-state', {}) || {}, prog = S.progress || {}, names = G.names || {};
  const next = G.next && !(prog[G.next] && prog[G.next].passed) ? G.next : null;
  if (!(G.ts && !G.next)) {
    let why = '학습기 다음 단원';
    if (today <= '2027-01-31') {
      const jan = today > '2026-12-31', done = Array.from({ length: 21 }, (_, i) => 'U' + i).filter(u => prog[u] && prog[u].passed).length;
      const days = Math.max(1, Math.round((Date.parse(jan ? '2027-01-31' : '2026-12-31') - Date.parse(today)) / 864e5) + 1);
      why = done < 21 ? `${jan ? 1 : 12}월 목표 문법 이론 1회독 ${done}/21 · 하루 ${Math.min(21 - done, Math.max(jan ? 1 : 2, Math.ceil((21 - done) / days)))}단원` : why;
    }
    out.push({ part: 'gram', title: next ? `${next} ${names[next] || ''} 이어 풀기` : '문법 단원 이어 풀기', why, go: () => sgLearner(Q => Q.flow()) });
  }
  const due = Object.keys(prog).filter(id => prog[id] && prog[id].rev && prog[id].rev.next <= Date.now());
  const rq = Object.values(S.rq || {}).filter(x => x && x.due <= Date.now()).length;
  if (due.length || rq) out.push({ part: 'gram', title: '오늘 복습', why: [due.length ? `복습 날 된 단원 ${due.length}개` : '', rq ? `다시 볼 문제 ${rq}개` : ''].filter(Boolean).join(' · '), go: () => sgLearner(Q => Q.review()) });
  return out;
}

// 어휘·숙어 카드에서 '몰랐어요' 3번 넘은 단원
function sgMissRows(today) {
  if (typeof rmIdiomQueue !== 'function') return [];
  const Q = rmIdiomQueue(today), P = rmIdiomPassed(), by = {};
  Q.ALL.filter(x => x.u && x.b && (Q.S[x.id] || {}).miss >= 3 && !P.has(x.u)).forEach(x => { const k = x.b + '|' + x.u; (by[k] = by[k] || { b: x.b, u: x.u, un: x.un, n: 0 }).n++; });
  return Object.values(by).sort((a, b) => b.n - a.n).slice(0, 2).map(g => ({ part: 'voca', title: `${rmBookName(g.b)} ${g.u}${g.un ? ' ' + g.un : ''} 단원 퀴즈`, why: `'몰랐어요' 3번 넘은 카드 ${g.n}개`, go: () => quizOpenUnit(g.b, g.u) }));
}

// {파트: [추천…]} · 파트 = feat-home-parts.js의 gram·math·read·voca·etc
function sgFor(d, items) {
  const out = { gram: [], math: [], read: [], voca: [], etc: [] };
  if (!d || !d.period) return out;
  const end = d.period.end, have = new Set(items.map(x => x.title));
  const put = r => { if (r && !out[r.part].some(x => x.title === r.title)) out[r.part].push(r); };
  const safe = fn => { try { fn(); } catch (e) { console.warn('sgFor', e); } };
  if (!isRest(end)) safe(() => sgQuizRows(end).forEach(put));
  if (!isRest(end) && typeof lkMathRows === 'function') safe(() => lkMathRows().forEach(put));   // 틀린 수학 공식·유형
  // 할 일 제안(plan.js buildSuggestions): 중요한 것부터
  let plan = [];
  safe(() => { plan = (buildSuggestions(d).out[end] || []).filter(x => x.kind !== 'rep' && x.why !== '진도표' && !have.has(x.title)); });
  // 자주 걸리는 함정(2번 이상 틀림). 아래 할 일 제안이 같은 함정을 말하면 하나로
  safe(() => {
    const said = plan.map(x => x.title).concat([...have]).join('\n');
    p21Traps().slice(0, 3).forEach(g => {
      const name = quizTrapShort(g.name); if (said.includes(name)) return;
      const list = Object.keys(g.us).map(u => [u, g.name]);
      put({ part: 'gram', title: `함정 · ${name}`, why: `${g.n}번 틀림 · ${Object.keys(g.us).join('·')}`, go: () => quizOpenTraps(list) });
    });
  });
  safe(() => plan.slice().sort((a, b) => b.pri - a.pri).forEach(x => {
    const trap = typeof quizTrapFromTitle === 'function' && quizTrapFromTitle(x.title);
    put({ part: hpPartOf({ sub: x.subject, title: x.title }), title: x.title, why: x.why, add: { title: x.title, subject: x.subject || '' }, go: trap ? () => quizOpenTrap(trap.u, trap.name) : null });
  }));
  safe(() => sgMissRows(end).forEach(put));
  return out;
}

// 이번 주에 가장 덜 한 과목 한 줄 (전에는 회고의 '➡️' 줄)
function sgWeekNote(d) {
  try {
    const m = String(weeklyReview(d, true).next).match(/<b>(.*?)<\/b>/);
    return m ? { part: hpPartOf({ sub: m[1] }), sub: m[1] } : null;
  } catch { return null; }
}

// 파트 칸 아래에 '💡 추천' 붙이기
function sgDraw(sec, part, rows, note, d) {
  const learner = part === 'gram';
  if (!rows.length && !(note && note.part === part) && !learner) return;
  const box = document.createElement('div'); box.className = 'sg-box';
  const all = sgOpen.has(part), list = all ? rows : rows.slice(0, 3);
  box.innerHTML = `<div class="sg-k">💡 추천</div>`
    + (note && note.part === part ? `<p class="sg-note">이번 주에 덜 한 <b>${note.sub}</b>부터 챙겨 봐요.</p>` : '')
    + list.map((r, i) => `<div class="sg-row"><span class="sg-t">${esc(r.title)}<small>${esc(r.why || '')}</small></span>
        ${r.go ? `<button type="button" data-sg-go="${i}" aria-label="${esc(r.title)} 바로 풀기">▶ 풀기</button>` : ''}
        ${r.add ? `<button type="button" data-sg-add="${i}" aria-label="${esc(r.title)} 오늘 할 일에 담기">＋</button>` : ''}</div>`).join('')
    + (rows.length > 3 && !all ? `<button type="button" class="sg-more">▸ 추천 ${rows.length - 3}개 더</button>` : '')
    + (learner ? '<button type="button" class="sg-more sg-learner">학습기 추천 전체 보기 ›</button>' : '');
  box.querySelectorAll('[data-sg-go]').forEach(b => b.onclick = () => list[+b.dataset.sgGo].go());
  box.querySelectorAll('[data-sg-add]').forEach(b => b.onclick = () => {
    const r = list[+b.dataset.sgAdd], end = d.period.end, P = myPlan(); P[end] = P[end] || [];
    if (!P[end].some(x => x.title === r.add.title)) P[end].push({ title: r.add.title, subject: r.add.subject, done: false });
    savePlan(P); render(data);
  });
  const more = box.querySelector('.sg-more:not(.sg-learner)');
  if (more) more.onclick = () => { sgOpen.add(part); box.remove(); sgDraw(sec, part, rows, note, d); };
  const lb = box.querySelector('.sg-learner');
  if (lb) lb.onclick = () => sgLearner((Q, doc) => { const t = doc.querySelector('.nav button[data-v="sug"]'); if (t) t.click(); });
  sec.appendChild(box);
}

// 함정 이름(quiz/bank.js)은 조금 늦게 읽히고, 학습기 기록은 풀 때마다 바뀜 → 할 일 다시 그림
function sgRefresh() { if (typeof data !== 'undefined' && data && typeof renderTodayList === 'function') renderTodayList(data); }
window.addEventListener('load', () => setTimeout(sgRefresh, 1800));
window.addEventListener('storage', e => { if (e.key && /^(gq2-|yp-qz-hot|yp-idiom|tfx-v1|tfq-v1)/.test(e.key)) sgRefresh(); });
window.addEventListener('hashchange', () => { if (location.hash.slice(1) === 'todo') sgRefresh(); });
