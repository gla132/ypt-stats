// 🔊 어휘 음성: MD33000 접두어 원본 음성(vocab/audio/) 먼저, 없으면 기기 읽어 주기(speechSynthesis)
// - vocab/audio/ 는 tools/make_audio.py 가 만듦: index.json(단어 → 위치) + p챕터.bin(MP3를 이어 붙인 묶음)
// - 묶음은 쓸 때 챕터 단위로 받고 sw.js 가 ypt-audio-v1 에 저장 (앱을 새로 올려도 남음) · 켜기/끄기는 yp-voc-opt.voice

// 읽어 줄 글 다듬기: 'cando(u)r' → candor, 'symmetric(al)' → symmetric, symmetrical
function vxTextEn(w) {
  const fix = {
    '(a)esthetic': 'aesthetic', 'infra(structure)': 'infrastructure', 'budget(bill)': 'budget bill', 'strata (pl)': 'strata',
    'galvanize,-ise': 'galvanize', 'oversea(s)': 'overseas', 'appal(l)': 'appall', 'brusque/brusk': 'brusque',
    'luster/lustre': 'luster', 'meager/meagre': 'meager', 'ambience/ ambiance': 'ambience', 'wear away / -down / -off / -out': 'wear away, wear down, wear off, wear out',
  };
  if (fix[w]) return fix[w];
  return w
    .replace(/^(.*), the$/, 'the $1')
    .replace(/\((u|e|l)\)/g, '')                        // 영국식 철자 끼움 글자는 빼고 미국식으로
    .replace(/([A-Za-z]+)\(al\)/g, '$1, $1al')
    .replace(/[()]/g, '')
    .replace(/\s*\/\s*/g, ', ')
    .trim();
}
function vxTextKo(m) {
  return m.replace(/\([^)]*↔[^)]*\)/g, '').replace(/↔\s*[A-Za-z]+/g, '')
    .replace(/~/g, '무엇 ').replace(/[\[\]()]/g, ' ').replace(/[;·\/=→]/g, ', ').replace(/\s+/g, ' ').trim();
}
const vxNorm = m => m.replace(/[\s;,·.]/g, '');

// ---- 원본 음성
let vxIndexP = null;
const vxIndex = () => vxIndexP || (vxIndexP = fetch('vocab/audio/index.json').then(r => { if (!r.ok) throw r.status; return r.json(); }).catch(() => { vxIndexP = null; return null; }));
const vxPacks = new Map();   // 챕터 → 묶음을 받는 중이거나 받은 것
function vxPack(idx, n) {
  if (!vxPacks.has(n)) {
    vxPacks.set(n, fetch(`vocab/audio/p${n}.bin?h=${idx.packs[n]}`).then(r => { if (!r.ok) throw r.status; return r.arrayBuffer(); })
      .catch(e => { vxPacks.delete(n); throw e; }));
    if (vxPacks.size > 8) vxPacks.delete(vxPacks.keys().next().value);
  }
  return vxPacks.get(n);
}
// 한 소리 = 묶음에서 잘라 낸 조각의 주소(blob:). 넘길 때 만들면 화면이 걸리니 미리 만들어 두고 다시 쓴다 (최근 40개만 유지)
const vxUrls = new Map();
async function vxBlob(idx, ref) {
  const [n, at, len] = ref, key = n + ':' + at;
  if (vxUrls.has(key)) { const u = vxUrls.get(key); vxUrls.delete(key); vxUrls.set(key, u); return u; }
  const u = URL.createObjectURL(new Blob([(await vxPack(idx, n)).slice(at, at + len)], { type: 'audio/mpeg' }));
  vxUrls.set(key, u);
  while (vxUrls.size > 40) { const [k, old] = vxUrls.entries().next().value; vxUrls.delete(k); if (old !== vxAudio.src) URL.revokeObjectURL(old); }
  return u;
}
// ---- 이 폰에만 넣은 교재 단어 음성(홈 '한 번에 넣기' → IndexedDB yp-vocpriv 'vo|세트|단어'): 있으면 영어 읽기에 이것을 먼저 씀
const vxPrivHas = new Map();   // 세트 id → 음성이 들어 있는지
async function vxPrivBlob(card) {
  try {
    if (typeof vcPrivReq !== 'function' || !card || !card.s) return null;
    if (!vxPrivHas.has(card.s)) vxPrivHas.set(card.s, vcPrivReq('readonly', st => st.get('vo|' + card.s)).then(m => !!(m && m.n), () => false));
    if (!await vxPrivHas.get(card.s)) return null;
    const key = 'p:' + card.s + '|' + card.t.toLowerCase();
    if (vxUrls.has(key)) { const u = vxUrls.get(key); vxUrls.delete(key); vxUrls.set(key, u); return u; }
    const buf = await vcPrivReq('readonly', st => st.get(`vo|${card.s}|${card.t.toLowerCase()}`));
    if (!buf) return null;
    const u = URL.createObjectURL(new Blob([buf], { type: 'audio/mpeg' }));
    vxUrls.set(key, u);
    while (vxUrls.size > 40) { const [k, old] = vxUrls.entries().next().value; vxUrls.delete(k); if (old !== vxAudio.src) URL.revokeObjectURL(old); }
    return u;
  } catch (e) { return null; }
}
// 곧 읽을 카드의 묶음·조각을 미리 준비. 첫 카드의 묶음이 오면 바로 끝나고(→ 읽기 시작), 나머지는 한가할 때 만듦
async function vxWarm(cards) {
  if (!cards.length) return;
  const priv = cards.map(c => vxPrivBlob(c));
  const idx = await vxIndex(); if (!idx) { await priv[0]; return; }
  const refs = card => ['en', 'ko'].flatMap(lang => vxFind(idx.words[card.t.toLowerCase()], card, lang) || []);
  const first = refs(cards[0]);
  await Promise.all([priv[0], first.length ? vxPack(idx, first[0][0]).catch(() => {}) : null]);
  const run = () => cards.forEach(c => refs(c).forEach(r => vxBlob(idx, r).catch(() => {})));
  window.requestIdleCallback ? requestIdleCallback(run, { timeout: 800 }) : setTimeout(run, 250);
}
// 예전 '원본 발음 파일 넣기'로 기기에 저장한 것은 지워 공간을 비움
try { indexedDB.deleteDatabase('yp-voice'); } catch (x) {}

