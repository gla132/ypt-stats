// 📐 수학 공식 카드: 『THE 개념 미분학』 Chapter별 공식 카드 넘기기 + 10문항 퀴즈 (문항은 mathcard-data.js)
// - 화면: section#secMathq data-page="mathq" (구조 스레드가 진도 › 수학 토글로 옮김, 그 전엔 혼자 페이지)
// - 기록: mq-state {settings, progress}, mq-att [풀이…] — 문법 퀴즈(gq2-)와 같은 모양 → 📒 퀴즈 기록(learn-stats.js)이 그대로 읽음
// - 진도 카드용 한 줄: mathCardSum()
const MQ = { view: 'list', unit: null, cards: null, pos: 0, flip: false, q: null };

function mqRead(k, d) { try { return JSON.parse(localStorage.getItem(k)) || d; } catch { return d; } }
function mqState() { const s = mqRead('mq-state', {}); s.settings = Object.assign({ count: 10, pass: 8 }, s.settings || {}); s.progress = s.progress || {}; return s; }
function mqUnit(id) { return MQ_UNITS.find(u => u.id === id); }
function mqShuf(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }
function mqItem(u, i) { const c = u.c[i]; return { qid: `${u.id}-${i}`, t: c[0], s: c[1], a: c[2], o: c[3], e: c[4] }; }

function mathCardSum() {
  const st = mqState(), att = mqRead('mq-att', []), passed = MQ_UNITS.filter(u => st.progress[u.id] && st.progress[u.id].passed).length;
  const next = MQ_UNITS.find(u => !(st.progress[u.id] && st.progress[u.id].passed));
  return att.length ? `미분학 공식 통과 ${passed}/${MQ_UNITS.length}${next ? ` · 다음 ${next.name}` : ' · 모두 통과'}` : `미분학 공식 카드 ${MQ_UNITS.reduce((s, u) => s + u.c.length, 0)}장`;
}

function mqRender() {
  const box = document.getElementById('mqBody'); if (!box) return;
  const st = mqState();
  if (MQ.view === 'list') {
    box.innerHTML = `<p class="mq-sub">장황수학 『THE 개념 미분학』 Chapter 순서예요. 카드로 외우고, 10문항 중 ${st.settings.pass}개 이상 맞히면 통과예요.</p>` +
      MQ_UNITS.map(u => { const p = st.progress[u.id];
        return `<div class="mq-unit${p && p.passed ? ' pass' : ''}"><div><b>${p && p.passed ? '✓ ' : ''}${esc(u.name)}</b><span>${u.c.length}장${p && p.best != null ? ` · 최고 ${p.best}/${p.total}` : ''}</span></div>
          <div class="mq-btns"><button class="btn" data-mq="cards" data-u="${u.id}">카드</button><button class="btn mq-pri" data-mq="quiz" data-u="${u.id}">퀴즈</button></div></div>`; }).join('');
  } else if (MQ.view === 'cards') {
    const u = mqUnit(MQ.unit), it = MQ.cards[MQ.pos];
    box.innerHTML = `<div class="mq-top"><button class="btn" data-mq="list">‹ 목록</button><span>${esc(u.name)} · ${MQ.pos + 1}/${MQ.cards.length}</span></div>
      <button class="mq-card${MQ.flip ? ' flip' : ''}" data-mq="flip"><span class="mq-k">${esc(it.t)}</span><span class="mq-f">${esc(MQ.flip ? it.a : it.s)}</span>
      ${MQ.flip ? `<span class="mq-e">${esc(it.e)}</span>` : '<span class="mq-tap">눌러서 답 보기</span>'}</button>
      <div class="mq-btns"><button class="btn" data-mq="prev" ${MQ.pos ? '' : 'disabled'}>이전</button><button class="btn" data-mq="shuffle">섞기</button><button class="btn mq-pri" data-mq="next">${MQ.pos < MQ.cards.length - 1 ? '다음' : '퀴즈 풀기'}</button></div>`;
  } else if (MQ.view === 'quiz') {
    const Q = MQ.q, it = Q.items[Q.pos], pk = Q.ans[Q.pos];
    box.innerHTML = `<div class="mq-top"><button class="btn" data-mq="list">‹ 목록</button><span>${esc(mqUnit(Q.unit).name)} · ${Q.pos + 1}/${Q.items.length}</span></div>
      <div class="mq-q"><span class="mq-k">${esc(it.t)}</span><div class="mq-f">${esc(it.s)}</div></div>
      <div class="mq-opts">${it.opts.map((o, i) => `<button class="mq-opt${pk != null ? (o === it.a ? ' ok' : i === pk ? ' no' : '') : ''}" data-mq="pick" data-i="${i}" ${pk != null ? 'disabled' : ''}><b>${i + 1}</b>${esc(o)}</button>`).join('')}</div>
      ${pk != null ? `<p class="mq-e">${it.opts[pk] === it.a ? '⭕ 맞았어요. ' : '❌ 정답: ' + esc(it.a) + '. '}${esc(it.e)}</p>
      <div class="mq-btns"><button class="btn mq-pri" data-mq="qnext">${Q.pos < Q.items.length - 1 ? '다음 문제' : '채점 결과'}</button></div>` : ''}`;
  } else if (MQ.view === 'result') {
    const R = MQ.q.result;
    box.innerHTML = `<div class="mq-top"><button class="btn" data-mq="list">‹ 목록</button><span>${esc(mqUnit(MQ.q.unit).name)}</span></div>
      <div class="mq-score">${R.score} / ${R.total}</div><p class="mq-v ${R.passed ? 'ok' : ''}">${R.passed ? '통과했어요 🎉' : `통과 기준은 ${R.need}개예요. 틀린 공식만 다시 외워 봐요.`}</p>
      ${R.wrong.map(w => `<div class="mq-w"><div>${esc(w.question)}</div><div class="ok">${esc(w.answer)}</div><div class="mq-sub">${esc(w.explain)}</div></div>`).join('')}
      <div class="mq-btns">${R.wrong.length ? '<button class="btn" data-mq="wrongcards">틀린 것만 카드로</button>' : ''}<button class="btn mq-pri" data-mq="quiz" data-u="${MQ.q.unit}">다시 풀기</button></div>`;
  }
}

