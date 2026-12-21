// 공부통계 알림 서버 (Cloudflare Workers 무료) — 2026-12-21
// 하는 일
//  1) 앱이 알려 준 '타이머 끝 시각'이 되면 잠금 화면 알림을 보냄 (1분마다 깨어나 확인)
//  2) 아침 계획(기본 08:00)·밤 목표 남음(기본 22:00) 알림 (한국 시간)
//  3) 알림을 보낼 때 앱 아이콘 숫자(남은 할 일)도 같이 바꿈
//  3-2) 타이머 시작·쉬기·재개 때 '🔵 문법 공부 중 · 02:07부터' 알림 한 번(설정 live 스위치). 1분마다 갱신은 아이폰에서 쌓여 안 함
//  4) 오늘 공부 합계·지금 재는 과목을 적어 두고 Scriptable 위젯이 읽게 함 (GET /day)
// 만드는 법: /mnt/project-files/notes/알림서버-만들기.md (Cloudflare 화면에서 이 파일을 통째로 붙여 넣기)
// 필요한 것: KV 이름공간 하나를 'KV' 이름으로 연결 + 크론 트리거 '*/5 * * * *' (5분마다: 아침·밤·타이머 끝 알림용. 시작·쉬기 알림은 앱이 /day 를 보낼 때 바로 나감)
// 비밀 키는 따로 넣을 필요 없음: 처음 불릴 때 서버가 VAPID 키를 만들어 KV 에 저장함
// 무료 한도 안: 크론 1분마다 KV 읽기 1번(하루 1,440번 / 한도 10만), 쓰기는 바뀔 때만

const SUBJECT = 'https://gla132.github.io/ypt-stats/';
const KST = 9 * 3600e3;
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type' };
const json = (o, st = 200) => new Response(JSON.stringify(o), { status: st, headers: Object.assign({ 'Content-Type': 'application/json' }, CORS) });

// ---- base64url
const b64u = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = s => { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return Uint8Array.from(atob(s), c => c.charCodeAt(0)); };
const enc = s => new TextEncoder().encode(s);
const cat = (...a) => { const n = a.reduce((x, y) => x + y.length, 0), o = new Uint8Array(n); let i = 0; a.forEach(x => { o.set(x, i); i += x.length; }); return o; };

// ---- 저장 (KV 한 칸 'S' 에 전부: 쓰는 사람이 Yoon 한 명뿐이라)
async function load(env) { return (await env.KV.get('S', 'json')) || { users: {} }; }
async function save(env, S) { await env.KV.put('S', JSON.stringify(S)); }
async function vapid(env, S) {
  if (S.vapid) return S.vapid;
  const k = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  S.vapid = { pub: b64u(await crypto.subtle.exportKey('raw', k.publicKey)), priv: await crypto.subtle.exportKey('jwk', k.privateKey) };
  await save(env, S);
  return S.vapid;
}

