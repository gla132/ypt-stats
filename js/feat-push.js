// 🔔 잠금 화면 알림 (Yoon 2026-12-21 '열품타 대신 쓰기' 2번 A안: 설정 맨 위 '🔔 알림' 묶음)
// - 보내는 곳: Yoon의 Cloudflare Workers 무료 서버(worker/push-worker.js). 주소를 설정에 한 번 넣으면 켜짐
// - 저장 yp-push {url, uid, ok(구독됨), tm, am, amAt, pm, pmAt}. uid = 이 폰 이름표(무작위)
// - 타이머 끝·쉬는 시간 끝(feat-timer.js가 pushTimer 부름), 아침 계획, 밤 목표 남음. 알림 올 때 아이콘 숫자도 바꿈(아이콘 숫자 켠 경우)
// - 타이머 알림 한 줄(live 스위치, 기본 꺼짐): 서버가 day.cur 를 보고 1분마다 보냄
// - 오늘 합계·지금 재는 과목을 서버에 적어 둠(pushDay) → Scriptable 위젯이 읽음
// - 아이폰은 홈 화면에 추가한 앱(iOS 16.4+)에서 버튼을 눌러야 허용 창이 뜸
const PU_KEY = 'yp-push';
const puGet = () => Object.assign({ tm: true, live: false, liveLocal: true, am: true, amAt: '08:00', pm: true, pmAt: '22:00' }, (() => { try { return JSON.parse(localStorage.getItem(PU_KEY)) || {}; } catch { return {}; } })());
const puSet = patch => { const P = Object.assign(puGet(), patch); localStorage.setItem(PU_KEY, JSON.stringify(P)); return P; };
const puUid = () => { let P = puGet(); if (!P.uid) P = puSet({ uid: (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2) + Date.now()).replace(/[^a-z0-9-]/gi, '') }); return P.uid; };
const puUrl = () => (puGet().url || '').replace(/\/+$/, '');
const puCan = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const puPrefs = P => ({ tm: P.tm, live: P.live, liveLocal: P.liveLocal, am: P.am, amAt: P.amAt, pm: P.pm, pmAt: P.pmAt });
async function puPost(path, body) {
  const u = puUrl(); if (!u) throw new Error('no url');
  const r = await fetch(u + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({ uid: puUid() }, body)) });
  if (!r.ok) throw new Error('server ' + r.status);
  return r.json();
}
const puB64 = s => { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return Uint8Array.from(atob(s), c => c.charCodeAt(0)); };

// 알림 허용 + 구독 (버튼을 눌렀을 때만 부름)
async function puSubscribe() {
  if (!puCan()) throw new Error('이 화면에선 알림이 안 돼요. 아이폰은 Safari 공유 › 홈 화면에 추가한 앱에서 열어 주세요');
  if (!puUrl()) throw new Error('알림 서버 주소를 먼저 넣어 주세요');
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') throw new Error('알림 허용이 꺼져 있어요. 아이폰 설정 › 알림 › 공부통계에서 켜 주세요');
  const reg = await navigator.serviceWorker.ready;
  const { key } = await (await fetch(puUrl() + '/vapid')).json();
  let sub = await reg.pushManager.getSubscription();
  if (sub && sub.options && sub.options.applicationServerKey) {
    const old = new Uint8Array(sub.options.applicationServerKey), now = puB64(key);
    if (old.length !== now.length || old.some((b, i) => b !== now[i])) { await sub.unsubscribe(); sub = null; }
  }
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: puB64(key) });
  const P = puSet({ ok: true });
  await puPost('/sub', { sub: sub.toJSON(), prefs: puPrefs(P) });
  pushDay(true);
}

