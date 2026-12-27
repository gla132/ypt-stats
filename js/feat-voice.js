// 🔊 어휘 음성: 원본 단어장 음성(기기에 한 번 넣어 둠) 먼저, 없으면 기기 읽어 주기(speechSynthesis)
// - 원본 음성은 공개 저장소에 올리지 않고 IndexedDB yp-voice 에만 둠. 단어장 HTML(<script id="data">)에서 뽑음
// - 저장: 'w:'+소문자 단어 → {en:Blob, ch:{챕터:{en:Blob, ko:[[뜻,Blob]]}}}  · 켜기/끄기는 yp-voc-opt.voice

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

// ---- 저장소
let vxDbP = null;
const vxDb = () => vxDbP || (vxDbP = new Promise((ok, no) => {
  const r = indexedDB.open('yp-voice', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('a');
  r.onsuccess = () => ok(r.result); r.onerror = () => { vxDbP = null; no(r.error); };
}));
const vxReq = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const vxGet = async k => vxReq((await vxDb()).transaction('a').objectStore('a').get(k));
let vxHave = 0;   // 원본 음성이 들어 있는 단어 수
const vxCache = new Map();   // 곧 읽을 단어의 음성 (누르자마자 재생하려고 미리 꺼냄)
async function vxWarm(words) {
  if (!vxHave) return;
  for (const w of words) {
    const k = 'w:' + w.toLowerCase();
    if (!vxCache.has(k)) try { vxCache.set(k, (await vxGet(k)) || null); } catch (x) { return; }
    if (vxCache.size > 40) vxCache.delete(vxCache.keys().next().value);
  }
}

// ---- 원본 단어장 HTML 넣기: 100MB가 넘어도 조각으로 읽어 카드 하나씩 뽑음
async function vxParse(file, onCard) {
  const re = /"t":"(?:[^"\\]|\\.)*","cards":\[|\{"w":"(?:[^"\\]|\\.)*","m":"(?:[^"\\]|\\.)*","a":"[^"]*"(?:,"k":"[^"]*")?\}/g;
  const dec = new TextDecoder(), STEP = 2 << 20;
  let buf = '', ch = 0, n = 0;
  for (let at = 0; at < file.size; at += STEP) {
    buf += dec.decode(await file.slice(at, at + STEP).arrayBuffer(), { stream: true });
    let m, end = 0;
    re.lastIndex = 0;
    while ((m = re.exec(buf))) {
      end = re.lastIndex;
      if (m[0][0] === '"') ch++;
      else { onCard(ch, JSON.parse(m[0])); n++; }
    }
    buf = buf.slice(Math.max(end, buf.length - (4 << 20)));
    vxMsg(`음성 파일 읽는 중… ${Math.min(100, Math.round((at + STEP) / file.size * 100))}%`);
  }
  return n;
}
const vxBlob = b => new Blob([Uint8Array.from(atob(b), c => c.charCodeAt(0))], { type: 'audio/mpeg' });
let vxMsgText = '';
function vxMsg(t) { vxMsgText = t; const e = document.getElementById('vxMsg'); if (e) e.textContent = t; }
async function vxImport(file) {
  try {
    const words = new Map();
    const n = await vxParse(file, (ch, c) => {
      const k = 'w:' + c.w.toLowerCase(), r = words.get(k) || { ch: {} };
      words.set(k, r);
      const x = r.ch[ch] || (r.ch[ch] = { ko: [] });
      if (c.a) { x.en = vxBlob(c.a); r.en = r.en || x.en; }
      if (c.k && !x.ko.some(y => y[0] === c.m)) x.ko.push([c.m, vxBlob(c.k)]);
    });
    if (!n) { vxMsg('이 파일에서는 음성을 찾지 못했어요. MD33000 음성 단어장 HTML을 골라 주세요.'); return; }
    const db = await vxDb(), tx = db.transaction('a', 'readwrite'), st = tx.objectStore('a');
    // 영어만 든 파일을 나중에 넣어도 먼저 넣은 한국어 음성은 남김
    for (const [k, r] of words) {
      const q = st.get(k);
      q.onsuccess = () => {
        const old = q.result;
        if (old) for (const i in old.ch) if (r.ch[i] && !r.ch[i].ko.length) r.ch[i].ko = old.ch[i].ko;
        st.put(r, k);
      };
    }
    await new Promise((ok, no) => { tx.oncomplete = ok; tx.onerror = tx.onabort = () => no(tx.error); });
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    vxCache.clear(); await vxCount();
    vxMsg(`원본 음성 ${words.size}단어를 이 기기에 넣었어요.`);
  } catch (x) {
    vxMsg('음성을 저장하지 못했어요. 기기 저장 공간을 확인해 주세요.');
  }
  vcRender();
}
async function vxCount() {
  try { vxHave = await vxReq((await vxDb()).transaction('a').objectStore('a').count()); } catch (x) { vxHave = 0; }
}
function vxPick() {
  const i = document.createElement('input');
  i.type = 'file'; i.accept = '.html,text/html';
  i.onchange = () => { if (i.files[0]) { vxMsg('음성 파일 읽는 중…'); vxImport(i.files[0]); } };
  i.click();
}
async function vxDrop() {
  if (!confirm('이 기기에 넣은 원본 음성을 지울까요? (단어와 기록은 그대로예요)')) return;
  (await vxDb()).transaction('a', 'readwrite').objectStore('a').clear();
  vxCache.clear(); vxHave = 0; vxMsg(''); vcRender();
}
const vxPanel = () => `<div class="vx-src"><button data-v="vximport">${vxHave ? `원본 음성 ${vxHave}단어 · 다시 넣기` : '원본 발음 파일 넣기'}</button>${vxHave ? '<button data-v="vxdrop">지우기</button>' : ''}<p id="vxMsg" role="status">${vcEsc(vxMsgText || (vxHave ? '' : '음성 단어장 HTML을 한 번 넣으면 원본 발음으로 읽어요. 없으면 기기 음성으로 읽어요.'))}</p></div>`;

// ---- 재생 (소리는 한 번에 하나)
const vxAudio = new Audio();
let vxRun = 0, vxUrl = '', vxUtter = null;
function vxStop() {
  vxRun++; vxAudio.onended = vxAudio.onerror = null; vxAudio.pause();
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
  if (!window.speechSynthesis) { vxMsg('이 브라우저는 읽어 주기를 지원하지 않아요.'); return; }
  const u = vxUtter = new SpeechSynthesisUtterance(text);
  u.lang = lang; u.rate = lang === 'en-US' ? .9 : 1;
  const list = speechSynthesis.getVoices().filter(v => v.lang.replace('_', '-').startsWith(lang.slice(0, 2)));
  const v = list.find(v => v.lang.replace('_', '-') === lang && v.localService) || list.find(v => v.lang.replace('_', '-') === lang) || list[0];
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
  const run = vxRun, k = 'w:' + card.t.toLowerCase();
  const tts = () => lang === 'en' ? vxTts(vxTextEn(card.t), 'en-US', run) : vxTts(vxTextKo(card.d), 'ko-KR', run);
  const go = rec => { if (run !== vxRun) return; const b = vxFind(rec, card, lang); b ? vxPlayBlobs(b, run, tts) : tts(); };
  if (!vxHave) go(null);
  else if (vxCache.has(k)) go(vxCache.get(k));
  else vxGet(k).then(go, () => go(null));
}
vxCount().then(() => { if (typeof vcRender === 'function') vcRender(); });