// ---- 재생 (소리는 한 번에 하나)
// <audio> 요소를 쓰면 아이폰 잠금화면에 '열품타 통계' 재생 위젯이 떠서, Web Audio 로만 재생함(미디어 세션이 안 생김)
let vxCtx = null, vxSrc = null, vxPlaying = false;
const vxBufs = new Map();   // blob 주소 → 풀어 둔 소리
const vxAudio = { get paused() { return !vxPlaying; }, src: '' };   // 다른 파일이 '재생 중인가'만 봄
function vxCtxGet() {
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
  if (!vxCtx || vxCtx.state === 'closed') vxCtx = new AC();
  if (vxCtx.state === 'suspended') vxCtx.resume().catch(() => {});
  return vxCtx;
}
let vxRun = 0, vxUtter = null, vxBusy = false, vxSpoke = false;   // vxBusy: 음성을 받는 중 (자동 넘기기가 기다림)
const vxMuted = () => typeof vcOpt === 'function' && !vcOpt().voice;
function vxStop() {
  vxRun++; vxBusy = false;
  if (vxSrc) { const s = vxSrc; vxSrc = null; s.onended = null; try { s.stop(); } catch (x) {} try { s.disconnect(); } catch (x) {} }
  vxPlaying = false;
  if (vxMuted() && vxCtx) { const c = vxCtx; vxCtx = null; vxBufs.clear(); c.close().catch(() => {}); }   // 음소거면 오디오를 아예 해제
  if (vxSpoke && window.speechSynthesis) { vxSpoke = false; speechSynthesis.cancel(); }   // 기기 음성을 쓴 적 없으면 건드리지 않음(폰에서 느림)
}
const vxTalking = () => vxBusy || vxPlaying || !!(window.speechSynthesis && speechSynthesis.speaking);   // 소리 나는 중(받는 중 포함)
// 폰은 누른 순간에 한 번 열어 둬야 나중에 저절로 재생됨 (음소거면 아무것도 만들지 않음)
function vxUnlock() {
  if (vxMuted()) return;
  vxCtxGet();
  if (window.speechSynthesis && !vxOpened) { vxOpened = true; speechSynthesis.speak(new SpeechSynthesisUtterance('')); }
}
let vxOpened = false;
function vxTts(text, lang, run) {
  if (run !== vxRun || !text) return;
  if (!window.speechSynthesis) return;
  const u = vxUtter = new SpeechSynthesisUtterance(text);
  u.lang = lang; u.rate = lang === 'en-US' ? .9 : 1;
  const list = speechSynthesis.getVoices().filter(v => v.lang.replace('_', '-').startsWith(lang.slice(0, 2)));
  const v = list.find(v => v.lang.replace('_', '-') === lang && v.localService) || list.find(v => v.lang.replace('_', '-') === lang) || list[0];
  if (v) u.voice = v;
  vxSpoke = true; speechSynthesis.speak(u);
}
async function vxBuf(url) {
  let b = vxBufs.get(url); if (b) return b;
  const ab = await (await fetch(url)).arrayBuffer();
  b = await new Promise((ok, no) => { const r = vxCtx.decodeAudioData(ab, ok, no); if (r && r.then) r.then(ok, no); });
  vxBufs.set(url, b);
  while (vxBufs.size > 40) vxBufs.delete(vxBufs.keys().next().value);
  return b;
}
async function vxPlayBlobs(urls, run, fallback) {
  const ctx = vxCtxGet(); if (!ctx) return fallback();
  try {
    const bufs = [];
    for (const u of urls) { bufs.push(await vxBuf(u)); if (run !== vxRun) return; }
    const next = i => {
      if (run !== vxRun) return;
      if (i >= bufs.length) { vxSrc = null; vxPlaying = false; return; }
      const s = ctx.createBufferSource(); s.buffer = bufs[i]; s.connect(ctx.destination);
      s.onended = () => { if (run === vxRun) next(i + 1); };
      vxSrc = s; vxPlaying = true; s.start(0);
    };
    next(0);
  } catch (e) { if (run === vxRun) fallback(); }
}
// 이 카드에 맞는 원본 음성 (없으면 null → 기기 음성)
function vxFind(rec, card, lang) {
  if (!rec) return null;
  const x = card.s === 'MD33000 접두어' ? rec.ch[card.n] : null;
  if (lang === 'en') { const b = (x && x.en) || rec.en; return b ? [b] : null; }
  // 한국어는 앱의 뜻과 음성이 읽는 뜻이 같을 때만. 다르면 앱의 뜻을 기기 음성으로 읽음
  const m = vxNorm(card.d);
  const all = x ? [x.ko] : Object.values(rec.ch).map(c => c.ko);
  for (const ko of all) {
    const one = ko.find(y => vxNorm(y[0]) === m); if (one) return [one[1]];
    if (ko.length > 1 && [ko, [...ko].reverse()].some(l => vxNorm(l.map(y => y[0]).join('')) === m)) return ko.map(y => y[1]);
  }
  return null;
}
function vxSay(card, lang) {   // card {s,n,t,d}, lang 'en' | 'ko'
  vxStop();
  vxCtxGet();   // 누른 순간에 만들어 둠(폰은 나중에 만들면 소리가 막힘)
  const run = vxRun;
  const tts = () => { if (run === vxRun) lang === 'en' ? vxTts(vxTextEn(card.t), 'en-US', run) : vxTts(vxTextKo(card.d), 'ko-KR', run); };
  vxBusy = true;   // 소리를 찾는 동안 자동 넘기기가 기다림
  Promise.all([vxIndex(), lang === 'en' ? vxPrivBlob(card) : null]).then(async ([idx, mine]) => {
    const refs = !mine && idx && vxFind(idx.words[card.t.toLowerCase()], card, lang);
    if (run !== vxRun) return;
    if (!mine && !refs) { vxBusy = false; return tts(); }
    const blobs = mine ? [mine] : await Promise.all(refs.map(r => vxBlob(idx, r)));
    if (run !== vxRun) return;
    // 카드가 넘어가고 뒤집히는 움직임이 먼저 그려진 뒤에 소리를 시작 (소리 시작이 움직임을 붙잡지 않게)
    const go = () => { if (run === vxRun) { vxBusy = false; vxPlayBlobs(blobs, run, tts); } };
    document.hidden ? go() : requestAnimationFrame(() => setTimeout(go, 0));
  }).catch(() => { vxBusy = false; tts(); });
}