// feat-timer.js 가 부름: 타이머 끝 시각 예약 (null = 취소)
function pushTimer(t) {
  const P = puGet(); if (!P.ok || !puUrl()) return;
  puPost('/timer', { t: t && P.tm ? t : null }).catch(e => console.warn('pushTimer', e));
}
// 이번 주(월~오늘) 날짜별 합계(분) — 열품타 키 없는 위젯이 주간 합계를 보여 주는 데 씀
function puWeek() {
  const out = {};
  try {
    const today = atDayOf(Date.now()), mon = addDays(today, -((new Date(today + 'T00:00:00Z').getUTCDay() + 6) % 7));
    const base = (typeof raw !== 'undefined' && raw) || { tls: {}, wide: {}, me: {}, end: today };
    const m = atMerge(base);
    ((m.r.wide && m.r.wide.daily) || []).forEach(d => { const k = String(d.date).slice(0, 10); if (k >= mon && k <= today) out[k] = Math.round(d.study_minutes || 0); });
    Object.entries(m.byDay || {}).forEach(([k, o]) => { if (k >= mon && k <= today && out[k] == null) out[k] = Math.round(o.minutes); });
    const t = tmToday().total; if (t > (out[today] || 0)) out[today] = Math.round(t);
  } catch (e) { console.warn('puWeek', e); }
  return out;
}
// 타이머 알림을 누르는 순간 폰에서 직접 띄움(서버·Apple 전달을 안 거쳐 즉시). 스위치 '⚡ 즉시'가 켜져 있을 때만, 서버는 그동안 이 알림을 안 보냄
let puLiveKey = null;
function pushLiveLocal() {
  const P = puGet(); if (!P.live || !P.liveLocal || !puCan() || Notification.permission !== 'granted') return;
  const st = typeof tmGet === 'function' ? tmGet() : null;
  if (!st) { puLiveKey = null; return pushLiveClose(); }
  const key = (st.on ? '1' : '0') + (st.on ? st.s : st.bs); if (key === puLiveKey) return; puLiveKey = key;
  const since = st.on ? st.s : st.bs, d = new Date(since + 9 * 3600e3), clock = d.toISOString().slice(11, 16);
  let tot = 0, goal = 0, brk = 0;
  try { tot = Math.floor(tmToday().total); } catch {}
  try { goal = typeof dayGoal === 'function' && typeof data !== 'undefined' && data ? dayGoal(data, atDayOf(Date.now())) : goals().daily; } catch { try { goal = goals().daily; } catch {} }
  try { brk = typeof tmBrkToday === 'function' ? tmBrkToday() : 0; } catch {}
  const hmT = m => m < 60 ? `${m}분` : `${Math.floor(m / 60)}시간${m % 60 ? ' ' + (m % 60) + '분' : ''}`;
  const dot = { '문법': '🔵', '단어': '🟢', '독해': '🟣', '수학': '🟠' }, ic = dot[Object.keys(dot).find(k => (st.sub || '').includes(k))] || '⚪';
  const pct = goal ? Math.min(100, Math.round(tot / goal * 100)) : null;
  const body = `⏱ ${hmT(tot)}${pct == null ? '' : ` (${pct}%)`}${st.on && brk > 0 ? ` · ☕ ${hmT(brk)}` : ''}`;
  const title = st.on ? `${ic} ${st.sub || '공부'} · ${clock}부터` : `☕ 쉬는 중 · ${clock}부터`;
  navigator.serviceWorker.ready.then(r => r.getNotifications({ tag: 'live' }).then(L => L.forEach(n => n.close())).catch(() => {})
    .then(() => r.showNotification(title, { body, tag: 'live', icon: './icons/icon-192.png', silent: !st.on, renotify: false, data: { tag: 'live' } }))).catch(e => console.warn('pushLiveLocal', e));
}
// 타이머 알림 한 줄(tag 'live'): 서버가 재는 동안 1분마다 같은 tag로 조용히 교체함. 쉬기·끝내기 때 앱이 직접 닫음
function pushLiveClose() {
  try { if (!('serviceWorker' in navigator)) return; navigator.serviceWorker.ready.then(r => r.getNotifications({ tag: 'live' }).then(L => L.forEach(n => n.close()))).catch(() => {}); } catch {}
}
// 오늘 합계·남은 할 일·지금 재는 과목 → 서버 (10분에 한 번, 앱을 내릴 때는 바로)
let puDayAt = 0;
function pushDay(force) {
  const P = puGet(); if (!P.ok || !puUrl()) return;
  if (!force && Date.now() - puDayAt < 10 * 60e3) return;
  puDayAt = Date.now();
  let goal = 0, total = 0, sub = {};
  try { goal = typeof dayGoal === 'function' && typeof data !== 'undefined' && data ? dayGoal(data, atDayOf(Date.now())) : goals().daily; } catch { try { goal = goals().daily; } catch {} }
  try { const T = tmToday(); total = T.total; sub = T.sub; } catch {}
  const st = typeof tmGet === 'function' ? tmGet() : null;
  let brk = 0; try { brk = typeof tmBrkToday === 'function' ? tmBrkToday() : 0; } catch {}
  const day = { date: atDayOf(Date.now()), total, goal: goal || 0, sub, brk, week: puWeek(), todo: SET.badge ? puTodo : undefined,
    cur: st ? { sub: st.sub, on: !!st.on, since: st.on ? st.s : st.bs } : null };
  puPost('/day', { day }).catch(e => console.warn('pushDay', e));
}
// 남은 할 일 개수: today.js 의 updateBadge 를 감싸서 받아 둠
let puTodo;
if (typeof updateBadge === 'function') {
  const _puBadge = updateBadge;
  updateBadge = function (n) { const ch = puTodo !== n; puTodo = n; _puBadge(n); if (ch) pushDay(); };
}

