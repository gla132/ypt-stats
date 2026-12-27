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
const vxBlob = async (idx, [n, at, len]) => new Blob([(await vxPack(idx, n)).slice(at, at + len)], { type: 'audio/mpeg' });
async function vxWarm(words) {   // 곧 읽을 단어의 묶음을 미리 받아 둠
  const idx = await vxIndex(); if (!idx) return;
  for (const w of words) { const rec = idx.words[w.toLowerCase()]; if (rec) vxPack(idx, rec.en[0]).catch(() => {}); }
}
// 예전 '원본 발음 파일 넣기'로 기기에 저장한 것은 지워 공간을 비움
try { indexedDB.deleteDatabase('yp-voice'); } catch (x) {}

// ---- 재생 (소리는 한 번에 하나)
const vxAudio = new Audio();
let vxRun = 0, vxUrl = '', vxUtter = null, vxBusy = false;   // vxBusy: 음성을 받는 중 (자동 넘기기가 기다림)
function vxStop() {
  vxRun++; vxBusy = false; vxAudio.onended = vxAudio.onerror = null; vxAudio.pause();
  if (window.speechSynthesis) speechSynthesis.cancel();
}
// 폰은 누른 순간에 한 번 열어 둬야 나중에 저절로 재생됨
let vxOpened = false;
function vxUnlock() {
  if (vxOpened) return; vxOpened = true;
  vxAudio.src = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=';
  vxAudio.play().catch(() => {});
  if (window.speechSynthesis) speechSynthesis.speak(new SpeechSynthesisUtterance(''));
}
function vxTts(text, lang, run) {
  if (run !== vxRun || !text) return;
  if (!window.speechSynthesis) return;
  const u = vxUtter = new SpeechSynthesisUtterance(text);
  u.lang = lang; u.rate = lang === 'en-US' ? .9 : 1;
  const list = speechSynthesis.getVoices().filter(v => v.lang.replace('_', '-').startsWith(lang.slice(0, 2)));
  const v = list.find(v => v.voiceURI === vcOpt()[lang === 'en-US' ? 'vEn' : 'vKo'])
    || list.find(v => v.lang.replace('_', '-') === lang && v.localService) || list.find(v => v.lang.replace('_', '-') === lang) || list[0];
  if (v) u.voice = v;
  speechSynthesis.speak(u);
}
function vxPlayBlobs(blobs, run, fallback) {
  const next = i => {
    if (run !== vxRun || i >= blobs.length) return;
    if (vxUrl) URL.revokeObjectURL(vxUrl);
    vxUrl = URL.createObjectURL(blobs[i]);
    vxAudio.src = vxUrl;
    vxAudio.onended = () => next(i + 1);
    vxAudio.play().catch(() => { if (run === vxRun) fallback(); });
  };
  next(0);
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
  const run = vxRun;
  const tts = () => { if (run === vxRun) lang === 'en' ? vxTts(vxTextEn(card.t), 'en-US', run) : vxTts(vxTextKo(card.d), 'ko-KR', run); };
  if (vcOpt().orig === false) return tts();
  vxIndex().then(async idx => {
    const refs = idx && vxFind(idx.words[card.t.toLowerCase()], card, lang);
    if (run !== vxRun) return;
    if (!refs) return tts();
    vxBusy = true;
    const blobs = await Promise.all(refs.map(r => vxBlob(idx, r)));
    if (run === vxRun) { vxBusy = false; vxPlayBlobs(blobs, run, tts); }
  }).catch(() => { vxBusy = false; tts(); });
}

// ---- 목소리 설정 창 (시작 화면·학습 화면 ⚙ 에서 엶)
const VX_TRY = { s: 'MD33000 접두어', n: 1, t: 'abdicate', d: '퇴위하다, 포기하다' };
function vxVoiceList(lang) {
  const all = window.speechSynthesis ? speechSynthesis.getVoices() : [];
  return all.filter(v => v.lang.toLowerCase().startsWith(lang));
}
function vxSheetDraw() {
  const el = document.getElementById('vxSheet'); if (!el) return;
  const o = vcOpt();
  const sel = (key, lang, name) => `<label><span>${name}</span><select data-vx="${key}"><option value="">자동</option>${vxVoiceList(lang).map(v => `<option value="${vcEsc(v.voiceURI)}" ${v.voiceURI === o[key] ? 'selected' : ''}>${vcEsc(v.name)} (${vcEsc(v.lang)})</option>`).join('')}</select><button data-x="${lang}" aria-label="${name} 미리 듣기">▶</button></label>`;
  el.firstElementChild.innerHTML = `
    <div class="vx-head"><b>🔊 음성·목소리</b><button data-x="close" aria-label="닫기">✕</button></div>
    <button class="vx-sw" data-x="voice" role="switch" aria-checked="${o.voice}"><span>음성 저절로 읽기</span><i></i></button>
    <button class="vx-sw" data-x="orig" role="switch" aria-checked="${o.orig !== false}"><span>원본 음성 먼저 (접두어)</span><i></i></button>
    <button class="vx-try" data-x="try">▶ 원본 음성 들어 보기</button>
    <p>원본이 없는 단어를 읽는 기기 목소리</p>
    ${sel('vEn', 'en', '영어')}${sel('vKo', 'ko', '한국어')}
    ${vxVoiceList('en').length ? '' : '<p>이 기기에서 고를 수 있는 목소리를 찾지 못했어요.</p>'}`;
}
function vxSheetOpen() {
  if (document.getElementById('vxSheet')) return;
  const el = document.createElement('div');
  el.id = 'vxSheet'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', '음성·목소리');
  el.innerHTML = '<div class="vx-box"></div>';
  document.body.appendChild(el);
  el.addEventListener('click', e => {
    if (e.target === el) return vxSheetClose();
    const b = e.target.closest('button'); if (!b) return;
    const x = b.dataset.x;
    vxUnlock();
    if (x === 'close') return vxSheetClose();
    if (x === 'voice' || x === 'orig') { vxStop(); vcSetOpt({ [x]: x === 'orig' ? vcOpt().orig === false : !vcOpt().voice }); vxSheetDraw(); el.querySelector(`[data-x="${x}"]`).focus(); if (typeof vcRender === 'function') vcRender(); }
    if (x === 'try') { vxStop(); const run = vxRun; vxIndex().then(async i => { const bl = await Promise.all(vxFind(i.words[VX_TRY.t], VX_TRY, 'en').map(r => vxBlob(i, r))); if (run === vxRun) vxPlayBlobs(bl, run, () => {}); }).catch(() => {}); }
    if (x === 'en' || x === 'ko') { vxStop(); x === 'en' ? vxTts('abdicate. to give up power', 'en-US', vxRun) : vxTts(VX_TRY.d, 'ko-KR', vxRun); }
  });
  el.addEventListener('change', e => { const k = e.target.dataset.vx; if (k) vcSetOpt({ [k]: e.target.value }); });
  el.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') vxSheetClose(); });
  ['touchstart', 'touchmove', 'pointerdown'].forEach(ev => el.addEventListener(ev, e => e.stopPropagation(), { passive: true }));
  vxSheetDraw();
  el.querySelector('[data-x="close"]').focus();
}
function vxSheetClose() { const el = document.getElementById('vxSheet'); if (el) { vxStop(); el.remove(); } }
addEventListener('popstate', vxSheetClose);
addEventListener('hashchange', vxSheetClose);
if (window.speechSynthesis && speechSynthesis.addEventListener) speechSynthesis.addEventListener('voiceschanged', vxSheetDraw);
