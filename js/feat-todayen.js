// 🇬🇧 오늘 영어 (2026-12-21 제안 18 A안): 진도 탭 맨 위 카드에 오늘 할 3단계와 걸릴 시간을 보여 주고,
//   '시작' 한 번이면 ① 단원 이어 풀기 → ② 오늘 복습(복습 날 된 단원 전부) → ③ 숙어 카드 순서로 저절로 넘어감.
//   ①② = 영어 학습기(quiz/ iframe)의 window.GQ로 시작, 끝은 학습기가 보내는 postMessage {gq:'flowdone'|'result'}로 앎.
//   ③ = 진도 › 단어·숙어의 숙어 카드(feat-roadmap.js rmIdiomQueue)를 다 넘기면 끝.
//   학습기 요약(다음 단원 이름·남은 수)은 학습기가 gq2-today에 써 둔 것을 읽음. 저장: yp-ten {date, done[3], cur, on}
const TEN_STEPS = ['단원 이어 풀기', '오늘 복습', '숙어 카드'];
function tenRead(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch { return d; } }
function tenToday() { return typeof data !== 'undefined' && data && data.period ? data.period.end : new Date(Date.now() - 5 * 36e5).toISOString().slice(0, 10); }
function tenState() {
  const t = tenToday(), s = tenRead('yp-ten', null);
  return s && s.date === t ? s : { date: t, done: [false, false, false], cur: -1, on: false };
}
function tenSave(s) { try { localStorage.setItem('yp-ten', JSON.stringify(s)); } catch (e) {} }
// 단계마다 오늘 할 것: {sub, min, skip}
function tenPlan() {
  const G = tenRead('gq2-today', {}) || {}, names = G.names || {}, prog = (tenRead('gq2-state', {}) || {}).progress || {};
  const out = [];
  // ① 다음 단원
  const nx = G.next && !(prog[G.next] && prog[G.next].passed) ? G.next : null, L = G.left || {};
  if (G.ts && !G.next) out.push({ sub: '모든 단원을 통과했어요', min: 0, skip: true });
  else if (!nx) out.push({ sub: '다음 단원 이어 풀기', min: 25 });
  else {
    const q = (L.k2 || 0) + (L.k3 || 0) + (L.k4 || 0), min = Math.max(5, Math.round((L.k1 || 0) * 0.3 + q * 0.6));
    const parts = [['📇', L.k1], ['💡', L.k2], ['✏️', L.k3], ['🎯', L.k4]].filter(x => x[1]).map(x => x[0] + x[1]).join(' ');
    out.push({ sub: `${names[nx] || nx}${parts ? ' · ' + parts : ''}`, min });
  }
  // ② 복습 날 된 단원 (학습기 규칙: progress[단원].rev.next ≤ 지금)
  const due = Object.keys(prog).filter(id => prog[id] && prog[id].rev && prog[id].rev.next <= Date.now());
  // 12-21: 학습기 '다시 볼 문제'(이해했어요 ✓ 3일 뒤·오래 걸린 문제 다음 날, gq2-state.rq)도 복습에 같이
  const RQ = (tenRead('gq2-state', {}) || {}).rq || {}, rq = Object.keys(RQ).filter(k => RQ[k] && RQ[k].due <= Date.now()).length;
  const dueTxt = due.length ? (due.every(id => names[id]) ? due.map(id => names[id]).join(' · ') : `${due.length}단원`) : '';
  out.push(due.length || rq ? { sub: [dueTxt, rq ? `다시 볼 문제 ${rq}개` : ''].filter(Boolean).join(' + '), min: due.length * 4 + Math.ceil(rq * 0.5), n: due.length + rq } : { sub: '오늘 복습할 단원이 없어요', min: 0, skip: true });
  // ③ 숙어 카드
  let n = 0; try { if (typeof rmIdiomQueue === 'function') { const Q = rmIdiomQueue(tenToday()); n = Q.due.length + Q.fresh.length; } } catch (e) {}
  out.push(n ? { sub: `오늘 남은 ${n}장`, min: Math.max(1, Math.round(n * 0.2)) } : { sub: '오늘 숙어 카드 끝', min: 0, skip: true });
  return out;
}
// 12-21 제안 8: 하루 문법 목표(학습기 설정 dayGoal, 기본 40)를 이론 반 + 연습 반으로, 새벽 5시 기준 오늘 푼 문항(gq2-att, 김영 문법)
function tenDayCnt() {
  const d0 = new Date(); if (d0.getHours() < 5) d0.setDate(d0.getDate() - 1); d0.setHours(5, 0, 0, 0);
  const g = ((tenRead('gq2-state', {}) || {}).settings || {}).dayGoal || 40, gt = Math.round(g / 2);
  let th = 0, pr = 0;
  (tenRead('gq2-att', []) || []).forEach(a => { if (!a || a.ts < d0.getTime() || (a.book && a.book !== 'kimyoung')) return; if (a.mode === 'theory') th += +a.total || 0; else pr += +a.total || 0; });
  return { th, pr, g, gt, gp: g - gt };
}
function tenDayLine() {
  const c = tenDayCnt(), lt = Math.max(0, c.gt - c.th), lp = Math.max(0, c.gp - c.pr);
  return `<div class="ten-day"><b>📊 오늘 문법 ${c.th + c.pr}/${c.g}문항</b><span>💡 이론 ${c.th}/${c.gt} · ✏️ 연습 ${c.pr}/${c.gp}${lt + lp ? ` · 남은 ${lt + lp}문항` : ' · 목표 달성 🎉'}</span></div>`;
}
function tenNextStep(s, P) { for (let i = 0; i < 3; i++) if (!s.done[i] && !P[i].skip) return i; return -1; }
function tenRender() {
  const pg = document.getElementById('page-study'); if (!pg) return;
  let box = document.getElementById('secTodayEn');
  if (!box) {
    box = document.createElement('section'); box.className = 'card ten'; box.id = 'secTodayEn'; box.dataset.page = 'study';
    box.setAttribute('aria-label', '오늘 영어');
  }
  const seg = pg.querySelector(':scope > .t5-seg');
  if (seg && seg.previousElementSibling !== box) seg.before(box); else if (!seg && !box.parentNode) pg.prepend(box);
  const s = tenState(), P = tenPlan(), nx = tenNextStep(s, P);
  const left = P.reduce((a, p, i) => a + (s.done[i] || p.skip ? 0 : p.min), 0);
  const allDone = nx < 0;
  box.innerHTML = `<div class="ten-h"><b>🇬🇧 오늘 영어</b><span>${allDone ? '오늘 끝 ✓' : `3단계 · 약 ${left}분`}</span></div>
    ${tenDayLine()}
    <ol class="ten-l">${P.map((p, i) => {
      const st = s.done[i] ? 'ok' : p.skip ? 'skip' : i === nx ? 'on' : '';
      return `<li class="${st}"><span class="ten-n">${s.done[i] ? '✓' : i + 1}</span><div><b>${TEN_STEPS[i]}</b><small>${esc(p.sub)}</small></div><em>${s.done[i] ? '끝' : p.skip ? '건너뜀' : `약 ${p.min}분`}</em></li>`;
    }).join('')}</ol>
    ${allDone ? '<p class="ten-done">오늘 영어를 다 했어요. 내일 또 만나요 👏</p>'
      : `<button class="ten-go" id="tenGo">▶ ${s.done.some(x => x) ? `이어서 ${nx + 1}단계부터` : '시작'} · 끝나면 다음 단계로 자동</button>`}`;
  const go = document.getElementById('tenGo'); if (go) go.onclick = () => tenStart(nx);
}
// ---- 진행
let tenWait = null;
function tenBar(html) {
  const f = document.getElementById('quizFrame');
  let b = document.getElementById('tenBar');
  if (!html) { if (b) { b.remove(); if (typeof quizFit === 'function') quizFit(); } return; }
  if (!b) { b = document.createElement('div'); b.id = 'tenBar'; b.className = 'ten-bar'; }
  if (f && f.previousElementSibling !== b) f.before(b);
  b.innerHTML = html;
}
function tenBarHtml(i, msg) {
  return `<div class="ten-bt"><b>오늘 영어 ${i + 1}/3</b>${msg ? `<span>${msg}</span>` : ''}<button id="tenStop">멈추기</button></div><div class="ten-st">${TEN_STEPS.map((t, k) => `<span class="${k === i ? 'on' : k < i ? 'ok' : ''}">${k + 1} ${t.replace('단원 ', '').replace(' 카드', '')}</span>`).join('')}</div>`;
}
function tenBindStop() { const b = document.getElementById('tenStop'); if (b) b.onclick = () => tenStop(); }
function tenStop() { const s = tenState(); s.on = false; s.cur = -1; tenSave(s); clearTimeout(tenWait); tenBar(null); tenRender(); }
function tenFrame(cb, n) {   // 학습기가 열리고 GQ가 준비되면 cb(GQ)
  const f = document.getElementById('quizFrame'), w = f && f.getAttribute('src') && f.contentWindow;
  if (w && w.GQ && w.document.querySelector('#view') && w.document.querySelector('#view').children.length) { w.GQ.ensure().then(() => cb(w.GQ)); return; }
  if ((n || 0) > 60) return;
  setTimeout(() => tenFrame(cb, (n || 0) + 1), 250);
}
function tenOpenEn() {
  if (typeof t5SetSub === 'function') t5SetSub('study', 'en');
  if (location.hash.slice(1) !== 'study') location.hash = 'study'; else if (typeof t5Apply === 'function') t5Apply('study', true);
  if (typeof t5QuizLoad === 'function') t5QuizLoad();
}
function tenStart(i) {
  const s = tenState(), P = tenPlan();
  if (i == null || i < 0) i = tenNextStep(s, P);
  if (i < 0) { tenStop(); return; }
  s.on = true; s.cur = i; tenSave(s); tenRender();
  if (i === 2) { tenIdioms(); return; }
  tenOpenEn();
  tenFrame(G => {
    const ok = i === 0 ? G.flow() : G.review();
    if (!ok) { tenFinish(i); return; }   // 할 게 없으면 다음 단계로
    tenBar(tenBarHtml(i)); tenBindStop();
    if (typeof quizFit === 'function') quizFit();   // 12-21: 오늘 영어 막대만큼 줄여 아래 '다음'이 보이게
    const f = document.getElementById('quizFrame'), tb = document.getElementById('tenBar'), top = document.querySelector('.top');
    if (f) window.scrollTo(0, f.getBoundingClientRect().top + scrollY - (top ? top.offsetHeight : 0) - (tb ? tb.offsetHeight + 8 : 0) - 4);
  });
}
function tenFinish(i) {
  const s = tenState(); s.done[i] = true; s.cur = -1; tenSave(s);
  const nx = tenNextStep(s, tenPlan());
  tenRender();
  if (nx < 0) { s.on = false; tenSave(s); tenBar(`<div class="ten-bt"><b>오늘 영어 끝 ✓</b><span>3단계를 다 했어요</span></div>`); setTimeout(() => tenBar(null), 6000); return; }
  tenBar(tenBarHtml(i, `${i + 1}단계 끝! 3초 뒤 ${TEN_STEPS[nx]} <button id="tenNow">지금</button>`)); tenBindStop();
  const now = document.getElementById('tenNow');
  clearTimeout(tenWait); tenWait = setTimeout(() => { if (tenState().on) tenStart(nx); }, 3000);
  if (now) now.onclick = () => { clearTimeout(tenWait); tenStart(nx); };
}
window.addEventListener('message', e => {
  if (e.origin !== location.origin || !e.data || !e.data.gq) return;
  const s = tenState(); tenRender();
  if (!s.on) return;
  if (s.cur === 0 && e.data.gq === 'flowdone') tenFinish(0);
  else if (s.cur === 1 && e.data.gq === 'result' && (e.data.mode === 'review' || e.data.mode === 'rq')) {
    tenFrame(G => {
      const I = G.info(), due = I.due || [], rq = e.data.mode === 'rq' ? 0 : (I.rq || 0);   // 다시 볼 문제는 한 번 풀면 끝
      if (due.length || rq) {   // 복습 날 된 단원(또는 다시 볼 문제)이 더 있으면 이어서
        tenBar(tenBarHtml(1, `다음 ${due.length ? `복습 ${due.length}단원` : `다시 볼 문제 ${rq}개`} · 3초 뒤 <button id="tenNow">지금</button>`)); tenBindStop();
        const go = () => { clearTimeout(tenWait); if (tenState().on) { G.review(); tenBar(tenBarHtml(1)); tenBindStop(); } };
        clearTimeout(tenWait); tenWait = setTimeout(go, 3000);
        const now = document.getElementById('tenNow'); if (now) now.onclick = go;
      } else tenFinish(1);
    });
  }
});
// ③ 숙어 카드: 단어·숙어 칸으로 옮겨 숙어 카드로 내림, 다 넘기면 끝
let tenIdTimer = null;
function tenIdioms() {
  tenBar(null);
  // (학습 탭 바꾸기 뒤 숙어 카드는 학습>영어 안에 있음)
  if (typeof t5SetSub === 'function') t5SetSub('study', 'en');
  if (location.hash.slice(1) !== 'study') location.hash = 'study'; else if (typeof t5Apply === 'function') t5Apply('study', true);
  setTimeout(() => {
    const c = document.getElementById('rmIdiom');
    if (c) { c.classList.add('ten-focus'); window.scrollTo(0, c.getBoundingClientRect().top + scrollY - 110); }
  }, 400);
  clearInterval(tenIdTimer);
  tenIdTimer = setInterval(() => {
    const s = tenState(); if (!s.on || s.cur !== 2) { clearInterval(tenIdTimer); return; }
    let n = 1; try { const Q = rmIdiomQueue(tenToday()); n = Q.due.length + Q.fresh.length; } catch (e) {}
    if (!n) { clearInterval(tenIdTimer); const c = document.getElementById('rmIdiom'); if (c) c.classList.remove('ten-focus'); tenFinish(2); }
  }, 1500);
}
window.addEventListener('tabsub', () => tenRender());
window.addEventListener('hashchange', () => { if (location.hash.slice(1) === 'study') tenRender(); });
window.addEventListener('storage', e => { if (e.key && /^(gq2-|yp-idiom|yp-ten)/.test(e.key)) tenRender(); });
window.addEventListener('load', () => setTimeout(() => {
  tenRender();
  const s = tenState(); if (s.on && s.cur === 2) tenIdioms();   // 숙어 단계 중 새로 열었으면 이어서 지켜봄
}, 300));
(function tenStyle() {
  const st = document.createElement('style'); st.id = 'tenStyle';
  st.textContent = `.ten{padding:14px}.ten-h{display:flex;justify-content:space-between;align-items:baseline;gap:8px}.ten-h b{font-size:17px}.ten-h span{font-size:13px;color:var(--mute)}.ten-day{display:flex;flex-wrap:wrap;gap:2px 8px;align-items:baseline;margin:8px 0 0;font-size:12.5px}.ten-day b{font-size:13px}.ten-day span{color:var(--mute)}
.ten-l{list-style:none;margin:10px 0 12px;padding:0;display:grid;gap:8px}.ten-l li{display:flex;gap:10px;align-items:center}.ten-l li>div{flex:1;min-width:0}.ten-l b{font-size:14px;display:block}.ten-l small{font-size:12.5px;color:var(--mute);display:block;overflow-wrap:anywhere}.ten-l em{font-style:normal;font-size:12px;color:var(--mute);white-space:nowrap}
.ten-n{flex:none;width:26px;height:26px;border-radius:50%;display:grid;place-items:center;font-weight:700;font-size:13px;background:var(--chipon);color:var(--blue)}.ten-l li.on .ten-n{background:var(--blue);color:#fff}.ten-l li.ok .ten-n{background:var(--good);color:#fff}.ten-l li.skip{opacity:.55}
.ten-go{width:100%;min-height:46px;font:inherit;font-size:16px;font-weight:700;border-radius:12px;background:var(--blue);color:#fff;border:0;cursor:pointer}.ten-done{margin:0;font-size:14px;color:var(--good)}
.ten-bar{margin:0 0 8px;padding:8px 10px;border-radius:10px;background:var(--chipon);font-size:13px}.ten-bt{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.ten-bt b{color:var(--blue)}.ten-bt span{flex:1;color:var(--ink2)}.ten-bt button{font:inherit;font-size:12.5px;min-height:30px;padding:0 10px;border-radius:999px;border:1px solid var(--line);background:var(--card);color:var(--ink);cursor:pointer}
.ten-st{display:flex;gap:4px;margin-top:6px}.ten-st span{flex:1;text-align:center;padding:4px 0;border-radius:999px;font-weight:600;background:var(--card);color:var(--blue);opacity:.7}.ten-st span.on{background:var(--blue);color:#fff;opacity:1}.ten-st span.ok{opacity:.45}
#rmIdiom.ten-focus{outline:2px solid var(--blue);outline-offset:2px}`;
  document.head.appendChild(st);
})();