// ---- 웹 푸시 보내기 (RFC 8291 aes128gcm 암호화 + RFC 8292 VAPID)
async function hkdf(salt, ikm, info, bytes) {
  const key = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, key, bytes * 8));
}
async function encrypt(sub, payload) {
  const uaPub = unb64u(sub.keys.p256dh), auth = unb64u(sub.keys.auth);
  const as = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const asPub = new Uint8Array(await crypto.subtle.exportKey('raw', as.publicKey));
  const uaKey = await crypto.subtle.importKey('raw', uaPub, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: uaKey }, as.privateKey, 256));
  const ikm = await hkdf(auth, shared, cat(enc('WebPush: info\0'), uaPub, asPub), 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(salt, ikm, enc('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdf(salt, ikm, enc('Content-Encoding: nonce\0'), 12);
  const key = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, key, cat(enc(payload), new Uint8Array([2]))));
  const head = new Uint8Array(21); head.set(salt, 0); new DataView(head.buffer).setUint32(16, 4096); head[20] = 65;
  return cat(head, asPub, ct);
}
async function jwt(V, aud) {
  const h = b64u(enc(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const c = b64u(enc(JSON.stringify({ aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: SUBJECT })));
  const key = await crypto.subtle.importKey('jwk', V.priv, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, enc(`${h}.${c}`));
  return `${h}.${c}.${b64u(sig)}`;
}
async function send(V, sub, msg) {
  const url = new URL(sub.endpoint);
  const body = await encrypt(sub, JSON.stringify(msg));
  const r = await fetch(sub.endpoint, { method: 'POST', body, headers: {
    'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: '3600', Urgency: 'high',
    Authorization: `vapid t=${await jwt(V, url.origin)}, k=${V.pub}` } });
  return r.status;   // 201 = 보냄, 404·410 = 구독이 사라짐
}

// ---- 한국 시간
const kstNow = () => new Date(Date.now() + KST);
const hhmm = d => d.toISOString().slice(11, 16);
const studyDay = () => new Date(Date.now() + KST - 5 * 3600e3).toISOString().slice(0, 10);   // 오전 5시 기준 공부 날
const hmTxt = m => m < 60 ? `${m}분` : `${Math.floor(m / 60)}시간${m % 60 ? ' ' + (m % 60) + '분' : ''}`;

// 1분마다: 보낼 알림 모으기
function due(u, now) {
  const out = [], P = u.prefs || {}, D = u.day || {}, today = studyDay(), t = hhmm(kstNow());
  const badge = D.date === today ? D.todo : undefined;
  if (u.timer && u.timer.at <= now && P.tm !== false) {
    const T = u.timer;
    out.push(T.kind === 'break'
      ? { title: '⏰ 쉬는 시간 끝', body: `${T.min}분 쉬었어요. ${T.sub || ''} 다시 시작해요!`, tag: 'tm', badge }
      : { title: `⏰ ${T.sub || '공부'} ${T.min}분 집중 완료`, body: '잘했어요! 잠깐 쉬어도 돼요. 쉬기를 누르면 쉬는 시간도 재요.', tag: 'tm', badge });
    u.timer = null;
  }
  // 타이머 알림(tag 'live'): 아이폰은 같은 tag 로 조용히 바꾸거나 옛 알림을 닫는 게 안 돼서 쌓임 → 1분마다 보내지 않고
  // 상태가 바뀔 때(시작·쉬기·다시 시작)만 한 번 보냄. 시간은 '몇 분째'가 아니라 시작 시각으로 적어 낡아도 틀리지 않게 함. 지금 시간은 위젯이 보여 줌
  const C = D.cur, live = P.live === true && P.liveLocal === false && D.date === today && C && now - C.since < 8 * 3600e3;
  const key = live ? `${C.on ? 1 : 0}${C.since}` : null;
  if (live && u.liveFor !== key) {
    const dot = { '문법': '🔵', '단어': '🟢', '독해': '🟣', '수학': '🟠' }, sub = C.sub || '공부';
    const ic = dot[Object.keys(dot).find(k => sub.includes(k))] || '⚪';
    const clock = hhmm(new Date(C.since + KST));
    const tot = Math.floor(D.total || 0);
    const pct = D.goal ? Math.min(100, Math.round(tot / D.goal * 100)) : null;
    const brk = Math.floor(D.brk || 0);
    const l2 = `⏱ ${hmTxt(tot)}${pct == null ? '' : ` (${pct}%)`}${brk > 0 ? ` · ☕ ${hmTxt(brk)}` : ''}`;
    out.push({ title: C.on ? `${ic} ${sub} · ${clock}부터` : `☕ 쉬는 중 · ${clock}부터`,
      body: l2, tag: 'live', silent: !C.on, badge });
    u.liveFor = key;
  } else if (!live && u.liveFor) u.liveFor = null;
  if (P.am && t >= (P.amAt || '08:00') && t < '12:00' && u.sentAm !== today) {
    u.sentAm = today;
    const n = D.date === today ? D.todo : D.todoNext;
    out.push({ title: '☀️ 오늘 공부 계획', body: `${n != null ? `오늘 할 일 ${n}개` : '오늘 할 일을 확인해요'}${D.goal ? ` · 목표 ${hmTxt(D.goal)}` : ''}. 첫 과목부터 시작해요!`, tag: 'am', badge });
  }
  if (P.pm && t >= (P.pmAt || '22:00') && u.sentPm !== today) {
    u.sentPm = today;
    if (D.date === today && D.goal && (D.total || 0) < D.goal)
      out.push({ title: '🌙 오늘 목표까지', body: `${hmTxt(D.goal - (D.total || 0))} 남았어요 (지금 ${hmTxt(D.total || 0)}). 조금만 더 해 볼까요?`, tag: 'pm', badge });
  }
  return out;
}

export default {
  async fetch(req, env, ctx) {
    if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
    const url = new URL(req.url), path = url.pathname.replace(/\/+$/, '') || '/';
    const S = await load(env);
    if (path === '/' ) return json({ ok: true, app: 'ypt-push', users: Object.keys(S.users).length });
    if (path === '/vapid') return json({ key: (await vapid(env, S)).pub });
    if (req.method === 'GET' && path === '/day') {
      const u = S.users[url.searchParams.get('uid') || ''];
      return u ? json(Object.assign({ now: Date.now() }, u.day || {})) : json({ error: 'no user' }, 404);
    }
    if (req.method !== 'POST') return json({ error: 'not found' }, 404);
    let b; try { b = await req.json(); } catch { return json({ error: 'bad json' }, 400); }
    const uid = String(b.uid || '').slice(0, 64);
    if (!/^[a-z0-9-]{12,64}$/i.test(uid)) return json({ error: 'bad uid' }, 400);
    const u = S.users[uid] = S.users[uid] || {};
    if (path === '/sub') { if (b.sub) u.sub = b.sub; if (b.prefs) u.prefs = b.prefs; }
    else if (path === '/prefs') u.prefs = b.prefs || {};
    else if (path === '/timer') u.timer = b.t && b.t.at ? b.t : null;
    else if (path === '/day') u.day = Object.assign({}, b.day, { at: Date.now() });
    else if (path === '/test') {
      if (!u.sub) return json({ error: 'no sub' }, 400);
      const st = await send(await vapid(env, S), u.sub, { title: '🔔 알림 시험', body: '잘 와요! 이제 잠금 화면에서 받아요.', tag: 'test', badge: (u.day || {}).todo });
      return json({ ok: st < 300, status: st });
    }
    else if (path === '/off') delete S.users[uid];
    else return json({ error: 'not found' }, 404);
    // 앱이 오늘 상태(시작·쉬기·재개 포함)를 알려 오면 크론(최대 1분)을 기다리지 않고 바로 알림을 보냄
    let msgs = [];
    if (path === '/day' && u.sub) msgs = due(u, Date.now());
    await save(env, S);
    if (msgs.length) ctx.waitUntil((async () => {
      for (const m of msgs) {
        const st = await send(await vapid(env, S), u.sub, m).catch(() => 0);
        if (st === 404 || st === 410) { const S2 = await load(env); if (S2.users[uid]) { delete S2.users[uid].sub; await save(env, S2); } break; }
      }
    })());
    return json({ ok: true });
  },
  async scheduled(ev, env, ctx) {
    const S = await load(env); if (!S.vapid) return;
    const now = Date.now(); let changed = false;
    for (const [uid, u] of Object.entries(S.users)) {
      if (!u.sub) continue;
      const before = JSON.stringify([u.timer, u.sentAm, u.sentPm, u.liveFor]);
      const msgs = due(u, now);
      if (JSON.stringify([u.timer, u.sentAm, u.sentPm, u.liveFor]) !== before) changed = true;
      for (const m of msgs) {
        const st = await send(S.vapid, u.sub, m).catch(() => 0);
        if (st === 404 || st === 410) { delete u.sub; changed = true; break; }
      }
    }
    if (changed) await save(env, S);
  },
};