// ---- 설정 화면 '🔔 알림' 묶음 (맨 위). 예전 '🔔 앱 아이콘 숫자' 스위치도 여기로 옮김
function pushSettings() {
  const sb = $('setBody'); if (!sb || $('puGroup')) return;
  const P = puGet(), canBadge = 'setAppBadge' in navigator, can = puCan();
  const sw = (k, t, d) => `<div class="set-row"><div><div>${t}</div><div class="d">${d}</div></div><input type="checkbox" class="sw" data-pu="${k}" ${P[k] ? 'checked' : ''} aria-label="${t}"></div>`;
  const time = (k, v) => `<input type="time" class="pu-time" data-pu-t="${k}" value="${v}" aria-label="알림 시각">`;
  sb.insertAdjacentHTML('afterbegin', `<div class="set-group" id="puGroup"><h3>🔔 알림 <span class="d" style="font-weight:400">· 홈 화면 앱에서만 돼요</span></h3>
    ${sw('tm', '⏱ 타이머 끝·쉬는 시간 끝', `집중 목표(설정 › 목표 집중 길이)·쉬는 시간 ${tmBreak()}분이 되면`)}
    ${sw('live', '⏱ 타이머 알림 한 줄', '시작·쉬기·다시 시작할 때 잠금 화면에 "🔵 문법 공부 중 · 02:07부터"를 한 번 띄워요. 지금 시간은 위젯이 보여 줘요')}
    ${sw('liveLocal', '⚡ 알림 즉시(폰에서 직접)', '켜면 시작·쉬기를 누르는 순간 폰이 바로 띄워요. 앱이 열려 있을 때 배너가 안 뜨면 꺼 주세요(서버가 보내요, 30초쯤 늦음)')}
    ${sw('am', '☀️ 아침 계획', `매일 ${time('amAt', P.amAt)} · 오늘 할 일 개수·목표`)}
    ${sw('pm', '🌙 목표 남음', `매일 ${time('pmAt', P.pmAt)} · 하루 목표를 못 채웠을 때만`)}
    <div class="set-row"><div><div>🔴 아이콘 숫자</div><div class="d">${canBadge ? '오늘 남은 할 일 개수. 알림이 올 때도 바뀌어요' : '이 브라우저에선 안 돼요. 아이폰은 홈 화면에 추가한 앱(iOS 16.4 이상)에서 돼요'}</div></div>
      <input type="checkbox" class="sw" id="sBadge" ${SET.badge ? 'checked' : ''} ${canBadge ? '' : 'disabled'} aria-label="앱 아이콘 숫자"></div><div id="badgeMsg"></div>
    <div class="set-row last" style="flex-wrap:wrap"><div style="flex:1 1 100%"><div>알림 서버 주소</div><div class="d">Cloudflare 무료 서버(…workers.dev). 한 번만 넣으면 돼요</div>
      <input type="url" class="pu-in" id="puUrl" placeholder="https://ypt-push.○○○.workers.dev" value="${esc(P.url || '')}" autocomplete="off"></div>
      <div class="bk-btns" style="margin-top:8px"><button class="btn" id="puOn">${P.ok ? '다시 연결' : '알림 켜기'}</button>${P.ok ? '<button class="btn" id="puTest">시험 알림</button><button class="btn" id="puWdg">📋 위젯 연결 주소 복사</button>' : ''}</div></div>
    <div class="pu-msg" id="puMsg">${!can ? '<div class="step"><span>지금 화면에선 알림을 못 켜요. Safari 공유 › 홈 화면에 추가한 앱에서 열어 주세요.</span></div>' : P.ok ? '<div class="step"><span>✓ 알림이 켜져 있어요. 정한 시각보다 1분쯤 늦게 올 수 있어요.</span></div>' : ''}</div></div>`);
  const msg = t => { $('puMsg').innerHTML = `<div class="step"><span>${t}</span></div>`; };
  sb.querySelectorAll('[data-pu]').forEach(x => x.onchange = () => { const Q = puSet({ [x.dataset.pu]: x.checked }); if (Q.ok) puPost('/prefs', { prefs: puPrefs(Q) }).catch(() => {}); });
  sb.querySelectorAll('[data-pu-t]').forEach(x => x.onchange = () => { if (!/^\d\d:\d\d$/.test(x.value)) return; const Q = puSet({ [x.dataset.puT]: x.value }); if (Q.ok) puPost('/prefs', { prefs: puPrefs(Q) }).catch(() => {}); });
  $('puUrl').onchange = e => { const v = e.target.value.trim(); if (v && !/^https:\/\//.test(v)) { msg('https:// 로 시작하는 주소를 넣어 주세요'); return; } puSet({ url: v, ok: false }); };
  $('puOn').onclick = async () => {
    const v = $('puUrl').value.trim(); if (v) puSet({ url: v });
    msg('연결하는 중…');
    try { await puSubscribe(); document.getElementById('puGroup').remove(); pushSettings(); $('puMsg').innerHTML = '<div class="step"><span>✓ 켰어요! \'시험 알림\'으로 잠금 화면에 오는지 확인해 보세요.</span></div>'; }
    catch (e) { msg(esc(e.message || String(e))); }
  };
  const wd = $('puWdg'); if (wd) wd.onclick = async () => {
    const link = `${puUrl()}/day?uid=${puUid()}`;
    try { await navigator.clipboard.writeText(link); msg('✓ 복사했어요. Scriptable에서 공부통계 위젯을 한 번 실행하고 3번째 칸에 붙여 넣으면 위젯에 앱 타이머 시간도 보여요.'); }
    catch { msg('이 주소를 길게 눌러 복사해 주세요: ' + esc(link)); }
  };
  const t = $('puTest'); if (t) t.onclick = async () => { try { const r = await puPost('/test', {}); msg(r.ok ? '✓ 보냈어요. 몇 초 안에 와요.' : `보내지 못했어요(${r.status || r.error}). '다시 연결'을 눌러 주세요.`); } catch (e) { msg('서버에 닿지 않아요: ' + esc(e.message)); } };
  $('sBadge').onchange = async e => {
    const on = e.target.checked;
    if (!on) { saveSet({ badge: false }); try { await navigator.clearAppBadge(); } catch {} pushDay(true); return; }
    let perm = 'granted';
    if ('Notification' in window && Notification.permission !== 'granted') { try { perm = await Notification.requestPermission(); } catch { perm = 'denied'; } }
    if (perm !== 'granted') { e.target.checked = false; $('badgeMsg').innerHTML = '<div class="step"><span>알림 허용이 꺼져 있어서 숫자를 띄울 수 없어요. 아이폰 설정 › 알림 › 공부통계에서 켜 주세요.</span></div>'; return; }
    saveSet({ badge: true }); if (typeof data !== 'undefined' && data && typeof renderTodayList === 'function') renderTodayList(data);
    $('badgeMsg').innerHTML = '<div class="step"><span>✓ 켰어요. 앱을 열 때와 알림이 올 때 숫자가 바뀌어요.</span></div>';
    pushDay(true);
  };
}