function mqStartQuiz(uid) {
  const u = mqUnit(uid), st = mqState(), n = Math.min(st.settings.count, u.c.length);
  const items = mqShuf(u.c.map((_, i) => mqItem(u, i))).slice(0, n).map(it => Object.assign(it, { opts: mqShuf([it.a, ...it.o]) }));
  MQ.q = { unit: uid, items, pos: 0, ans: {} }; MQ.view = 'quiz';
}
function mqFinish() {
  const Q = MQ.q, u = mqUnit(Q.unit), st = mqState(), total = Q.items.length;
  const need = total >= st.settings.count ? st.settings.pass : Math.ceil(st.settings.pass / st.settings.count * total);
  const answers = Q.items.map((it, i) => ({ qid: it.qid, ok: it.opts[Q.ans[i]] === it.a, my: Q.ans[i] }));
  const score = answers.filter(a => a.ok).length, passed = score >= need;
  const wrong = Q.items.filter((_, i) => !answers[i].ok).map(it => ({ qid: it.qid, type: it.t, question: it.s, answer: it.a, explain: it.e }));
  const a = { ts: Date.now(), unit: u.id, unitName: u.name, mode: 'test', counted: true, score, total, passRule: `${st.settings.pass}/${st.settings.count}`, passed, answers, wrong };
  const att = mqRead('mq-att', []); att.unshift(a); localStorage.setItem('mq-att', JSON.stringify(att.slice(0, 300)));
  const p = st.progress[u.id] || {}; st.progress[u.id] = { best: Math.max(p.best || 0, score), total, passed: !!(p.passed || passed), tries: (p.tries || 0) + 1, last: a.ts };
  localStorage.setItem('mq-state', JSON.stringify(st));
  Q.result = { score, total, passed, need, wrong }; MQ.view = 'result';
  if (typeof renderLearnStats === 'function') renderLearnStats();
}

(function mqSetup() {
  const anchor = document.querySelector('[data-page]'); if (!anchor) return;
  const sec = document.createElement('section');
  sec.dataset.page = 'mathq'; sec.dataset.ord = '0'; sec.className = 'card'; sec.id = 'secMathq';
  sec.innerHTML = '<h2>📐 수학 공식 카드 <small>THE 개념 미분학</small></h2><div id="mqBody"></div>';
  anchor.parentNode.appendChild(sec);
  sec.addEventListener('click', e => {
    const b = e.target.closest('[data-mq]'); if (!b) return;
    const a = b.dataset.mq;
    if (a === 'list') MQ.view = 'list';
    else if (a === 'cards') { const u = mqUnit(b.dataset.u); MQ.unit = u.id; MQ.cards = u.c.map((_, i) => mqItem(u, i)); MQ.pos = 0; MQ.flip = false; MQ.view = 'cards'; }
    else if (a === 'flip') MQ.flip = !MQ.flip;
    else if (a === 'prev') { MQ.pos--; MQ.flip = false; }
    else if (a === 'next') { if (MQ.pos < MQ.cards.length - 1) { MQ.pos++; MQ.flip = false; } else mqStartQuiz(MQ.unit); }
    else if (a === 'shuffle') { MQ.cards = mqShuf(MQ.cards); MQ.pos = 0; MQ.flip = false; }
    else if (a === 'quiz') mqStartQuiz(b.dataset.u);
    else if (a === 'pick') MQ.q.ans[MQ.q.pos] = +b.dataset.i;
    else if (a === 'qnext') { if (MQ.q.pos < MQ.q.items.length - 1) MQ.q.pos++; else mqFinish(); }
    else if (a === 'wrongcards') { const ids = MQ.q.result.wrong.map(w => w.qid); MQ.unit = MQ.q.unit; MQ.cards = MQ.q.items.filter(it => ids.includes(it.qid)); MQ.pos = 0; MQ.flip = false; MQ.view = 'cards'; }
    mqRender();
  });
})();

// 새 5탭 구조(feat-tabs5.js)가 없을 때만: 혼자 페이지 #mathq 로 띄우고 더보기에 넣음
document.addEventListener('DOMContentLoaded', () => {
  if (document.querySelector('script[src*="feat-tabs5"]') || typeof PAGES === 'undefined' || PAGES.some(p => p.id === 'mathq')) return;
  PAGES.push({ id: 'mathq', icon: '📐', name: '수학 공식 카드', noTile: true });
  const div = document.createElement('div'); div.className = 'page'; div.id = 'page-mathq'; div.hidden = true;
  div.innerHTML = '<div class="page-head"><button aria-label="뒤로">‹</button><h1>📐 수학 공식 카드</h1></div>';
  div.querySelector('button').onclick = () => { if (history.length > 1 && location.hash) history.back(); else location.hash = ''; };
  div.appendChild(document.getElementById('secMathq'));
  document.getElementById('pages').appendChild(div);
  if (typeof MORE !== 'undefined' && !MORE.includes('mathq')) MORE.splice(Math.max(0, MORE.indexOf('settings')), 0, 'mathq');
  if (location.hash === '#mathq' && typeof route === 'function') route();
});
window.addEventListener('load', mqRender);
