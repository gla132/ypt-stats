// ⏱ 공부 타이머 (Yoon 2026-12-21 '열품타 대신 쓰기' 1번 B안: 모든 탭 ▶ 버튼 → 전체 화면)
// - 시작 시각만 저장하고 지금 시각과 빼서 보여 줌 → 폰을 잠그거나 앱을 닫아도 시간이 사라지지 않음
// - 다 잰 덩어리는 퀴즈 자동 기록과 같은 yp-auto 에 src 'tm' 으로 넣음 → 통계·달력·목표에 저절로 합쳐짐
//   (열품타 타이머와 겹친 시간은 feat-autotime 의 atMerge 가 빼서 한 번만 셈)
// - 재는 중 상태 yp-timer {sub, s, on, bs, hid}: s = 지금 덩어리 시작, on = 재는 중(false = 쉬는 중), bs = 쉬기 시작, hid = 앱을 내린 시각
// - 쉬는 시간 기록 yp-tm-brk [{s, e}] (120일)
// - 앱 밖에 5분 넘게 있다 돌아오면 '그 시간 뺄까요?' 물음 (잠금인지 딴 앱인지는 웹앱이 알 수 없어서 Yoon이 고름)
// - 알림 서버가 켜져 있으면 집중 목표·쉬는 시간 끝 시각을 feat-push 에 알려 잠금 화면 알림을 예약함
const TM_KEY = 'yp-timer', TM_BRK = 'yp-tm-brk', TM_AWAY = 5 * 60e3, TM_WAKE = 'yp-tm-wake';
const tmGet = () => { try { return JSON.parse(localStorage.getItem(TM_KEY)) || null; } catch { return null; } };
const tmSet = st => { if (st) localStorage.setItem(TM_KEY, JSON.stringify(st)); else localStorage.removeItem(TM_KEY); };
const tmFocus = () => (typeof SET !== 'undefined' && SET.focusGoal) || 50;      // 분
const tmBreak = () => (typeof SET !== 'undefined' && SET.tmBreak) || 10;        // 분
function tmSubjects() {
  const mine = ((((typeof raw !== 'undefined' && raw && raw.me && raw.me.profile) || {}).subjects) || []).filter(x => !x.archived).map(x => x.name);
  const extra = JSON.parse(localStorage.getItem('yp-tm-subs') || '[]');
  const list = [...new Set((mine.length ? mine : ['문법', '단어', '독해', '수학']).concat(extra))];
  return list;
}
const tmColor = s => (typeof subjectColor === 'function' ? subjectColor(s) : 'var(--blue)');
const tmClock = ms => { const t = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60, s = t % 60; return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`; };

// 지금 재는 덩어리 (통계에 바로 보이게 feat-autotime 이 읽음)
function tmLive() {
  const st = tmGet();
  if (!st || !st.on) return [];
  return [{ s: st.s, e: Date.now(), sub: st.sub, src: 'tm' }];
}
function tmCommit(st, end) {
  if (!st || !st.on) return;
  const e = Math.min(end || Date.now(), Date.now());
  if (e - st.s < 30e3) return;   // 30초 안 되는 건 버림
  const list = atList(); list.push({ s: st.s, e, sub: st.sub, src: 'tm' }); atSave(list);
}
function tmBrkSave(s, e) {
  if (e - s < 30e3) return;
  let L; try { L = JSON.parse(localStorage.getItem(TM_BRK)) || []; } catch { L = []; }
  const cut = Date.now() - 120 * 86400e3;
  L.push({ s, e }); localStorage.setItem(TM_BRK, JSON.stringify(L.filter(x => x.e > cut)));
}
// 오늘(새벽 5시 기준) 이미 끝난 쉬는 시간 합계(분). 지금 쉬는 중인 건 서버가 따로 더함
function tmBrkToday() {
  let L; try { L = JSON.parse(localStorage.getItem(TM_BRK)) || []; } catch { L = []; }
  const d0 = Date.parse(atDayOf(Date.now()) + 'T05:00:00+09:00');
  return Math.floor(L.reduce((a, x) => a + Math.max(0, x.e - Math.max(x.s, d0)), 0) / 60e3);
}
function tmSched(st) {
  if (typeof pushTimer !== 'function') return;
  if (!st) return pushTimer(null);
  if (st.on) pushTimer({ at: st.s + tmFocus() * 60e3, kind: 'focus', sub: st.sub, min: tmFocus() });
  else pushTimer({ at: st.bs + tmBreak() * 60e3, kind: 'break', sub: st.sub, min: tmBreak() });
}
function tmChanged() { tmDraw(); tmFab(); if (typeof atDirty === 'function') atDirty(); if (typeof pushDay === 'function') pushDay(true); if (typeof pushLiveLocal === 'function') pushLiveLocal(); if (typeof pushLiveClose === 'function') { const c = tmGet(); if (!c) pushLiveClose(); } }

// ---- 동작
function tmStart(sub) {
  const st = tmGet(), now = Date.now();
  if (st && st.on && st.sub === sub) return;
  if (st && st.on) tmCommit(st, now);
  if (st && !st.on && st.bs) tmBrkSave(st.bs, now);
  const n = { sub, s: now, on: true };
  tmSet(n); tmSched(n); tmWake(true); tmAlerted = 0; tmChanged();
}
function tmPause() {
  const st = tmGet(); if (!st) return;
  const now = Date.now();
  if (st.on) { tmCommit(st, now); const n = { sub: st.sub, on: false, bs: now }; tmSet(n); tmSched(n); }
  else { tmBrkSave(st.bs, now); const n = { sub: st.sub, s: now, on: true }; tmSet(n); tmSched(n); }
  tmAlerted = 0; tmChanged();
}
function tmStop() {
  const st = tmGet(); if (!st) return;
  const now = Date.now();
  if (st.on) tmCommit(st, now); else if (st.bs) tmBrkSave(st.bs, now);
  tmSet(null); tmSched(null); tmWake(false); tmChanged();
  const end = st.on ? now : st.bs, list = atList(), kept = atDropLong(list);
  const cut = list.some(x => x.src === 'tm' && Math.abs(x.e - end) < 1000 && !kept.includes(x));
  tmToast(`✓ 오늘 공부 ${hm(tmTodayTotal())} · ${cut ? '4시간 이상 연속이라 이번 시간은 뺐어요' : '기록에 들어갔어요'}`);
}

// ---- 오늘 숫자 (열품타 기록 + 퀴즈 + 타이머, 겹친 건 한 번)
function tmToday() {
  const out = { total: 0, sub: {} };
  try {
    const base = (typeof raw !== 'undefined' && raw) || { tls: {}, wide: {}, me: {}, end: typeof studyToday === 'function' ? studyToday() : '' };
    const r = atMerge(base).r, t = (r.me && r.me.full_timeline_of_the_day) || {};
    const today = atDayOf(Date.now());
    if (t.date && t.date !== today) {   // 열품타 기록이 어제 것이면 앱 기록만
      atMerge({ tls: {}, wide: {}, me: { full_timeline_of_the_day: { date: today, timeline: [] } }, end: today }).r.me.full_timeline_of_the_day.timeline
        .forEach(b => { out.sub[b.subject] = (out.sub[b.subject] || 0) + b.duration_min; out.total += b.duration_min; });
      return out;
    }
    (t.timeline || []).filter(b => b.type === 'study').forEach(b => { const k = b.subject || '기타'; out.sub[k] = (out.sub[k] || 0) + (b.duration_min || 0); });
    out.total = t.study_minutes || Object.values(out.sub).reduce((a, b) => a + b, 0);
  } catch (e) { console.warn(e); }
  return out;
}
const tmTodayTotal = () => tmToday().total;

// ---- 화면
let tmTick = null, tmAlerted = 0, tmLock = null;
function tmBuild() {
  if (document.getElementById('tmOv')) return;
  document.body.insertAdjacentHTML('beforeend', `
  <button type="button" id="tmFab" class="tm-fab" aria-label="공부 타이머 열기">▶</button>
  <div id="tmOv" class="tm-ov" hidden role="dialog" aria-modal="true" aria-label="공부 타이머">
    <div class="tm-top"><button type="button" class="tm-down" id="tmDown">⌄ 내리기</button><span id="tmDay" class="tm-mut"></span></div>
    <div class="tm-ring" id="tmRing"><div class="tm-in"><div id="tmSub" class="tm-mut"></div><div id="tmTime" class="tm-time">0:00:00</div><div id="tmGoal" class="tm-mut"></div></div></div>
    <div id="tmAway"></div>
    <div id="tmList" class="tm-list"></div>
    <div class="tm-btns"><button type="button" class="tm-bt" id="tmPause">⏸ 쉬기</button><button type="button" class="tm-bt tm-red" id="tmStop">■ 끝</button></div>
    <label class="tm-wake"><input type="checkbox" class="sw" id="tmWakeSw"> 재는 동안 화면 켜 두기</label>
    <p class="tm-mut tm-note">🔒 잠그거나 앱을 닫아도 시간은 계속 흘러요. 열품타 타이머와 같이 켠 시간은 한 번만 세요. 4시간 이상 쉬지 않고 잰 시간은 켜 둔 것으로 보고 통계에서 빼요.</p>
  </div>`);
  const ov = document.getElementById('tmOv');
  document.getElementById('tmFab').onclick = tmOpen;
  document.getElementById('tmDown').onclick = tmClose;
  document.getElementById('tmPause').onclick = tmPause;
  document.getElementById('tmStop').onclick = tmStop;
  const w = document.getElementById('tmWakeSw');
  w.checked = localStorage.getItem(TM_WAKE) !== '0';
  w.onchange = () => { localStorage.setItem(TM_WAKE, w.checked ? '1' : '0'); tmWake(w.checked && !!(tmGet() || {}).on); };
  ov.addEventListener('click', e => {
    const b = e.target.closest('[data-tm-sub]'); if (b) { tmStart(b.dataset.tmSub); return; }
    if (e.target.closest('#tmAddSub')) {
      const n = (prompt('새 과목 이름') || '').trim().slice(0, 12);
      if (n) { const L = JSON.parse(localStorage.getItem('yp-tm-subs') || '[]'); if (!L.includes(n)) L.push(n); localStorage.setItem('yp-tm-subs', JSON.stringify(L)); tmDraw(); }
      return;
    }
    const a = e.target.closest('[data-tm-away]'); if (a) tmAwayAnswer(a.dataset.tmAway === 'cut');
  });
  window.addEventListener('hashchange', tmFab);
}
function tmOpen() { tmBuild(); document.getElementById('tmOv').hidden = false; document.body.classList.add('tm-open'); tmDraw(); tmLoop(); }
function tmClose() { const o = document.getElementById('tmOv'); if (o) o.hidden = true; document.body.classList.remove('tm-open'); tmLoop(); }
function tmLoop() {
  const need = !!tmGet() && document.visibilityState === 'visible';
  if (need && !tmTick) tmTick = setInterval(() => { tmDrawTime(); tmFab(); tmCheckEnd(); }, 1000);
  if (!need && tmTick) { clearInterval(tmTick); tmTick = null; }
}
function tmFab() {
  tmBuild();
  const f = document.getElementById('tmFab'), st = tmGet();
  const hide = ['quiz', 'mathq', 'settings'].includes(location.hash.slice(1)) && !st;   // 퀴즈 푸는 화면·설정에선 재는 중일 때만
  // 쉬고 있지도 재고 있지도 않을 땐 맨 위 ⚙️ 옆(화면 글자를 안 가림), 재는 중엔 아래에 떠 있음 (Yoon 2026-12-27)
  const top = !st && document.querySelector('.top-btns'), box = top || document.body;
  if (f.parentNode !== box) top ? top.insertBefore(f, top.querySelector('.gear')) : box.appendChild(f);
  f.hidden = hide; document.body.classList.toggle('tm-fab-on', !hide && !top);
  if (!st) { f.className = 'tm-fab'; f.textContent = '▶'; f.style.removeProperty('--tmc'); return; }
  f.className = 'tm-fab tm-pill' + (st.on ? '' : ' tm-rest');
  f.style.setProperty('--tmc', tmColor(st.sub));
  f.textContent = st.on ? `${st.sub} ${tmClock(Date.now() - st.s)}` : `쉬는 중 ${tmClock(Date.now() - st.bs)}`;
  tmLoop();
}
function tmDrawTime() {
  const ov = document.getElementById('tmOv'); if (!ov || ov.hidden) return;
  const st = tmGet(), now = Date.now();
  const el = id => document.getElementById(id);
  if (!st) { el('tmTime').textContent = '0:00:00'; el('tmSub').textContent = '과목을 누르면 시작해요'; el('tmGoal').textContent = `목표 집중 ${tmFocus()}분`; el('tmRing').style.setProperty('--p', 0); return; }
  const ms = st.on ? now - st.s : now - st.bs, goal = (st.on ? tmFocus() : tmBreak()) * 60e3;
  el('tmTime').textContent = tmClock(ms);
  el('tmSub').textContent = st.on ? st.sub : '쉬는 중';
  el('tmGoal').textContent = st.on ? (ms >= goal ? `목표 ${tmFocus()}분 집중 ✓ 넘김` : `목표 ${tmFocus()}분 집중까지 ${Math.ceil((goal - ms) / 60e3)}분`) : (ms >= goal ? `쉬는 시간 ${tmBreak()}분 지났어요` : `쉬는 시간 ${tmBreak()}분 중`);
  el('tmRing').style.setProperty('--p', Math.min(100, ms / goal * 100).toFixed(1));
  el('tmRing').style.setProperty('--tmc', st.on ? tmColor(st.sub) : 'var(--warn)');
  el('tmPause').textContent = st.on ? '⏸ 쉬기' : '▶ 다시';
}
function tmDraw() {
  tmBuild();
  const ov = document.getElementById('tmOv'); if (ov.hidden) return;
  const st = tmGet(), T = tmToday(), subs = tmSubjects();
  document.getElementById('tmDay').innerHTML = `오늘 <b>${hm(T.total)}</b>`;
  document.getElementById('tmList').innerHTML = subs.map(s => {
    const on = st && st.on && st.sub === s;
    return `<div class="tm-li"><span class="tm-dot" style="background:${tmColor(s)}"></span><span class="tm-t">${esc(s)}<small>오늘 ${hm(T.sub[s] || 0)}</small></span>
      <button type="button" class="tm-go${on ? ' on' : ''}" data-tm-sub="${esc(s)}" aria-label="${esc(s)} ${on ? '재는 중' : '시작'}">${on ? '재는 중' : '▶'}</button></div>`;
  }).join('') + '<button type="button" class="tm-add" id="tmAddSub">＋ 과목 더하기</button>';
  const p = document.getElementById('tmPause'), s2 = document.getElementById('tmStop');
  p.disabled = s2.disabled = !st;
  tmDrawTime(); tmAwayDraw();
}

// ---- 목표 시간이 되면 (앱이 열려 있을 때). 앱이 닫혀 있으면 feat-push 서버가 잠금 화면 알림을 보냄
function tmCheckEnd() {
  const st = tmGet(); if (!st) return;
  const now = Date.now(), base = st.on ? st.s : st.bs, goal = (st.on ? tmFocus() : tmBreak()) * 60e3;
  if (now - base < goal || tmAlerted === base) return;
  tmAlerted = base;
  const msg = st.on ? `${st.sub} ${tmFocus()}분 집중 다 했어요! 잠깐 쉬어도 돼요` : `쉬는 시간 ${tmBreak()}분 끝! 다시 시작해요`;
  tmToast('⏰ ' + msg);
}
function tmToast(t) {
  let el = document.getElementById('tmToast');
  if (!el) { el = document.createElement('div'); el.id = 'tmToast'; el.className = 'tm-toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
  el.textContent = t; el.classList.add('on');
  clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('on'), 4000);
}

// ---- 앱 밖에 있던 시간
function tmAwayDraw() {
  const box = document.getElementById('tmAway'); if (!box) return;
  const st = tmGet();
  if (!st || !st.on || !st.away) { box.innerHTML = ''; return; }
  const m = Math.round((st.away.e - st.away.s) / 60e3);
  box.innerHTML = `<div class="tm-ask"><div>앱 밖에 <b>${m}분</b> 있었어요. 공부 시간에서 뺄까요?</div>
    <div class="tm-ask-b"><button type="button" class="btn" data-tm-away="cut">빼기</button><button type="button" class="btn" data-tm-away="keep">공부했어요</button></div></div>`;
}
function tmAwayAnswer(cut) {
  const st = tmGet(); if (!st || !st.away) return;
  if (cut) {
    if (st.away.s > st.s) tmCommit(st, st.away.s);
    st.s = Math.max(st.away.e, st.s);
    tmSched(st);
  }
  delete st.away; tmSet(st); tmChanged();
}
document.addEventListener('visibilitychange', () => {
  const st = tmGet();
  if (document.visibilityState === 'hidden') { if (st && st.on) { st.hid = Date.now(); tmSet(st); } tmLoop(); if (typeof pushDay === 'function') pushDay(true); return; }
  if (st && st.on && st.hid) {
    const away = Date.now() - st.hid;
    if (away >= TM_AWAY && st.hid > st.s) { st.away = { s: st.hid, e: Date.now() }; tmSet(st); tmOpen(); }
    const cur = tmGet(); if (cur) { delete cur.hid; tmSet(cur); }
  }
  if (st && st.on) tmWake(true);
  tmFab(); tmDraw();
});

// ---- 화면 켜 두기 (iOS 18.4 이상 홈 화면 앱)
async function tmWake(on) {
  try {
    if (on && localStorage.getItem(TM_WAKE) !== '0' && 'wakeLock' in navigator && document.visibilityState === 'visible') {
      if (!tmLock || tmLock.released) tmLock = await navigator.wakeLock.request('screen');
    } else if (!on && tmLock) { await tmLock.release(); tmLock = null; }
  } catch { tmLock = null; }
}

// ---- 첫 그림
(function tmSetup() {
  const go = () => { tmBuild(); tmFab(); const st = tmGet(); if (st && st.on) tmWake(true); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
})();
