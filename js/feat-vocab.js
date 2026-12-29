// 📚 어휘 학습: 검수한 단어장이 앱에 들어 있음(vocab/words.json). 학습 › 영어 맨 위 카드 + 스와이프 낱말카드
// - vocab/words.json {sets:[{id,name,ch:[{n,t?,w:[[단어,뜻]]}]}], read:[{name,s:[[단어,뜻,예문,해석]]}]} — 원본 md(프로젝트 english-learner/원본/14~20)를 검수해 만든 파일
// - 저장: yp-voc-st {세트id:{'단어|뜻':'k'|'l'}} (k 아는 단어, l 모르는 단어) · yp-voc-star {세트id:{'단어|뜻':1}} 별표 · yp-voc-sets 에는 '독해 담은 단어' 단어장만 · yp-voc-read-pos {f:분야,p:{분야:쪽}}
//         yp-voc-opt {shuffle,unknownOnly,back,tab,groups:[고른 목차],sel:{탭:[챕터]}} · yp-voc-ses5 (이어서 하기 최근 5개: 몇 번째인지만) · yp-voc-deck:<id> (묶음의 단어 목록·섞은 순서, 시작·섞기 때만 씀)
// - 목차 고르기는 전체 화면(#vcPick): 위에서 목차를 여러 개 고르고, 고른 목차만 챕터가 펼쳐짐. 여러 목차를 한 번에 학습
// - 목차 '숙어·어휘'는 words.json이 아니라 feat-roadmap.js의 카드(rmIdiomDeck). 아는·모르는 기록은 yp-voc-st 대신 복습 일정 yp-idiom
// - 기존 학습기 어휘(V1~V8)는 합치지 않고, 겹치는 표제어 옆에 '○○ 출제' 표시만 (vcMarkQuiz)

const vcGet = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch { return d; } };
const vcPut = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
const vcEsc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
let vcBase = null, vcBaseRead = [], vcLoadFail = false;   // 앱에 든 단어장·예문 (vcLoad)
const vcStored = () => vcGet('yp-voc-sets', []);
const VC_IDIOM = '숙어·어휘 카드';
function vcIdiomSets() {
  const D = typeof rmIdiomDeck === 'function' && rmIdiomDeck();
  return D ? [{ id: VC_IDIOM, name: VC_IDIOM, ch: D.ch, total: D.total }] : [];
}
const vcSets = () => [...(vcBase || []), ...vcIdiomSets(), ...vcStored().filter(s => s.id === VC_MINE)];
const vcOpt = () => Object.assign({ shuffle: false, unknownOnly: false, voice: true, size: 'm', back: false, esz: 's', ysz: 's', etym: false, syn: false, tab: '', sel: {} }, vcGet('yp-voc-opt', {}));
const vcSetOpt = o => vcPut('yp-voc-opt', Object.assign(vcOpt(), o));
let vcSt = vcGet('yp-voc-st', {});
const vcKey = w => w[0] + '|' + w[1];
const vcStatus = c => c.s === VC_IDIOM ? rmIdiomStatus(c.k) : (vcSt[c.s] || {})[c.k];
// 숙어·어휘 카드는 기록을 지우지 않음(v ''). 되돌리기는 vcUndo가 rmIdiomRestore로
function vcMark(c, v) { if (c.s === VC_IDIOM) { if (v) rmIdiomMark(c.k, v === 'k'); return; } const m = vcSt[c.s] = vcSt[c.s] || {}; if (v) m[c.k] = v; else delete m[c.k]; vcPut('yp-voc-st', vcSt); }

let vcStars = vcGet('yp-voc-star', {});
const vcStarred = c => !!(vcStars[c.s] || {})[c.k];
function vcStar(c) { const m = vcStars[c.s] = vcStars[c.s] || {}; if (m[c.k]) delete m[c.k]; else m[c.k] = 1; vcPut('yp-voc-star', vcStars); }
if (typeof BK_NAMES === 'object') BK_NAMES['yp-voc-star'] = '어휘 학습';

// ---- 예전에 이 기기 IndexedDB(yp-vocpriv)에 가져온 개인 단어장이 있으면 계속 보여 줌(읽기만). 파일 가져오기·지우기 버튼은 없앰.
// 같은 id 의 세트는 이 파일 것으로 바뀌고(아는·모르는 기록 yp-voc-st 는 그대로 이어짐), 없는 id 는 뒤에 붙음. 지우면 앱에 든 것만 남음
const vcPrivDB = () => new Promise((res, rej) => { const r = indexedDB.open('yp-vocpriv', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
const vcPrivReq = (mode, f) => vcPrivDB().then(db => new Promise((res, rej) => { const t = db.transaction('kv', mode), q = f(t.objectStore('kv')); t.oncomplete = () => { db.close(); res(q && q.result); }; t.onerror = t.onabort = () => { db.close(); rej(t.error); }; }));
const vcPrivGet = () => vcPrivReq('readonly', st => st.get('sets')).catch(() => null);
const vcPrivOK = d => d && Array.isArray(d.sets) && d.sets.length && d.sets.every(s => s && s.id && Array.isArray(s.ch) && s.ch.every(c => c && Array.isArray(c.w)));
let vcPrivHas = false;
function vcPrivMerge(d) {
  vcPrivHas = !!(vcPrivOK(d) && d.sets.length);
  if (!vcPrivHas) return;
  const own = new Map(d.sets.map(s => [s.id, s]));
  vcBase = [...vcBase.map(s => own.get(s.id) || s), ...d.sets.filter(s => !vcBase.some(b => b.id === s.id))];
}
let vcBk = null;     // 이 폰에만 넣은 교재 어원·동의어 {w:{단어:{pre,root,o,y,a,der,rel…}}, pre, nu} (IndexedDB 'etym', 교재 사진 묶음). 기존 자료와 다르면 이것이 우선
let vcAnto = null;   // 이 폰에만 넣은 교재 반의어 {w:{단어:[반의어…]}, m:{반의어:뜻}} (홈 '한 번에 넣기'가 IndexedDB 'anto' 에 저장)
async function vcPrivLoad() {
  vcPrivMerge(await vcPrivGet());
  try { const a = await vcPrivReq('readonly', st => st.get('anto')); vcAnto = a && a.w ? a : null; } catch (x) { vcAnto = null; }
  try { const b = await vcPrivReq('readonly', st => st.get('etym')); vcBk = b && b.w ? b : null; } catch (x) { vcBk = null; }
}
const vcCount = s => s.total != null ? s.total : s.ch.reduce((a, c) => a + c.w.length, 0);

async function vcLoad() {
  try {
    const r = await fetch('vocab/words.json'); if (!r.ok) throw new Error(r.status);
    const d = await r.json(); vcBase = d.sets; vcBaseRead = d.read; vcLoadFail = false;
    await vcPrivLoad();
    // 예전에 직접 넣은 md는 지워 저장 공간을 비움 (아는·모르는 단어 기록 yp-voc-st 는 그대로 이어짐)
    const mine = vcStored().filter(s => s.id === VC_MINE);
    if (mine.length !== vcStored().length) vcPut('yp-voc-sets', mine);
    localStorage.removeItem('yp-voc-read');
  } catch (x) { vcLoadFail = true; }
  vcRender(); vcMarkQuiz();
}

// ---- 단어장(탭)과 고른 챕터
const vcIsMD = s => /^MD33000/i.test(s.name);
const vcName = s => s.name.replace(/^VOCABIBLE.*/i, '보카바이블');   // 화면에 쓰는 이름 (세트 id는 그대로라 기록이 이어짐)
// 단어장 하나 = 탭 하나 (MD33000 빈출어와 접두어도 따로)
function vcTabs() {
  return vcSets().map(s => ({ id: s.id, label: vcName(s).replace(/^MD33000\s*/i, '') || s.name, sets: [s] }));
}
function vcTab() { const tabs = vcTabs(), id = vcOpt().tab; return tabs.find(t => t.id === id) || tabs.find(t => t.sets.some(s => s.id === id)) || tabs[0]; }
const vcChName = (tab, n) => { for (const s of tab.sets) { const c = s.ch.find(c => c.n === n); if (c && c.t) return c.t; } return ''; };
const vcChapters = tab => [...new Set(tab.sets.flatMap(s => s.ch.map(c => c.n)))].sort((a, b) => a - b);
// 고른 적이 없으면: 아무것도 고른 적 없는 처음에만 첫 단어장 1챕터
function vcSel(tab) {
  const all = vcChapters(tab), sel = vcOpt().sel, s = sel[tab.id];
  if (s) return s.filter(n => all.includes(n));
  if (tab.id === VC_IDIOM) return [1];   // 처음 고르면 '오늘 카드'
  return !Object.keys(sel).length && tab.id === (vcTabs()[0] || {}).id ? all.slice(0, 1) : [];
}
function vcSaveSel(tab, list) {
  const sel = vcOpt().sel, first = vcTabs()[0];
  if (first && !Object.keys(sel).length) sel[first.id] = vcSel(first);   // 처음 보이던 1챕터 선택이 사라지지 않게
  sel[tab.id] = list; vcSetOpt({ sel });
}
const vcCard = (s, c, w) => ({ s: s.id, n: c.n, k: w[2] || vcKey(w), t: w[0], d: w[1] });
// 숙어·어휘 카드는 '오늘'과 책 챕터에 같은 카드가 있어 한 번만 담음
const vcUniq = list => { const seen = new Set(); return list.filter(c => { const id = c.s + '\u0001' + c.k; return !seen.has(id) && seen.add(id); }); };
function vcCards(tab, nums) {
  const want = new Set(nums), out = [];
  tab.sets.forEach(s => s.ch.forEach(c => { if (want.has(c.n)) c.w.forEach(w => out.push(vcCard(s, c, w))); }));
  return vcUniq(out);
}

// ---- 목차(큰 묶음): 위 칸에서 여러 개 고름. MD33000 안에 빈출어·접두어
const vcWords = list => list.reduce((a, t) => a + t.sets.reduce((x, s) => x + vcCount(s), 0), 0);
function vcGroups() {
  const tabs = vcTabs(), of = re => tabs.filter(t => re.test(t.id));
  const v = of(/^V[1-6]0[12]( TEST)?$/), read = of(/^독해 파트별/), rdbk = of(/^독해 교재 단어/), freq = of(/^빈출 파트별/), mine = tabs.filter(t => t.id === VC_MINE);
  const idiom = of(/^숙어·어휘 카드$/), D = idiom.length && rmIdiomDeck();
  return [
    { id: 'md33', name: 'MD33000', tabs: of(/^MD33000/i), sub: '빈출어·접두어' },
    { id: 'mdsn', name: 'MD 수능', tabs: of(/^MD 수능/) },
    { id: 'voca', name: '보카바이블', tabs: of(/^VOCABIBLE/i) },
    { id: 'topic', name: '주제별 핵심', tabs: of(/^주제별 핵심/), sub: '6분야' },
    { id: 'vser', name: 'V101~601', tabs: v, sub: v.length > 3 ? `${v.length}권` : `지금 ${v.map(t => t.id).join('·')}` },
    { id: 'read', name: '독해 파트별', tabs: read, sub: read[0] ? `${vcChapters(read[0]).length}분야` : '' },
    { id: 'rdbk', name: '독해 교재 단어', tabs: rdbk, sub: rdbk[0] ? `${vcChapters(rdbk[0]).length}챕터` : '' },   // 선행반 독해 교재 챕터 1~5 (학습기 독해 R9와 같은 챕터)
    { id: 'freq', name: '빈출 파트별', tabs: freq },   // 원본 파일이 오면 '빈출 파트별 …' 세트로 넣으면 켜짐
    { id: 'idiom', name: '숙어·어휘', tabs: idiom, sub: D ? `오늘 ${D.list.length}장` : '' },
    ...(mine.length ? [{ id: 'mine', name: '담은 단어', tabs: mine }] : []),
  ].map(g => Object.assign(g, { sub: !g.tabs.length ? '준비 중' : g.sub || `${vcWords(g.tabs)}단어` }));
}
function vcChosen() {   // 고른 목차 id
  const groups = vcGroups().filter(g => g.tabs.length), saved = vcOpt().groups;
  if (saved) return saved.filter(id => groups.some(g => g.id === id));
  const tab = vcTab(), g = groups.find(g => g.tabs.some(t => tab && t.id === tab.id)) || groups[0];
  return g ? [g.id] : [];
}
const vcOpenTabs = () => { const on = vcChosen(); return vcGroups().filter(g => on.includes(g.id)).flatMap(g => g.tabs); };
const vcShort = (tab, sel) => {
  if (tab.id === VC_IDIOM) return `숙어·어휘 ${sel.length > 2 ? `${sel.length}묶음` : sel.map(x => vcChName(tab, x)).join('·')}`;
  const all = vcChapters(tab), named = vcChName(tab, sel[0]);
  const run = sel.length > 2 && sel[sel.length - 1] - sel[0] === sel.length - 1;
  return `${tab.label} ${sel.length === all.length && sel.length > 1 ? '전체' : named ? (sel.length > 2 ? `${sel.length}분야` : sel.map(x => vcChName(tab, x)).join('·')) : run ? `${sel[0]}~${sel[sel.length - 1]}` : sel.length > 4 ? `${sel.length}개` : sel.join('·')}`;
};
// 여러 단어장을 합칠 때 '순서대로' = 접두어 1챕터 → 빈출어 1챕터 → 접두어 2챕터 … 번갈아. 챕터가 더 많은 쪽은 남은 것을 이어서.
// 단어 한 개씩 번갈아로 바꾸려면 VC_MIX_BY 를 'word' 로
const VC_MIX_BY = 'chapter';
function vcMix(parts) {
  const order = [...parts].sort((a, b) => /접두어/.test(b.tab.id) - /접두어/.test(a.tab.id));
  const queues = order.map(p => VC_MIX_BY === 'word' ? vcCards(p.tab, p.sel).map(c => [c]) : p.sel.map(n => vcCards(p.tab, [n])));
  const out = [];
  for (let i = 0; queues.some(q => i < q.length); i++) queues.forEach(q => { if (q[i]) out.push(...q[i]); });
  return vcUniq(out);
}
function vcPicked() {   // 지금 고른 것 모두
  const parts = vcOpenTabs().map(tab => ({ tab, sel: vcSel(tab) })).filter(p => p.sel.length);
  const cards = vcMix(parts);
  const unknown = cards.filter(c => vcStatus(c) === 'l').length, n = vcOpt().unknownOnly ? unknown : cards.length;
  return { parts, cards, unknown, n };
}
function vcStartPicked() {
  const P = vcPicked(); if (!P.n) return;
  const cards = P.cards.filter(c => !vcOpt().unknownOnly || vcStatus(c) === 'l');
  vcSetOpt({ tab: P.parts[0].tab.id });   // 홈의 '어휘 이어서'는 첫 단어장 기준
  const title = P.parts.length > 2 ? `${P.parts.length}개 목차` : P.parts.map(p => vcShort(p.tab, p.sel)).join(' + ');
  vcStart(cards, title, 1);
}
const vcStartText = P => !P.parts.length ? '챕터를 고르세요' : !P.cards.length ? '오늘 카드를 다 했어요' : !P.n ? '모르는 단어가 없어요' : `▶ ${vcOpt().unknownOnly ? '모르는 ' : ''}${P.n}단어 ${P.parts.length > 1 ? '한번에 학습' : '학습'}`;

const vcResumeBtn = () => { const L = vcSesList(); return [...L.filter(x => x.pin), ...L.filter(x => !x.pin)].map(ses => `<div class="vc-resrow"><button class="vc-resume" data-v="resume" data-d="${ses.deck || ''}">이어서 하기 · ${vcEsc(ses.title)} ${ses.i + 1}/${vcSesLen(ses)}</button><button class="vc-pin" data-v="pin" data-d="${ses.deck || ''}" aria-pressed="${!!ses.pin}" aria-label="${ses.pin ? '고정 풀기' : '위에 고정'}">${ses.pin ? '⭐' : '☆'}</button></div>`).join(''); };

// ---- 학습 탭의 어휘 카드
function vcRender() {
  vcPickDraw();
  const box = document.getElementById('vcBody'); if (!box) return;
  if (!vcBase) {
    box.innerHTML = vcLoadFail ? '<p class="vc-empty">단어장을 불러오지 못했어요. 인터넷에 연결한 뒤 다시 눌러 주세요.</p><button class="vc-start" data-v="reload">다시 불러오기</button>' : '<p class="vc-empty">단어장을 불러오는 중…</p>';
    return;
  }
  // 이어서 하기(하던 게 있을 때)와 목차 고르기만. 시작·독해 연습·담은 단어 지우기는 목차 고르기 안
  // 12-27 B안: 지금 것·진도 → C안 버튼 줄(이어서 하기 | 목차 고르기) → 음성
  const P = vcPicked(), ses = vcSesList()[0], going = !!ses;
  const total = going ? vcSesLen(ses) : P.cards.length, seen = going ? ses.i : P.cards.filter(c => vcStatus(c)).length;
  const name = going ? ses.title : P.parts.length ? P.parts.map(p => vcShort(p.tab, p.sel)).join(' · ') : '목차를 골라 주세요';
  // 12-27 겹침 합치기 3: 퍼센트는 할 일 › 교재 진도표와 같은 숫자 하나만(교재와 이어진 단어장일 때). 이어져 있지 않으면 퍼센트를 안 보임
  let bk = null;
  try { const one = !going && P.parts.length === 1 && P.parts[0].tab; const st = one && typeof vbSet === 'function' ? vbSet(one.id) : null; bk = st ? vbBook(st, false) : null; } catch (e) { bk = null; }
  box.innerHTML = `
    <div class="ls-top"><div><b>${vcEsc(name)}</b><small>${total ? `${total}단어 중 ${seen}개 봤어요` : '여러 목차를 골라 한 번에'}</small></div>${bk && bk.total ? `<em title="할 일 › 교재 진도표와 같은 숫자">교재 ${Math.round(bk.done / bk.total * 100)}%</em>` : ''}</div>
    <div class="ls-btns"><button class="ls-go" data-v="${going ? 'resume' : P.n ? 'start' : 'pick'}">▶ 이어서 하기</button><button class="ls-alt" data-v="pick">목차 고르기</button></div>`;
}
function vcClick(e) {
  const b = e.target.closest('button'); if (!b) return;
  const v = b.dataset.v;
  if (v === 'reload') { vcLoadFail = false; vcRender(); vcLoad(); return; }
  if (v === 'start' || v === 'resume') vxUnlock();
  if (v === 'read') { if (vcReadSets().length) vcReadOpen(); return; }
  if (!vcTab()) return;
  if (v === 'pick') vcPickOpen();
  if (v === 'start') vcStartPicked();
  if (v === 'resume') vcResume();
}
function vcDropMine() {
  if (!confirm('담은 단어를 모두 지울까요?')) return;
  vcPut('yp-voc-sets', []);
  vcRender(); vcMarkQuiz();
}

// ---- 목차 고르기 전체 화면
const vcMore = new Set(), vcFold = new Set();   // 챕터 다 펼친 단어장, 접은 단어장
function vcPickOpen() {
  if (document.getElementById('vcPick')) return;
  const el = document.createElement('div');
  el.id = 'vcPick'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', '목차 고르기');
  el.innerHTML = `<div class="vp-top"><button data-v="close" aria-label="닫기">✕</button><b>목차 고르기 <small>여러 개</small></b><button data-v="read">📖 독해</button></div><div class="vp-list"></div><div class="vp-foot"></div>`;
  document.body.appendChild(el);
  el.addEventListener('click', vcPickClick);
  ['touchstart', 'touchmove'].forEach(ev => el.addEventListener(ev, e => e.stopPropagation(), { passive: true }));
  vcDrag(el);
  history.pushState({ vcp: 1 }, '');   // 폰 뒤로 가기 = 닫기
  document.documentElement.classList.add('vp-lock');
  vcPickDraw();
  el.querySelector('[data-v="close"]').focus();
}
function vcPickClose() {
  const el = document.getElementById('vcPick'); if (!el) return;
  if (el.vcOff) el.vcOff.abort();
  el.remove();
  document.documentElement.classList.remove('vp-lock');
  vcRender();
}
function vcSection(tab) {
  const nums = vcChapters(tab), sel = vcSel(tab), named = nums.some(x => vcChName(tab, x)), fold = vcFold.has(tab.id);
  const all = vcCards(tab, nums), known = all.filter(c => vcStatus(c) === 'k').length, unknown = all.filter(c => vcStatus(c) === 'l').length;
  // 접힌 상태: 첫 단어장은 두 줄, 나머지는 한 줄. 고른 챕터가 있는 줄까지는 보임
  const base = vcOpenTabs()[0].id === tab.id ? 10 : 5;
  const cut = Math.max(base, Math.ceil((Math.max(-1, ...sel.map(x => nums.indexOf(x))) + 1) / 5) * 5);
  const idiom = tab.id === VC_IDIOM;
  const can = !named && nums.length > base, shown = !can || vcMore.has(tab.id) ? nums : nums.slice(0, cut);
  const title = tab.id.startsWith('MD33000') ? `MD33000 · ${tab.label}` : tab.label;
  return `<section class="vp-sec" data-tab="${vcEsc(tab.id)}">
    <div class="vp-head"><button data-v="fold" aria-expanded="${!fold}" aria-label="${vcEsc(title)} ${fold ? '펼치기' : '접기'}">${fold ? '+' : '−'}</button><b>${vcEsc(title)}</b><small>${idiom ? `${tab.sets[0].total}장` : `${all.length}단어`}</small><span class="l" title="모르는 단어">${unknown || ''}</span><span class="k" title="아는 단어">${known || ''}</span></div>
    ${fold ? '' : `<div class="vc-grid${named ? ' named' : ''}">${shown.map(x => {
      const c = vcCards(tab, [x]), k = c.filter(w => vcStatus(w) === 'k').length, l = c.filter(w => vcStatus(w) === 'l').length;
      return `<button class="vc-ch" data-n="${x}" aria-pressed="${sel.includes(x)}" aria-label="${vcEsc(vcChName(tab, x) || '챕터 ' + x)}, ${c.length}단어 중 아는 단어 ${k}개, 모르는 단어 ${l}개">${vcEsc(vcChName(tab, x) || x)}<i style="width:${c.length ? k / c.length * 100 : 0}%"></i><u style="left:${c.length ? k / c.length * 100 : 0}%;width:${c.length ? l / c.length * 100 : 0}%"></u></button>`;
    }).join('')}</div>
    ${can && (shown.length < nums.length || vcMore.has(tab.id)) ? `<button class="vp-more" data-v="more">${vcMore.has(tab.id) ? '접기 ▴' : `${nums[shown.length]}~${nums[nums.length - 1]}챕터 펼치기 ▾`}</button>` : ''}${idiom ? rmIdiomTools() : ''}`}
  </section>`;
}
function vcPickDraw() {
  const el = document.getElementById('vcPick'); if (!el || !vcBase) return;
  const o = vcOpt(), on = vcChosen(), tabs = vcOpenTabs(), P = vcPicked(), list = el.querySelector('.vp-list'), y = list.scrollTop;
  const full = tabs.length && tabs.every(t => vcSel(t).length === vcChapters(t).length);
  el.querySelector('.vp-top [data-v="read"]').style.visibility = on.includes('read') ? '' : 'hidden';
  list.innerHTML = `
    ${vcResumeBtn()}
    ${(n => `<button class="vp-stars" data-v="stars" ${n ? '' : 'disabled'}>⭐ 별표 단어만 모아 보기 <b>${n}</b></button>`)(vcStarCards().length)}
    <div class="vp-groups" role="group" aria-label="목차">${vcGroups().map(g => `<button data-v="group" data-id="${g.id}" role="checkbox" aria-checked="${on.includes(g.id)}" ${g.tabs.length ? '' : 'disabled'}><b>${g.name}</b><i></i><small>${vcEsc(g.sub)}</small></button>`).join('')}</div>
    <div class="vp-row"><span>고른 목차만 아래에 · 누른 채 끌면 여러 개</span>${tabs.length ? `<button data-v="all">${full ? '전체 풀기' : '전체 선택'}</button>` : ''}</div>
    ${tabs.map(vcSection).join('') || '<p class="vc-empty">위에서 목차를 고르세요.</p>'}
    ${vcMine() && on.includes('mine') ? '<button class="vp-more" data-v="del">담은 단어 모두 지우기</button>' : ''}
`;
  list.scrollTop = y;
  el.querySelector('.vp-foot').innerHTML = `
    ${P.parts.length ? `<div class="vp-chips">${P.parts.map(p => `<button data-v="clear" data-id="${vcEsc(p.tab.id)}" aria-label="${vcEsc(vcShort(p.tab, p.sel))} 빼기">${vcEsc(vcShort(p.tab, p.sel))} ✕</button>`).join('')}</div>` : ''}
    <div class="vc-modes">
      <button data-v="order" aria-pressed="${!o.shuffle}">→ 순서대로</button>
      <button data-v="shuffle" aria-pressed="${o.shuffle}">🔀 섞기</button>
      <button data-v="unknown" aria-pressed="${o.unknownOnly}">모르는 것만 <b>${P.unknown}</b></button>
    </div>
    <button class="vc-start" data-v="start" ${P.n ? '' : 'disabled'}>${vcStartText(P)}</button>`;
}
function vcPickClick(e) {
  const b = e.target.closest('button'); if (!b) return;
  const v = b.dataset.v, o = vcOpt(), sec = b.closest('.vp-sec'), tab = sec && vcTabs().find(t => t.id === sec.dataset.tab);
  if (v === 'close') { if (history.state && history.state.vcp) history.back(); else vcPickClose(); return; }
  if (v === 'read') { if (vcReadSets().length) vcReadOpen(); return; }
  if (v === 'start') { vxUnlock(); vcStartPicked(); return; }
  if (v === 'stars') { vxUnlock(); vcStartStars(); return; }
  if (v === 'resume') { vxUnlock(); vcResume(b.dataset.d); return; }
  if (v === 'pin') { vcPinSes(b.dataset.d); vcPickDraw(); return; }
  if (v === 'del') { vcDropMine(); return; }
  if (b.closest('.vp-idiom')) { rmIdiomTool(v, b); return; }
  if (b.classList.contains('vc-ch')) {   // 손가락·마우스는 아래 vcDrag가 처리, 여기는 키보드(Enter·Space)
    if (e.detail) return;
    const x = +b.dataset.n, sel = vcSel(tab);
    vcSaveSel(tab, sel.includes(x) ? sel.filter(y => y !== x) : [...sel, x].sort((a, c) => a - c));
    vcRender(); document.querySelector(`#vcPick [data-tab="${CSS.escape(tab.id)}"] .vc-ch[data-n="${x}"]`).focus(); return;
  }
  if (v === 'group') { const on = vcChosen(), id = b.dataset.id; vcSetOpt({ groups: on.includes(id) ? on.filter(x => x !== id) : [...on, id] }); }
  if (v === 'all') { const tabs = vcOpenTabs(), full = tabs.every(t => vcSel(t).length === vcChapters(t).length); tabs.forEach(t => vcSaveSel(t, full ? [] : vcChapters(t))); }
  if (v === 'clear') vcSaveSel(vcTabs().find(t => t.id === b.dataset.id), []);
  if (v === 'fold') vcFold.has(tab.id) ? vcFold.delete(tab.id) : vcFold.add(tab.id);
  if (v === 'more') vcMore.has(tab.id) ? vcMore.delete(tab.id) : vcMore.add(tab.id);
  if (v === 'order') vcSetOpt({ shuffle: false });
  if (v === 'shuffle') vcSetOpt({ shuffle: true });
  if (v === 'unknown') vcSetOpt({ unknownOnly: !o.unknownOnly });
  vcRender();
}
addEventListener('keydown', e => { if (e.key === 'Escape' && document.getElementById('vcPick') && !document.getElementById('vcStudy') && !document.getElementById('vcRead')) history.back(); });

// ---- 챕터 끌어 고르기: 누른 챕터부터 지금 손가락이 있는 챕터까지 한 번에 (아래 줄까지)
// 마우스는 바로, 손가락은 잠깐(0.22초) 누르고 있거나 옆으로 밀면 시작. 바로 위아래로 밀면 화면 스크롤
function vcDrag(body) {
  let d = null;
  const grid = () => body.querySelector(`[data-tab="${CSS.escape(d.tab.id)}"] .vc-grid`);
  const chAt = (x, y) => {
    const g = grid(); if (!g) return null;
    const list = [...g.querySelectorAll('.vc-ch')], r = g.getBoundingClientRect();
    if (y > r.bottom) return list[list.length - 1];
    if (y < r.top) return list[0];
    const cx = Math.min(Math.max(x, r.left + 2), r.right - 2);
    const el = document.elementFromPoint(cx, y);
    return el && el.closest('.vc-ch');
  };
  const paint = to => {
    const a = d.nums.indexOf(d.from), b = d.nums.indexOf(to), lo = Math.min(a, b), hi = Math.max(a, b);
    d.sel = new Set(d.base);
    for (let i = lo; i <= hi; i++) d.on ? d.sel.add(d.nums[i]) : d.sel.delete(d.nums[i]);
    grid().querySelectorAll('.vc-ch').forEach(el => el.setAttribute('aria-pressed', d.sel.has(+el.dataset.n)));
  };
  const begin = () => {
    if (!d || d.live) return;
    d.live = true; body.classList.add('vc-dragging');
    if (d.type !== 'mouse' && navigator.vibrate) navigator.vibrate(12);
    paint(d.from);
  };
  const scrollTick = () => {   // 끄는 중 목록 위·아래 끝에 닿으면 따라 내려감
    if (!d || !d.live) return;
    const list = body.querySelector('.vp-list'), r = list.getBoundingClientRect();
    const v = d.y > r.bottom - 40 ? 9 : d.y < r.top + 40 ? -9 : 0;
    if (v) {
      if (v > 0 && !vcMore.has(d.tab.id) && grid() && d.y > grid().getBoundingClientRect().bottom && grid().children.length < d.nums.length) { vcMore.add(d.tab.id); vcPickDraw(); paint(d.last); }
      list.scrollTop += v;
      const el = chAt(d.x, d.y); if (el) paint(d.last = +el.dataset.n);
    }
    d.raf = requestAnimationFrame(scrollTick);
  };
  const end = save => {
    if (!d) return;
    clearTimeout(d.timer); cancelAnimationFrame(d.raf);
    body.classList.remove('vc-dragging');
    const was = d, tab = d.tab; d = null;
    if (save && was.sel) vcSaveSel(tab, [...was.sel].sort((a, b) => a - b));
    vcRender();
  };
  const off = new AbortController(), win = { signal: off.signal };
  body.vcOff = off;
  body.addEventListener('pointerdown', e => {
    const ch = e.target.closest('.vc-ch'); if (!ch || e.button || d) return;
    const id = ch.closest('.vp-sec').dataset.tab, tab = vcTabs().find(t => t.id === id), base = new Set(vcSel(tab));
    d = { tab, id: e.pointerId, type: e.pointerType, from: +ch.dataset.n, last: +ch.dataset.n, base, on: !base.has(+ch.dataset.n), nums: vcChapters(tab), x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY };
    if (e.pointerType === 'mouse') { e.preventDefault(); begin(); scrollTick(); }
    else d.timer = setTimeout(() => { begin(); scrollTick(); }, 220);
  });
  addEventListener('pointermove', e => {
    if (!d || e.pointerId !== d.id) return;
    d.x = e.clientX; d.y = e.clientY;
    if (!d.live) {
      const dx = Math.abs(d.x - d.x0), dy = Math.abs(d.y - d.y0);
      if (dx > 10 && dx > dy) { clearTimeout(d.timer); begin(); scrollTick(); }
      else if (dy > 10) { clearTimeout(d.timer); d = null; }   // 위아래로 밀기 = 스크롤
      return;
    }
    const el = chAt(d.x, d.y); if (el) paint(d.last = +el.dataset.n);
  }, win);
  addEventListener('pointerup', e => {
    if (!d || e.pointerId !== d.id) return;
    if (!d.live) begin();   // 짧게 누름 = 하나 켜고 끄기
    end(true);
  }, win);
  addEventListener('pointercancel', e => { if (d && e.pointerId === d.id) end(d.live); }, win);
  body.addEventListener('touchmove', e => { if (d && d.live) e.preventDefault(); }, { passive: false });
  body.addEventListener('contextmenu', e => { if (e.target.closest('.vc-ch')) e.preventDefault(); });
}

// ---- 학습 화면 (퀴즐렛 모양: 카드 하나 + 밀기, 오른쪽 아는 단어 · 왼쪽 모르는 단어)
let vcS = null;
const vcShuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const vcId = c => c.s + '\u0001' + c.k;
// ⭐ 별표 단어: 어느 단어장·챕터든 별표 누른 것 전부 (MD33000·MD 수능·보카바이블·숙어 등)
function vcStarCards() { const idx = vcIndex(), out = []; Object.keys(vcStars).forEach(s => Object.keys(vcStars[s] || {}).forEach(k => { const c = idx.get(s + '\u0001' + k); if (c) out.push(c); })); return out; }
function vcStartStars() { const cards = vcStarCards(); if (!cards.length) return; vcStart(cards.filter(c => !vcOpt().unknownOnly || vcStatus(c) === 'l'), '⭐ 별표 단어', 1); }
function vcStart(cards, title, round, first) {
  if (!cards.length) return;
  const base = cards.map(vcId);
  vcS = { title, round, base, first: first || base, keys: vcOpt().shuffle ? vcShuffle(base) : base.slice(), i: 0, hist: [] };
  vcSave(); vcShowStudy();
}
function vcIndex() {
  const m = new Map();
  vcSets().forEach(s => s.ch.forEach(c => c.w.forEach(w => { const card = vcCard(s, c, w); m.set(vcId(card), card); })));
  return m;
}
// 이어서 하기 저장: 단어 목록(yp-voc-deck)은 시작·섞기 때만, 넘길 때는 몇 번째인지(yp-voc-ses)만 씀
const vcSesLen = s => s.n ?? (s.keys || []).length;   // keys = 예전 저장 방식
// 12-28 이어서 하기 최근 5개: yp-voc-ses5 = [최신순 {title,round,deck,n,i,hist}], 단어 목록은 yp-voc-deck:<id>
const VC_SES_MAX = 5, VC_SES_WORDS = 15000;   // 저장 공간 보호: 최근 것부터 합쳐 이 단어 수까지만
const vcDeckGet = id => { const D = vcGet('yp-voc-deck:' + id, null); if (D) return D; const o = vcGet('yp-voc-deck', null); return o && o.id === id ? o : null; };
function vcSesAll() {   // 끝낸 것 포함, 옛 저장(yp-voc-ses 하나)은 목록으로 옮김
  let L = vcGet('yp-voc-ses5', null);
  if (!Array.isArray(L)) {
    const o = vcGet('yp-voc-ses', null);
    L = o ? [o] : [];
    if (o && o.keys && !o.deck) o.deck = 'old';   // 아주 옛 저장 방식도 버튼마다 구분
    if (o && o.deck && !localStorage.getItem('yp-voc-deck:' + o.deck)) { const D = vcGet('yp-voc-deck', null); if (D && D.id === o.deck) vcPut('yp-voc-deck:' + o.deck, D); }
  }
  return L;
}
// 12-28 ⭐ 고정: pin 인 것은 최근 5개에서 밀려나지 않고(고정 최대 5개), 안 고정한 것은 따로 최근 5개까지
function vcSesTrim(L) {
  const alive = L.filter(x => x && x.i < vcSesLen(x)), pins = alive.filter(x => x.pin).slice(0, VC_SES_MAX), rest = alive.filter(x => !x.pin).slice(0, VC_SES_MAX);
  let words = 0, first = true;
  const ok = new Set([...pins, ...rest].filter(x => { const w = (words += vcSesLen(x)) <= VC_SES_WORDS || first; first = false; return w; }));
  return alive.filter(x => ok.has(x));
}
const vcSesList = () => vcSesTrim(vcSesAll());
function vcPinSes(id) {
  const L = vcSesAll(), s = L.find(x => x && x.deck === id); if (!s) return;
  if (s.pin) delete s.pin; else if (L.filter(x => x && x.pin).length < VC_SES_MAX) s.pin = true; else return;
  vcSesWrite(L);
}
function vcSesWrite(L) {
  const keep = vcSesTrim(L), ids = new Set(keep.map(x => x.deck));
  vcSesAll().forEach(x => { if (x && x.deck && !ids.has(x.deck)) localStorage.removeItem('yp-voc-deck:' + x.deck); });
  vcPut('yp-voc-ses5', keep);
  localStorage.removeItem('yp-voc-ses'); localStorage.removeItem('yp-voc-deck');
}
const vcDropSes = id => vcSesWrite(id ? vcSesAll().filter(x => x.deck !== id) : []);
function vcSesLoad(id) {
  const s = vcSesList().find(x => !id || x.deck === id); if (!s || s.keys) return s;
  const D = vcDeckGet(s.deck); if (!D) return null;
  const keys = D.order ? D.order.map(i => D.base[i]) : D.base.slice();
  return { title: s.title, round: s.round, i: s.i, hist: s.hist || [], deck: D.id, base: D.base, first: D.first || D.base, keys, saved: keys };
}
function vcResume(id) {
  const s = vcSesLoad(id); if (!s) { vcDropSes(id); vcRender(); vcPickDraw(); return; }
  if (s.keys.some(k => k.startsWith(VC_IDIOM)) && !vcIdiomSets().length) return;   // 숙어 목록을 아직 받는 중
  const m = vcIndex(), n = s.keys.length + s.base.length;
  s.i = s.keys.slice(0, s.i).filter(k => m.has(k)).length;
  s.keys = s.keys.filter(k => m.has(k)); s.base = s.base.filter(k => m.has(k));
  // 12-28 이어서 해도 가장 최근 분류부터 되돌리기: 저장된 기록을 살리고 위치만 새 목록에 맞춤
  const at = new Map(s.keys.map((k, i) => [k, i]));
  s.hist = (s.hist || []).filter(h => m.has(h.k) && at.has(h.k) && at.get(h.k) < s.i).map(h => ({ ...h, i: at.get(h.k) }));
  if (!s.keys.length) { vcDropSes(s.deck); vcRender(); vcPickDraw(); return; }
  if (s.saved && s.keys.length + s.base.length === n) s.saved = s.keys; else delete s.saved;   // 빠진 단어가 있으면 목록을 다시 씀
  vcS = s; vcShowStudy();
}
function vcSave() {
  const S = vcS, prev = S.deck;   // 섞기 등으로 목록 id 가 바뀌면 예전 항목은 지움
  if (S.saved !== S.keys || !localStorage.getItem('yp-voc-deck:' + S.deck)) {   // 목록이 바뀌었을 때만
    const at = new Map(S.base.map((k, i) => [k, i])), same = a => a.length === S.base.length && a.every((k, i) => k === S.base[i]);
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    if (!vcPut('yp-voc-deck:' + id, { id, base: S.base, first: same(S.first) ? null : S.first, order: same(S.keys) ? null : S.keys.map(k => at.get(k)) })) { return false; }
    S.saved = S.keys; S.deck = id;
  }
  const old = vcSesAll().find(x => x && (x.deck === S.deck || x.deck === prev));
  const me = { title: S.title, round: S.round, deck: S.deck, n: S.keys.length, i: S.i, hist: S.hist.slice(-50) };
  if (old && old.pin) me.pin = true;
  vcSesWrite([me, ...vcSesAll().filter(x => x && x.deck !== S.deck && !(prev && x.deck === prev))]);
  return true;
}
// 학습 화면: 확대(두 손가락·두 번 톡) 막고 세로 고정. 못 잠그는 폰(아이폰)은 가로로 돌려도 화면을 세로 모양으로 돌려 놓음
const vcNzPrev = e => { if (e.cancelable) e.preventDefault(); };
function vcRotFix() {
  const el = document.getElementById('vcStudy'); if (!el) return;
  const land = innerWidth > innerHeight && innerHeight < 600 && matchMedia('(pointer: coarse)').matches;
  const a = screen.orientation && typeof screen.orientation.angle === 'number' ? screen.orientation.angle : (typeof window.orientation === 'number' ? window.orientation : 0);
  el.classList.toggle('vs-rot-l', land && (a === 90 || a === -270));   // 90 = 폰을 반시계로 돌림 → 화면을 반대로 -90°
  el.classList.toggle('vs-rot-r', land && (a === 270 || a === -90));
}
function vcNoZoomRot(on) {
  const f = on ? 'addEventListener' : 'removeEventListener';
  ['gesturestart', 'gesturechange', 'dblclick'].forEach(ev => document[f](ev, vcNzPrev, { passive: false }));
  document[f]('touchmove', vcNzMulti, { passive: false });
  window[f]('resize', vcRotFix); window[f]('orientationchange', vcRotFix);
  if (on) { vcRotFix(); try { const r = screen.orientation && screen.orientation.lock && screen.orientation.lock('portrait'); if (r && r.catch) r.catch(() => {}); } catch (x) {} }
  else { try { screen.orientation && screen.orientation.unlock && screen.orientation.unlock(); } catch (x) {} }
}
function vcNzMulti(e) { if (e.touches && e.touches.length > 1 && e.cancelable) e.preventDefault(); }
function vcShowStudy() {
  let el = document.getElementById('vcStudy');
  if (!el) {
    el = document.createElement('div'); el.id = 'vcStudy'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', '낱말카드');
    document.body.appendChild(el);
    el.addEventListener('click', vcStudyClick);
    ['touchstart', 'touchmove'].forEach(ev => el.addEventListener(ev, e => e.stopPropagation(), { passive: true }));
    vcSwipe(el);
    history.pushState({ vc: 1 }, '');   // 폰 뒤로 가기 = 카드 닫기
    vcNoZoomRot(true);
  }
  vcS.m = vcIndex();
  document.documentElement.classList.add('vc-lock');
  vcDraw();
}
function vcClose() {
  vcStop();
  const el = document.getElementById('vcStudy'); if (!el) return;
  const idiom = vcS && vcS.keys.some(k => k.startsWith(VC_IDIOM));
  el.remove(); vcS = null; vxStop(); vcNoZoomRot(false);
  document.documentElement.classList.remove('vc-lock');
  vcAfterPaint(() => { vcRender(); if (idiom) rmIdiomRedraw(); });   // 할 일의 '어휘·숙어 외우기'도 새로
}
// 카드를 먼저 지워 보여 주고, 뒤 화면 다시 그리기는 그다음에 (단어를 많이 고르면 0.5초 걸려서)
const vcAfterPaint = fn => requestAnimationFrame(() => setTimeout(fn));
const vcQuit = () => { if (history.state && history.state.vc) history.back(); else vcClose(); };
addEventListener('popstate', e => { vcClose(); vcReadClose(); if (!(e.state && e.state.vcp)) vcPickClose(); });
addEventListener('hashchange', () => { vcClose(); vcReadClose(); vcPickClose(); });

const vcSvg = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const VC_ICON = {
  book: vcSvg('<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5M9 7h6"/>'),
  info: vcSvg('<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>'),
  close: vcSvg('<path d="M5 5l14 14M19 5L5 19"/>'),
  gear: vcSvg('<path d="M10.3 3h3.4l.5 2.6 1.7.9 2.5-.9 1.7 3-2 1.7v2l2 1.7-1.7 3-2.5-.9-1.7.9-.5 2.6h-3.4l-.5-2.6-1.7-.9-2.5.9-1.7-3 2-1.7v-2l-2-1.7 1.7-3 2.5.9 1.7-.9z"/><circle cx="12" cy="11.7" r="2.6" fill="currentColor"/>'),
  say: vcSvg('<path d="M3 9h4l5-4.5v15L7 15H3z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M16.5 4a9.2 9.2 0 0 1 0 16"/>'),
  star: vcSvg('<path d="M12 3l2.7 5.8 6.3.7-4.7 4.3 1.3 6.2L12 16.9 6.4 20l1.3-6.2L3 9.5l6.3-.7z"/>'),
  undo: vcSvg('<path d="M8.5 4L4 8.5 8.5 13M4 8.5h10.5a5.5 5.5 0 0 1 0 11H8"/>'),
  play: vcSvg('<path d="M6 4l14 8-14 8z" fill="currentColor"/>'),
  pause: vcSvg('<path d="M7 5v14M17 5v14" stroke-width="4"/>'),
};
// 어원·동의어 (설정에서 켜면 뒷면에 보임). 자료: vocab/etym.json (tools/make_etym.py)
let vcEt = null, vcEtLoading = false;
function vcEtLoad() {
  if (vcEt || vcEtLoading) return; vcEtLoading = true;
  fetch('vocab/etym.json').then(r => r.json()).then(d => { vcEt = d; vcEtLoading = false; if (vcS) vcRedraw(); }).catch(() => { vcEtLoading = false; });
}
function vcRedraw() {   // 설정 메뉴가 열려 있으면 다시 그려도 열어 둠
  const open = !!document.querySelector('#vcStudy .vs-menu:not([hidden])'); vcDraw();
  const m = open && document.querySelector('#vcStudy .vs-menu');
  if (m) { m.hidden = false; const b = document.querySelector('#vcStudy [data-v="menu"]'); if (b) b.setAttribute('aria-expanded', 'true'); }
}
// 동의어 뜻: 단어장(words.json) 것을 그대로, 없는 것은 etym.json 의 m
let vcMeanMap = null;
function vcMean(w) {
  if (!vcMeanMap) { vcMeanMap = new Map(); for (const st of vcBase || []) for (const c of st.ch) for (const x of c.w) { const k = String(x[0]).toLowerCase().trim(); if (!vcMeanMap.has(k)) vcMeanMap.set(k, x[1]); } }
  return vcMeanMap.get(w) || (vcEt && vcEt.m && vcEt.m[w]) || (vcAnto && vcAnto.m && vcAnto.m[w]) || '';
}
// 칩 옆 뜻: 자료에 있는 뜻 전부(다의어 포함)
function vcShortMean(m) {   // 다의어 뜻을 자르지 않고 모두
  return String(m || '').replace(/\s+/g, ' ').trim() || '뜻 정보 없음';
}
// 가져온 뜻(교재 다른 곳에서 찾은 같은 단어의 다른 뜻, 비공개 묶음 vcBk.more): 교재 뜻 아래 줄에 '+ 뜻'을 푸른 형광펜으로, 누르면 '가져온 뜻'
const vcMoreKey = s => String(s).replace(/\([^)]*\)|\[[^\]]*\]|\s|~|…/g, '').replace(/(하다|되다|한|인|의|적인|스런|시키다|다)$/, '');
function vcCm(w, m) {
  const sh = vcShortMean(m), mo = vcBk && vcBk.more && vcBk.more[String(w).toLowerCase()];
  if (!mo || !mo.length) return vcEsc(sh);
  const sk = vcMoreKey(sh), r = mo.filter(x => { const k = vcMoreKey(x); return k && !sk.includes(k); });
  return vcEsc(sh) + (r.length ? `<mark class="vs-add" role="button" tabindex="0" aria-label="가져온 뜻" aria-pressed="false">+ ${vcEsc(r.join(', '))}</mark>` : '');
}
// ---- 단어 출처: 단어장(세트·챕터·번호) / 사전 / Claude 작성(추정) / 출처 없음 — 기록으로 확인되는 것만, 확인 못 하면 '출처 없음'
const VC_SHORT = { 'MD 수능': '수능', 'MD33000 빈출어': '빈출어', 'MD33000 접두어': '접두어', 'VOCABIBLE 4.0': '보카바이블', '독해 파트별 어휘': '독해파트', '독해 교재 단어': '독해교재', '주제별 핵심 어휘': '주제별', '교재 숙어 (내 교재)': '교재숙어' };
let vcLocMap = null, vcLocBase = null;
function vcLocs(w) {
  if (!vcLocMap || vcLocBase !== vcBase) { vcLocBase = vcBase; vcLocMap = new Map(); for (const st of vcBase || []) { let no = 0; for (const ch of st.ch) for (const x of ch.w) { no++; const k = String(x[0]).toLowerCase().trim(), a = vcLocMap.get(k) || []; a.push((VC_SHORT[st.id] || st.id) + ' ch' + ch.n + '.' + no); vcLocMap.set(k, a); } } }
  return vcLocMap.get(String(w).toLowerCase().trim()) || [];
}
const VC_SRC_COL = ['#e0457b', '#2a8cf0', '#1fa971', '#e07b1a', '#8a5cf0', '#c9a000', '#12a5b8', '#a0522d'];
function vcSrcCol(name) { let h = 0; for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return VC_SRC_COL[h % VC_SRC_COL.length]; }   // 같은 교재는 늘 같은 색
function vcSrcText(w, orig, max) {   // 출처는 교재 이름만(챕터·번호 없이), 교재마다 다른 색. HTML 문자열을 돌려줌
  const k = String(w).toLowerCase().trim(), all = [...new Set(vcLocs(k).map(x => x.split(' ch')[0]))], locs = max && all.length > max ? all.slice(0, max) : all, rec = vcAnto && vcAnto.src && vcAnto.src[k];
  const parts = [];
  if (locs.length) parts.push(locs.map(n => `<b class="vs-bk" style="color:${vcSrcCol(n)}">${vcEsc(n)}</b>`).join(' · ') + (locs.length < all.length ? ` 외 ${all.length - locs.length}곳` : ''));
  if (rec === '사전') parts.push('뜻: 사전');
  else if (rec) parts.push('뜻: Claude 작성(추정)');
  else if (orig === '교재') parts.push('뜻: 교재 사진');
  return parts.length ? parts.join(' / ') : '출처 없음 (기록 확인 불가)';
}
function vcExtra0(c, o) {
  if (!o.etym && !o.syn) return '';
  if (!vcEt) { vcEtLoad(); return ''; }
  const wk = String(c.t || '').toLowerCase().trim(), pa = vcAnto && vcAnto.w && vcAnto.w[wk];
  const bk = vcBk && vcBk.w[wk], e = vcEt.w[wk] || ((pa && pa.length) || bk ? {} : null);
  if (!e) return '<div class="vs-extra"><p class="vs-none">이 단어는 어원·동의어 정보가 아직 없어요</p></div>';
  let h = '';
  if (o.etym && bk && (bk.pre || bk.root)) {   // 교재 어원(비공개 묶음): 접두어·어근·유래·파생어 (접두어 없이 어근만 있는 단어도)
    const fs = `font-size:${(VC_XS[o.esz] || VC_XS.s)[1]}px`, pk = bk.pre && bk.pre[0].split('<').pop(), pm = pk && vcBk.pre && vcBk.pre[pk + '-'];
    const parts = [bk.pre ? `<i>${vcEsc(bk.pre[0])}</i>(${vcEsc(bk.pre[1])})` : '', bk.root ? `<i>${vcEsc(bk.root[0])}</i>(${vcEsc(bk.root[1])})` : '', bk.root2 ? `<i>${vcEsc(bk.root2[0])}</i>(${vcEsc(bk.root2[1])})` : ''].filter(Boolean).join(' + ');
    h += `<div class="vs-et" style="${fs}"><b>어원</b> <span class="vs-parts">${vcEsc(c.t)} = ${parts}</span>${bk.o && bk.o !== 'uncertain origin' ? `<p>${vcEsc(bk.o)}</p>` : ''}${pm ? `<p><b>${vcEsc(pk)}-</b> ${vcEsc(pm.m)}</p>` : ''}</div>`
      + `${bk.der && bk.der.length ? `<div class="vs-dr" style="${fs}"><b>파생어</b> ${bk.der.map(x => `<button type="button" class="vs-syw" data-v="srcw" data-w="${vcEsc(x[0])}" data-o="${x[2] ? '교재' : ''}" aria-pressed="false">${vcEsc(x[0])}<em class="vs-cm">${vcCm(x[0], x[2] || vcMean(x[0]))}</em><em class="vs-sr"></em></button>`).join(' ')}</div>` : ''}${bk.rel && bk.rel.length ? `<div class="vs-dr" style="${fs}"><b>어근관련</b> ${bk.rel.map(x => `<button type="button" class="vs-syw" data-v="srcw" data-w="${vcEsc(x[0])}" data-o="${x[1] ? '교재' : ''}" aria-pressed="false">${vcEsc(x[0])}<em class="vs-cm">${vcCm(x[0], x[1] || vcMean(x[0]))}</em><em class="vs-sr"></em></button>`).join(' ')}</div>` : ''}`;
  } else if (o.etym && e.p) {
    const pi = vcEt.pre[e.k] || ['', ''];
    h += `<div class="vs-et" style="font-size:${(VC_XS[o.esz] || VC_XS.s)[1]}px"><b>어원</b> <span class="vs-parts">${vcEsc(c.t)} = <i>${vcEsc(e.p)}</i> + ${e.r ? `<i>${vcEsc(e.s)}</i>` : vcEsc(e.s)}</span>
      <p><b>${vcEsc(e.p)}-</b> ${vcEsc(pi[0])}</p>${e.r ? `<p><b>${vcEsc(e.r[0])}</b> ${vcEsc(e.r[1])}</p>` : ''}<p class="vs-tip">💡 ${vcEsc(pi[1])}</p></div>`;
  } else if (o.etym && !e.o && !(vcBk && vcBk.nu && vcBk.nu[wk])) h += `<div class="vs-et" style="font-size:${(VC_XS[o.esz] || VC_XS.s)[1]}px"><b>어원</b> <span class="vs-none">분해 정보 없음</span></div>`;
  if (o.etym && vcBk && vcBk.nu && vcBk.nu[wk]) h += `<div class="vs-et vs-or" style="font-size:${(VC_XS[o.esz] || VC_XS.s)[1]}px"><b>뉘앙스</b> ${vcEsc(vcBk.nu[wk])}</div>`;
  if (o.etym && !(bk && (bk.pre || bk.root)) && e.o) h += `<div class="vs-et vs-or" style="font-size:${(VC_XS[o.esz] || VC_XS.s)[1]}px"><b>${e.p ? '유래' : '어원'}</b> ${vcEsc(e.o)}</div>`;   // 유래 한 줄 (Wiktionary, tools/add_origin.py)
  const yy = bk && bk.y && bk.y.length ? bk.y : e.y;   // 교재 동의어 우선
  if (o.syn && yy) h += `<div class="vs-sy" style="font-size:${(VC_XS[o.ysz] || VC_XS.s)[1]}px"><b>동의어</b> ${yy.map(y => `<button type="button" class="vs-syw" data-v="srcw" data-w="${vcEsc(y)}" data-o="" aria-pressed="false">${vcEsc(y)}<em class="vs-cm">${vcCm(y, vcMean(y))}</em><em class="vs-sr"></em></button>`).join(' ')}</div>`;
  else if (o.syn) h += `<div class="vs-sy" style="font-size:${(VC_XS[o.ysz] || VC_XS.s)[1]}px"><b>동의어</b> <span class="vs-none">없음</span></div>`;
  const an = [...new Set(pa && pa.length ? pa : (e.a || []))];   // 교재 반의어가 있으면 그것만
  if (o.syn && an.length) h += `<div class="vs-sy vs-an" style="font-size:${(VC_XS[o.ysz] || VC_XS.s)[1]}px"><b>반의어</b> ${an.map(y => `<button type="button" class="vs-syw" data-v="srcw" data-w="${vcEsc(y)}" data-o="" aria-pressed="false">${vcEsc(y)}<em class="vs-cm">${vcCm(y, vcMean(y))}</em><em class="vs-sr"></em></button>`).join(' ')}</div>`;
  return `<div class="vs-extra">${h}</div>`;
}
// 예문 보기: 교재 예문(이 폰 비공개 묶음 vcBk.ex) → 빈출(독해 파트 예문, words.json read) → 만든 예문(vocab/mkex.json, tools/make_mkex.py). 반의어 아래 버튼, 누르면 위 내용은 숨기고 예문만 (카드 크기 그대로)
let vcMk = null, vcMkLoading = false;
function vcMkLoad() {
  if (vcMk || vcMkLoading) return; vcMkLoading = true;
  fetch('vocab/mkex.json').then(r => r.json()).then(d => { vcMk = d; vcMkLoading = false; if (vcS) vcRedraw(); }).catch(() => { vcMk = {}; vcMkLoading = false; });
}
const VC_MK_FILL = 6;   // 교재+독해 예문이 이보다 적을 때만 만든 예문으로 채움 (합계 최대 6)
// 예문 속 그 카드 단어를 형광펜으로: 활용형(-s -ed -ing -ly -er …)·불규칙 활용·숙어형·철자 겹침(cando(u)r) 포함, 다른 단어 속 글자는 제외
const vcHlRe = new Map();
const VC_IRR = { rend: 'rent', beget: 'begot|begotten|begat', behold: 'beheld', befall: 'befell|befallen', bethink: 'bethought', mislead: 'misled', overhang: 'overhung', override: 'overrode|overridden', overrun: 'overran', outrun: 'outran', undo: 'undid|undone', undertake: 'undertook|undertaken', forgo: 'forwent|forgone', forsake: 'forsook|forsaken', forswear: 'forswore|forsworn', withdraw: 'withdrew|withdrawn', withhold: 'withheld', wring: 'wrung', shrink: 'shrank|shrunk|shrunken', draw: 'drew|drawn', overcome: 'overcame', overtake: 'overtook|overtaken', arise: 'arose|arisen', uphold: 'upheld', bind: 'bound', forbid: 'forbade|forbad|forbidden', cling: 'clung', fling: 'flung', kneel: 'knelt', sting: 'stung', swear: 'swore|sworn', weave: 'wove|woven', weep: 'wept', flee: 'fled', lose: 'lost', beat: 'beaten', bereave: 'bereft', chide: 'chid|chidden', acquit: 'acquitt(?:ed|ing)', wear: 'wore|worn', make: 'made', set: 'set', put: 'put', phenomenon: 'phenomena', larva: 'larvae', passerby: 'passersby' };
function vcHlForm(w) {
  const e = w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  if (w.length < 3) return e;
  const sfx = '(?:s|es|ed|d|ing|ly|er|ers|est|ness)?';
  let alts = [e + sfx];
  if (/[^aeiou]y$/i.test(w)) alts.push(e.slice(0, -1) + '(?:ies|ied|ier|iest|ily)');
  if (/e$/i.test(w)) alts.push(e.slice(0, -1) + '(?:ing|er|ers|ed)');
  if (/[^aeiou][aeiou][^aeiouwxy]$/i.test(w)) alts.push(e + e.slice(-1) + '(?:ed|ing|er|ers|est)');
  if (/ize$/i.test(w)) alts.push(e.slice(0, -3) + 'is(?:e|es|ed|ing)', e.slice(0, -1) + 'ation(?:s)?');   // galvanize → galvanised·galvanization
  if (/ate$/i.test(w)) alts.push(e.slice(0, -3) + 'at(?:ion|ions|or|ors|ive)');   // annihilate → annihilation
  const irr = VC_IRR[w.toLowerCase()]; if (irr) alts.push(irr);
  return '(?:' + alts.join('|') + ')';
}
function vcHlPlural(t) {   // 숙어의 마지막 낱말: 복수·불규칙 복수(heavenly bodies, weather phenomena)
  const w = t.toLowerCase(), irr = VC_IRR[w]; let r = /[^aeiou]y$/.test(w) ? t.slice(0, -1) + '(?:y|ies)' : t + '(?:s|es)?';
  return irr ? '(?:' + r + '|' + irr + ')' : r;
}
function vcHlExpand(s) {   // 낱말 속 괄호 'cando(u)r'·'(a)esthetic'·'ironic(al)' → 넣은 철자·뺀 철자 두 가지
  const m = /\(([a-z]{1,12})\)/.exec(s);
  if (!m) return [s.replace(/\([^)]*\)/g, ' ')];   // 'aurora (polaris)'·'replace a (with b)'의 설명 괄호는 버림
  const pre = s[m.index - 1] || '', post = s[m.index + m[0].length] || '';
  if (!/[a-z]/.test(pre) && !/[a-z]/.test(post)) return [s.replace(m[0], ' ')];   // 'supersede a (with b)'의 괄호는 버림
  return [].concat(vcHlExpand(s.slice(0, m.index) + m[1] + s.slice(m.index + m[0].length)), vcHlExpand(s.slice(0, m.index) + s.slice(m.index + m[0].length)));
}
function vcHlRegex(head) {
  const key = String(head || '').toLowerCase();
  if (vcHlRe.has(key)) return vcHlRe.get(key);
  const pats = [];
  vcHlExpand(key).forEach(src => {
    let prev = null;
    src.split(/[\/,;]/).forEach(raw => {
      let a = raw.trim(); if (!a) return;
      if (/^-/.test(a)) {   // 'wear away / -down / -off' → wear down · wear off (한 낱말 뒤의 '-ise'는 활용 규칙이 처리)
        if (!prev || prev.length < 2) return;
        a = prev[0] + ' ' + a.replace(/^-+/, '');
      }
      let toks = a.replace(/[~…]|\b(?:sb|sth|someone|something|oneself)\b/g, ' ').split(/\s+/).map(t => /^(?:[ab]|one's)$/.test(t) ? '*' : t.replace(/[^a-z'*-]/g, '')).filter(t => t && (t === '*' || /[a-z]/.test(t)));
      while (toks.length && toks[0] === '*') toks.shift(); while (toks.length && toks[toks.length - 1] === '*') toks.pop();
      if (toks.length > 1 && toks[0] === 'be') toks.shift();   // be fond of → fond of
      if (!toks.length || toks.length > 5) return;
      prev = toks.filter(t => t !== '*');
      const words = toks.filter(t => t !== '*');
      let out = '';
      toks.forEach((t, i) => {
        if (t === '*') return;
        const first = !out, last = i === toks.length - 1 || toks.slice(i + 1).every(x => x === '*');
        const tt = t.replace(/^-+|-+$/g, '');
        let part = words.length === 1 || first ? vcHlForm(tt) : (last ? vcHlPlural(tt.replace(/[-']/g, m => '\\' + m)) : tt.replace(/[-']/g, m => '\\' + m));
        part = part.replace(/(?<!\\)-/g, '[-\\s]?');   // sky-rocket → skyrocket
        out += (first ? '' : '(?:\\s+(?:\\w+\\s+){1,4}|[-\\s]?\\s*)') + part;   // 낱말 사이에 최대 네 낱말(set the bird free)·붙여 쓴 모양(wavelength)
      });
      pats.push(out);
    });
  });
  let re = null;
  if (pats.length) try { re = new RegExp('(?<![A-Za-z])(?:' + pats.join('|') + ')(?![A-Za-z])', 'gi'); } catch (e) { re = null; }
  vcHlRe.set(key, re); return re;
}
// 품사(형광색용): 교재 자료 pos → 뜻 앞 'Vt.'·'N.' 표기 → 한글 뜻 끝모양으로 추정. 모르면 ''(회색)
// 예문마다 쓰인 품사는 vocab/expos.json(예문 지문→품사)이 우선, 없으면 카드 품사
function vcPos(c) {
  const bk = vcBk && vcBk.w && vcBk.w[String(c.t || '').toLowerCase().trim()], d = String(c.d || '');
  const m1 = String((bk && bk.pos) || '').toLowerCase().match(/^(vt|vi|v|n|a|ad)\b/) || d.trim().match(/^(vt|vi|v|n|a|ad)\b[.)]/i);
  if (m1) { const k = m1[1].toLowerCase(); return k[0] === 'v' ? 'v' : k === 'n' ? 'n' : k === 'ad' ? 'd' : 'a'; }
  let t = d.replace(/\([^)]*\)/g, ' ').replace(/[0-9]+\./g, ' ').split(/[;,/]/)[0].trim().split(/\s+/).pop() || '';
  t = t.replace(/[^가-힣]/g, ''); if (!t) return '';
  if (/(스럽다|롭다|답다|럽다)$/.test(t)) return 'a';
  if (/다$/.test(t)) return 'v';
  if (/주의$/.test(t)) return 'n';   // 전체주의·민족주의는 명사
  if (/[한은인는런운된던난긴큰찬닌른]$/.test(t) || t.endsWith('의')) return 'a';   // 받침 ㄴ으로 끝나는 명사(우연·양분)는 형용사가 아님
  if (/[히게]$/.test(t) || /(으로|로)$/.test(t)) return 'd';
  return 'n';
}
let vcEp = null, vcEpLoading = false;   // 예문별 품사: {해시(단어|예문): 'v'|'n'|'a'|'d'} — 예문 글은 안 들어 있음(tools/make_expos.py)
function vcFnv(s) { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(36); }
function vcExPos(head, text) {
  if (!vcEp) { if (!vcEpLoading) { vcEpLoading = true; fetch('vocab/expos.json').then(r => r.json()).then(d => { vcEp = d; vcEpLoading = false; if (vcS) vcRedraw(); }).catch(() => { vcEp = {}; vcEpLoading = false; }); } return ''; }
  return vcEp[vcFnv(String(head || '').toLowerCase().trim() + '|' + String(text || '').trim())] || '';
}
const VC_POS_LABEL = { v: 'v.', n: 'n.', a: 'adj.', d: 'adv.', u: '품사 모름' };
function vcHlCls(surf, head, pos, exact) {   // 예문에서 쓰인 모양으로 품사 보정 (-ly → 부사 등), 같은 품사는 같은 색
  if (exact && pos) return ' p-' + pos;
  const w = String(surf).toLowerCase(), h = String(head || '').toLowerCase().trim().split(/\s+/)[0];
  if (/ly$/.test(w) && !/ly$/.test(h)) return ' p-d';
  if (/ness$/.test(w) && !/ness$/.test(h)) return ' p-n';
  return pos ? ' p-' + pos : ' p-u';
}
function vcHlOne(surf, head, pos, exact) {
  const cls = vcHlCls(surf, head, pos, exact);
  return '<mark class="vs-hl' + cls + '" data-p="' + cls.slice(3) + '" role="button" tabindex="0" aria-label="품사 보기">' + vcEsc(surf) + '</mark>';
}
function vcHl(text, head, pos, exact) {
  const re = vcHlRegex(head); let t = String(text || '');
  if (!re) return vcEsc(t);
  let out = '', i = 0, m; re.lastIndex = 0;
  while ((m = re.exec(t))) { if (!m[0]) { re.lastIndex++; continue; } out += vcEsc(t.slice(i, m.index)) + vcHlOne(m[0], head, pos, exact); i = m.index + m[0].length; }
  return out + vcEsc(t.slice(i));
}
// 한글 해설에서 카드 뜻(어간)을 형광펜으로: '인정하다' → '인정', '막다' → '막' (두 글자 이상만, 못 찾으면 칠하지 않음)
function vcHlKo(text, mean, head, pos, exact) {
  const t = String(text || ''), stems = new Set();
  String(mean || '').replace(/\([^)]*\)/g, ' ').split(/[;,/·]/).forEach(item => item.replace(/[~…]/g, ' ').trim().split(/\s+/).forEach(x => {
    x = x.replace(/[^가-힣]/g, ''); if (!x || /^(하다|되다|하게|되게|있다|없다|않다)$/.test(x)) return;
    let st = x.replace(/(하다|되다|시키다|이다|스럽다|롭다|하게|다)$/, ''); if (st.length < 2) st = x.replace(/다$/, '');
    if (st.length >= 2) stems.add(st); else if (x.length >= 2) stems.add(x);
  }));
  if (!stems.size) return vcEsc(t);
  const re = new RegExp([...stems].sort((a, b) => b.length - a.length).join('|'), 'g');
  let out = '', i = 0, m;
  while ((m = re.exec(t))) { out += vcEsc(t.slice(i, m.index)) + vcHlOne(m[0], head, pos, exact); i = m.index + m[0].length; }
  return out + vcEsc(t.slice(i));
}
let vcPosTipT = 0;
function vcPosTip(mk) {   // 형광펜을 누르면 그 자리에서 품사 하나만 잠깐 (화면 흐름은 안 밀림)
  const root = document.getElementById('vcStudy'); if (!root) return;
  let tip = document.getElementById('vcPosTip');
  if (!tip) { tip = document.createElement('div'); tip.id = 'vcPosTip'; tip.className = 'vs-postip'; tip.setAttribute('role', 'status'); root.appendChild(tip); }
  const r = mk.getBoundingClientRect(); tip.textContent = VC_POS_LABEL[mk.dataset.p] || VC_POS_LABEL.u; tip.hidden = false;
  const w = tip.offsetWidth || 48; tip.style.left = Math.max(6, Math.min(innerWidth - w - 6, r.left + r.width / 2 - w / 2)) + 'px'; tip.style.top = Math.max(6, r.top - 34) + 'px';
  clearTimeout(vcPosTipT); vcPosTipT = setTimeout(() => { tip.hidden = true; }, 1800);
}
function vcExamples(c) {
  const wk = String(c.t || '').toLowerCase().trim(), seen = new Set(), tb = [], rd = [];
  const add = (arr, en, ko) => { if (en && !seen.has(en)) { seen.add(en); arr.push([en, ko || '', '', arr === tb ? 3 : 2]); } };
  const bk = vcBk && vcBk.w && vcBk.w[wk];
  if (bk && bk.ex) bk.ex.forEach(x => add(tb, x[0], x[1]));
  const fq = [];   // 기출 빈출 예문(비공개 묶음 vcBk.w[단어].fq = [[영문, 해석, '대학 연도 번호', 별]]): 실제 편입 시험에 쓰인 문장, 빈출 구역 맨 앞
  if (bk && bk.fq) bk.fq.slice(0, 2).forEach(x => { if (x[0] && !seen.has(x[0])) { seen.add(x[0]); fq.push([x[0], x[1] || '', x[2] || '', x[3] || 3]); } });
  for (const f of vcReadSets()) { const s = f.s.find(s => String(s[0]).toLowerCase() === wk); if (s) { add(rd, s[2], s[3]); break; } }
  rd.unshift(...fq); if (fq.length) rd.splice(Math.max(2, fq.length));   // 기출이 있으면 빈출 구역은 기출 문장 위주로 최대 2개
  if (!vcMk) vcMkLoad();
  const mk = ((vcMk && vcMk[wk]) || []).filter(x => !seen.has(x[0])).slice(0, Math.max(0, VC_MK_FILL - tb.length - rd.length));
  return [['교재 예문', tb], [fq.length ? '빈출 예문 · 편입 기출' : '빈출 예문 · 독해 지문', rd], ['만든 예문 · 독해·문법 연습', mk, true]].filter(g => g[1].length);
}
function vcExStars(n, est) { return `<span class="vs-st" aria-label="중요도 ${n}${est ? ' 추정' : ''}">${'★'.repeat(n)}<i>${'★'.repeat(3 - n)}</i>${est ? '<small>추정</small>' : ''}</span>`; }
function vcHead(c, o) {   // 예문 화면 맨 위: 영어 단어 + 작은 뜻 (예문 열 때만 보임)
  return (o.etym || o.syn) && !o.back ? `<div class="vs-hw"><b>${vcEsc(c.t)}</b><small>${vcEsc(c.d)}</small></div>` : '';
}
function vcExtra(c, o) {
  if (!o.etym && !o.syn) return '';   // 둘 다 끄면 예전처럼 뜻만 가운데 (예문 버튼도 숨김)
  const h = vcExtra0(c, o), gs = vcExamples(c), n = gs.reduce((t, g) => t + g[1].length, 0);
  const chips = /class="vs-syw"/.test(h), fs = `font-size:${(VC_XS[o.ysz] || VC_XS.s)[1]}px`;
  if (!n && !chips) return h;
  // 버튼 두 개를 한 줄에 나란히(뜻 바로 아래, 예문을 열어도 같은 자리): [뜻 한번에 보기] [예문 보기]
  const row = `<div class="vs-btnrow">${chips ? `<button type="button" class="vs-meanbtn" data-v="meanall" aria-pressed="false">${VC_ICON.info}<span>뜻/어원</span></button>` : '<span></span>'}${n ? `<button type="button" class="vs-exbtn" data-v="exbtn" data-n="${n}" aria-expanded="false">${VC_ICON.book}<span>예문</span></button>` : '<span></span>'}</div>`;
  const list = n ? `<div class="vs-sy vs-exbox" style="${fs}"><div class="vs-exlist" hidden>${gs.map(g => `<h6>${vcEsc(g[0])} ${g[1].length}</h6>` + g[1].map(x => { const ep = vcExPos(c.t, x[0]), pp = ep || vcPos(c); return `<p class="vs-ex">${vcHl(x[0], c.t, pp, !!ep)}${vcExStars(x[3], g[2])}${x[2] ? `<span class="vs-gm">${vcEsc(x[2])}</span>` : ''}${x[1] ? `<span class="vs-ek">${vcHlKo(x[1], c.d, c.t, pp, !!ep)}</span>` : ''}</p>`; }).join('')).join('')}</div></div>` : '';
  const m = h.match(/^<div class="vs-extra">([\s\S]*)<\/div>$/);
  return `<div class="vs-extra">${row}${m ? m[1] : h}${list}</div>`;
}
function vcDraw(enter) {
  const el = document.getElementById('vcStudy'), o = vcOpt(), total = vcS.keys.length;
  if (vcS.i >= total) { vcStop(); vcResult(el); return; }
  const got = vcS.keys.slice(0, vcS.i).map(k => vcStatus(vcS.m.get(k)));
  const nl = got.filter(x => x === 'l').length, nk = got.filter(x => x === 'k').length;
  const c = vcS.m.get(vcS.keys[vcS.i]), front = o.back ? c.d : c.t, back = o.back ? c.t : c.d, star = vcStarred(c);
  const word = t => `<span class="vs-word">${vcEsc(t)}</span>`;
  el.innerHTML = `
    <div class="vs-top"><button data-v="close" aria-label="닫기">${VC_ICON.close}</button><b>${vcS.i + 1} / ${total}</b>
      <button data-v="menu" aria-label="설정" aria-expanded="false">${VC_ICON.gear}</button></div>
    <div class="vs-menu" hidden><button data-v="shuffle" role="switch" aria-checked="${o.shuffle}">섞기 <i></i></button><button data-v="back" role="switch" aria-checked="${o.back}">뜻을 앞면에 <i></i></button><button data-v="det" role="switch" aria-checked="${!!(o.etym || o.syn)}">자세히 보기 <i></i></button>${[['size', '본문 글씨 크기'], ['esz', '어원 글씨 크기'], ['ysz', '동의어·반의어 글씨 크기']].map(([k, nm]) => `<div class="vs-size" role="group" aria-label="${nm}"><span>${nm}</span>${Object.entries(k === 'size' ? VC_SIZES : VC_XS).map(([z, x]) => `<button data-v="size" data-k="${k}" data-s="${z}" aria-pressed="${o[k] === z}">${x[0]}</button>`).join('')}</div>`).join('')}</div>
    <div class="vs-bar"><i style="width:${vcS.i / total * 100}%"></i></div>
    <div class="vs-count"><span class="l" aria-label="모르는 단어 수 ${nl}">${nl}</span><span class="k" aria-label="아는 단어 수 ${nk}">${nk}</span></div>
    <div class="vs-stage">
      ${vcS.i + 1 < total ? '<div class="vs-under" aria-hidden="true"></div>' : ''}
      <div class="vs-card">
        <div class="vs-inner" tabindex="0" role="button" aria-label="${vcEsc(front)}. 눌러서 뒤집기"><div class="vs-face">${word(front)}</div><div class="vs-face vs-back${o.etym || o.syn ? '' : ' vs-only'}${vcHead(c, o) ? ' vs-hd' : ''}">${word(back)}${vcHead(c, o)}${vcExtra(c, o)}</div></div>
        <button class="vs-say${o.voice ? '' : ' mute'}" data-v="say" aria-label="${o.voice ? '소리 끄기(누르면 음소거)' : '소리 켜기'}" aria-pressed="${!o.voice}">${VC_ICON.say}</button>
        <button class="vs-star" data-v="star" aria-label="별표" aria-pressed="${star}">${VC_ICON.star}</button>
      </div>
    </div>
    <div class="vs-btns"><button data-v="undo" aria-label="되돌리기" ${vcS.hist.length ? '' : 'disabled'}>${VC_ICON.undo}</button><button data-v="play" aria-label="${vcPlaying ? '자동 넘기기 멈춤' : '자동 넘기기 (넘어간 단어는 모르는 단어로)'}">${vcPlaying ? VC_ICON.pause : VC_ICON.play}</button></div>`;
  vcFit();
  if (enter) vcAnim(el.querySelector('.vs-card'), [{ transform: 'scale(.95)' }, { transform: 'none' }], 180);
  vcTick();
  vxWarm(vcS.keys.slice(vcS.i, vcS.i + 4).map(k => vcS.m.get(k))).then(() => { if (o.voice && vcS && vcS.m.get(vcS.keys[vcS.i]) === c) vcSayCard(); });
}
// 글씨 크기: 영어 단어 = 설정 크기(퀴즐렛 30px), 뜻(한글) = 항상 같은 크기, 어원·동의어는 설정 크기 그대로 (글자 수로 줄이지 않음)
const VC_XS = { s: ['작게', 14], m: ['보통', 17], l: ['크게', 21] };   // 어원·동의어 글씨(px)
const VC_SIZES = { s: ['작게', 25], m: ['보통', 30], l: ['크게', 37] };
const VC_MEAN = { s: 20, m: 24, l: 30 };   // 뜻 글씨(px): 단어마다 같음. 길면 줄바꿈, 넘치면 카드 안에서 스크롤
function vcTrimEx() {   // 스크롤 없이 카드 안에: 예문이 넘치면 뒤에서부터 덜어냄(교재 예문 우선 유지)
  document.querySelectorAll('#vcStudy .vs-back').forEach(face => {
    const l = face.querySelector('.vs-exlist'); if (!l || l.hidden) return;
    const all = [...l.querySelectorAll('.vs-ex')]; l.querySelectorAll('.vs-ex[hidden], h6[hidden]').forEach(x => { x.hidden = false; });
    let i = all.length;
    while (face.scrollHeight > face.clientHeight + 1 && i > 1) all[--i].hidden = true;
    l.querySelectorAll('h6').forEach(h => { let n = h.nextElementSibling, any = false; while (n && n.tagName === 'P') { if (!n.hidden) any = true; n = n.nextElementSibling; } h.hidden = !any; });
  });
}
function vcFit() {
  const sz = vcOpt().size, base = (VC_SIZES[sz] || VC_SIZES.m)[1];
  document.querySelectorAll('#vcStudy .vs-stage .vs-word').forEach(w => {
    if (/[가-힣]/.test(w.textContent)) { w.style.fontSize = (VC_MEAN[sz] || VC_MEAN.m) + 'px'; return; }
    let n = base; w.style.overflowWrap = 'normal'; w.style.fontSize = n + 'px';
    while (n > 16 && w.scrollWidth > w.clientWidth) w.style.fontSize = --n + 'px';   // 영어 단어는 한 줄 폭에만 맞춤
    w.style.overflowWrap = '';
  });
}
addEventListener('resize', () => { if (vcS) vcFit(); });
if (document.fonts) document.fonts.addEventListener('loadingdone', () => { if (vcS) vcFit(); });
function vcMarkSay() {
  const b = document.querySelector('#vcStudy .vs-say'); if (!b) return;
  const on = vcOpt().voice;
  b.classList.toggle('mute', !on); b.setAttribute('aria-pressed', String(!on)); b.setAttribute('aria-label', on ? '소리 끄기(누르면 음소거)' : '소리 켜기');
}
function vcSayCard() {   // 지금 보이는 면을 읽음: 단어면 영어, 뜻이면 한국어
  const el = document.querySelector(VC_CARD); if (!el) return;
  const flipped = el.classList.contains('flip');
  vxSay(vcS.m.get(vcS.keys[vcS.i]), flipped !== vcOpt().back ? 'ko' : 'en');
}
function vcResult(el) {
  const cards = vcS.keys.map(k => vcS.m.get(k)), l = cards.filter(c => vcStatus(c) === 'l'), k = cards.filter(c => vcStatus(c) === 'k').length;
  el.innerHTML = `
    <div class="vs-top"><button data-v="close" aria-label="닫기">${VC_ICON.close}</button><b>${vcS.round}번째 끝</b><button data-v="undo" aria-label="마지막 분류 되돌리기" ${vcS.hist.length ? '' : 'disabled'}>${VC_ICON.undo}</button></div>
    <div class="vs-result">
      <div class="vs-sum"><div class="k"><b>${k}</b>아는 단어</div><div class="l"><b>${l.length}</b>모르는 단어</div><div><b>${k + l.length ? Math.round(k / (k + l.length) * 100) : 0}%</b>아는 비율</div></div>
      ${l.length ? `<button class="vc-start" data-v="again">모르는 ${l.length}단어만 다시</button>` : '<p class="vs-done">🎉 모르는 단어가 없어요!</p>'}
      <button class="vc-resume" data-v="reset">처음부터 다시</button>
      ${l.length ? `<ul>${l.map(c => `<li><button class="vx-li" data-v="sayw" data-k="${vcS.keys.indexOf(vcId(c))}" aria-label="${vcEsc(c.t)} 듣기">🔊</button><b>${vcEsc(c.t)}</b><span>${vcEsc(c.d)}</span></li>`).join('')}</ul>` : ''}
    </div>`;
}
// ▶ 자동 넘기기: 앞면 → 뒷면(뜻) → 다음. 저절로 넘어간 단어는 모두 모르는 단어로
let vcPlaying = false, vcTimer = 0;
const VC_WAIT = 2000;
function vcTick(held = 0) {
  clearTimeout(vcTimer);
  if (!vcPlaying) return;
  vcTimer = setTimeout(() => {
    // 읽는 중이면 다 읽고 넘어감 (최대 8초 더)
    const talking = vcOpt().voice && (vxBusy || !vxAudio.paused || !!(window.speechSynthesis && speechSynthesis.speaking));
    if (talking && held < 20) { vcTick(held + 1); return; }
    const card = document.querySelector(VC_CARD); if (!card) return;
    if (card.classList.contains('flip')) { vcMove(-1); return; }
    card.classList.add('flip'); if (vcOpt().voice) vcSayCard(); vcTick();
  }, held ? 400 : VC_WAIT);
}
function vcStop() {
  clearTimeout(vcTimer);
  if (!vcPlaying) return;
  vcPlaying = false;
  const b = document.querySelector('#vcStudy [data-v="play"]');
  if (b) { b.innerHTML = VC_ICON.play; b.setAttribute('aria-label', '자동 넘기기 (넘어간 단어는 모르는 단어로)'); }
}
function vcPlay() {
  if (vcPlaying) { vcStop(); return; }
  vcPlaying = true; vxUnlock();
  const b = document.querySelector('#vcStudy [data-v="play"]');
  b.innerHTML = VC_ICON.pause; b.setAttribute('aria-label', '자동 넘기기 멈춤');
  vcTick();
}
addEventListener('visibilitychange', () => { if (document.hidden) vcStop(); });   // 화면을 끄거나 나가면 멈춤
// ---- 카드 움직임. 넘긴 카드는 복사본(.vs-ghost)이 날아가고, 다음 카드는 기다리지 않고 바로 잡을 수 있음
const VC_CARD = '#vcStudy .vs-stage > .vs-card';
const vcStill = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const vcAnim = (el, frames, ms, easing = 'cubic-bezier(.2,.8,.3,1)') => el && !vcStill() && el.animate ? el.animate(frames, { duration: ms, easing }) : null;
const vcSide = dir => `translate(${dir * (innerWidth / 2 + 260)}px, 40px) rotate(${dir * 18}deg)`;
function vcGhost(card, dir, speed) {   // speed: 손가락이 놓일 때 속도(px/ms), 단추·자동은 0
  const from = card.style.transform || 'none';
  card.style.transition = 'none'; card.style.transform = 'none';
  let r = card.getBoundingClientRect();
  const study = card.closest('#vcStudy');
  if (study && /vs-rot-/.test(study.className)) {   // 돌린 화면에서는 화면 좌표 대신 학습 화면 안 위치로
    let x = 0, y = 0; for (let n = card; n && n !== study; n = n.offsetParent) { x += n.offsetLeft; y += n.offsetTop; }
    r = { left: x, top: y, width: card.offsetWidth, height: card.offsetHeight };
  }
  const g = card.cloneNode(true);
  g.classList.add('vs-ghost'); g.setAttribute('aria-hidden', 'true'); g.inert = true;
  Object.assign(g.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
  const to = vcStill() ? { opacity: 0 } : { transform: vcSide(dir) };
  const ms = vcStill() ? 120 : speed ? Math.round(Math.max(200, Math.min(340, 420 / Math.max(1, speed)))) : 340;
  return () => {   // 새 화면을 그린 뒤에 붙임
    const root = document.getElementById('vcStudy'); if (!root || !g.animate) return;
    root.appendChild(g);
    const a = g.animate([vcStill() ? { opacity: 1 } : { transform: from }, to], { duration: ms, easing: speed ? 'cubic-bezier(.25,.6,.5,1)' : 'cubic-bezier(.45,0,.7,.6)', fill: 'forwards' });
    a.onfinish = a.oncancel = () => g.remove();
  };
}
function vcMove(dir, speed = 0) {   // dir 1 = 오른쪽(아는 단어), -1 = 왼쪽(모르는 단어)
  if (!vcS || vcS.i >= vcS.keys.length) return;
  clearTimeout(vcTimer);
  const card = document.querySelector(VC_CARD); if (!card) return;
  const fly = vcGhost(card, dir, speed);
  const c = vcS.m.get(vcS.keys[vcS.i]);
  vcS.hist.push({ k: vcId(c), prev: vcStatus(c) || '', i: vcS.i, dir, ...(c.s === VC_IDIOM && { rm: rmIdiomSnap(c.k) }) });
  vcMark(c, dir === 1 ? 'k' : 'l');
  vcS.i++;
  vcSave(); vcDraw(true); fly();
}
function vcUndo() {
  vcStop();
  const h = vcS.hist.pop(); if (!h) return;
  const card = vcS.m.get(h.k), dir = h.dir || (vcStatus(card) === 'k' ? 1 : -1);
  document.querySelectorAll('#vcStudy .vs-ghost').forEach(g => g.remove());
  if (h.rm) rmIdiomRestore(card.k, h.rm); else vcMark(card, h.prev);
  vcS.i = h.i;
  vcSave(); vcDraw();
  // 넘어갔던 쪽에서 카드가 되돌아옴
  const el = document.querySelector(VC_CARD);
  vcAnim(el, [{ transform: vcSide(dir) }, { transform: 'none' }], 380, 'cubic-bezier(.2,.85,.3,1.08)');
}
function vcToggleShuffle() {   // 남은 카드만 섞거나 원래 순서로
  const on = !vcOpt().shuffle; vcSetOpt({ shuffle: on });
  const done = vcS.keys.slice(0, vcS.i), seen = new Set(done), rest = vcS.base.filter(k => !seen.has(k));
  vcS.keys = done.concat(on ? vcShuffle(rest) : rest);
  vcSave(); vcDraw(true);
}
function vcStudyClick(e) {
  const hl = e.target.closest('mark.vs-hl'); if (hl) { vcPosTip(hl); e.stopPropagation(); return; }   // 예문 형광펜을 누르면 품사(n. v. adj. adv.)
  const mk = e.target.closest('.vs-add');
  if (mk) { const on = mk.getAttribute('aria-pressed') !== 'true'; mk.setAttribute('aria-pressed', on); mk.classList.toggle('on', on); e.stopPropagation(); return; }   // 형광펜(가져온 뜻)을 누르면 '가져온 뜻' 말풍선
  const b = e.target.closest('button'); if (!b) return;
  const v = b.dataset.v;
  if (v === 'close') vcQuit();
  else if (v === 'play') vcPlay();
  else if (v === 'star') { const c = vcS.m.get(vcS.keys[vcS.i]); vcStar(c); b.setAttribute('aria-pressed', vcStarred(c)); }
  else if (v === 'srcw') {   // 뜻 목록에서 단어를 누르면 뜻 대신 출처 (다시 누르면 뜻)
    const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on);
    const sr = b.querySelector('.vs-sr'), face = b.closest('.vs-back'); b.classList.toggle('vs-src', on);
    if (on) { let mx = 0; sr.innerHTML = vcSrcText(b.dataset.w, b.dataset.o);   // 카드 안에 안 들어가면 단어장 위치를 앞에서부터 줄이고 '외 n곳'
      for (let n = vcLocs(b.dataset.w).length - 1; face.scrollHeight > face.clientHeight + 1 && n >= 1; n--) sr.innerHTML = vcSrcText(b.dataset.w, b.dataset.o, n); }
  }
  else if (v === 'meanall') {   // 파생어·동의어·반의어 뜻을 한 번에 보기/닫기
    const ex = b.closest('.vs-extra'), on = !ex.classList.contains('vs-showm');
    ex.classList.toggle('vs-showm', on); b.setAttribute('aria-pressed', on);
    vcFit();
  }
  else if (v === 'exbtn') {   // 예문 보기/닫기
    const ul = b.closest('.vs-extra').querySelector('.vs-exlist'), on = ul.hidden; ul.hidden = !on;
    b.closest('.vs-extra').classList.toggle('vs-exopen', on); b.closest('.vs-back').classList.toggle('vs-exo', on);   // 예문 화면: 어원·동의어는 숨기고 예문만 (뜻은 맨 위 그대로)
    b.setAttribute('aria-expanded', on); 
    vcFit(); vcTrimEx();
  }
  else if (v === 'undo') vcUndo();
  else if (v === 'shuffle') vcToggleShuffle();
  else if (v === 'size') {
    const k = b.dataset.k || 'size'; vcSetOpt({ [k]: b.dataset.s }); b.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
    if (k === 'size') vcFit(); else document.querySelectorAll('#vcStudy ' + (k === 'esz' ? '.vs-et' : '.vs-sy')).forEach(x => { x.style.fontSize = VC_XS[b.dataset.s][1] + 'px'; });
    if (k !== 'size') vcFit();
  }
  else if (v === 'menu') { vcStop(); const m = document.querySelector('#vcStudy .vs-menu'); m.hidden = !m.hidden; b.setAttribute('aria-expanded', !m.hidden); }
  else if (v === 'det') { const on = !(vcOpt().etym || vcOpt().syn); vcSetOpt({ etym: on, syn: on }); if (on) vcEtLoad(); vcDraw(); const m = document.querySelector('#vcStudy .vs-menu'); if (m) { m.hidden = false; const mb = document.querySelector('#vcStudy [data-v="menu"]'); if (mb) mb.setAttribute('aria-expanded', 'true'); } }
  else if (v === 'back') { vxStop(); vcSetOpt({ [v]: !vcOpt()[v] }); vcDraw(); }
  else if (v === 'say') {   // 🔊가 음성 켜기/끄기 겸용: 소리 나는 중에 누르면 음소거(저절로 읽기도 꺼짐), 조용할 때 누르면 켜고 읽음
    vxUnlock();
    if (vxTalking() || !vcOpt().voice) { const on = !vcOpt().voice; vcSetOpt({ voice: on }); if (on) vcSayCard(); else vxStop(); }
    else vcSayCard();
    vcMarkSay();
  }   // 소리 나는 중에 다시 누르면 끔
  else if (v === 'sayw') { if (vxTalking()) vxStop(); else vxSay(vcS.m.get(vcS.keys[+b.dataset.k]), 'en'); }
  else if (v === 'again') { const c = vcS.keys.map(k => vcS.m.get(k)).filter(x => vcStatus(x) === 'l'); vcStart(c, vcS.title, vcS.round + 1, vcS.first); }
  else if (v === 'reset') {
    const all = vcS.first || vcS.base;
    const idiom = all.some(k => k.startsWith(VC_IDIOM));
    if (!confirm(`이 단어들의 아는 단어·모르는 단어 기록을 지우고 처음부터 할까요?${idiom ? ' (숙어·어휘 카드의 복습 일정은 그대로 둬요)' : ''}`)) return;
    const c = all.map(k => vcS.m.get(k)).filter(Boolean);
    c.forEach(x => vcMark(x, ''));
    vcStart(c, vcS.title, 1);
  }
}
function vcFlip() { const c = document.querySelector(VC_CARD); if (c) { c.classList.toggle('flip'); if (vcOpt().voice) vcSayCard(); } }
function vcSpring(card) {
  card.style.transition = 'transform .35s cubic-bezier(.2,1.35,.4,1), box-shadow .2s'; card.style.transform = ''; card.style.boxShadow = '';
  const u = card.parentNode.querySelector('.vs-under');
  if (u) { u.style.transition = 'transform .25s ease-out'; u.style.transform = ''; }
}
// 손가락 좌표를 학습 화면 기준으로 (세로 고정하려고 돌려 놓은 화면에서는 축이 바뀜)
const vcPt = (root, e) => root.classList.contains('vs-rot-r') ? [e.clientY, -e.clientX] : root.classList.contains('vs-rot-l') ? [-e.clientY, e.clientX] : [e.clientX, e.clientY];
// 밀기: 카드 둘레 어디서 시작해도 됨. 너비의 28% 이상, 또는 빠르게(0.4px/ms) 30px 이상이면 확정, 8px 미만은 누름(뒤집기)
function vcSwipe(root) {
  let d = null;
  root.addEventListener('pointerdown', e => {
    if (d || e.button || !e.target.closest('.vs-stage') || e.target.closest('button, mark.vs-hl, .vs-add')) return;   // 형광펜·칩을 누르면 카드는 그대로
    const card = root.querySelector('.vs-stage > .vs-card'); if (!card) return;
    if (card.getAnimations) card.getAnimations().forEach(a => a.cancel());   // 들어오는 중에도 바로 잡힘
    d = { id: e.pointerId, card, under: root.querySelector('.vs-under'), x0: vcPt(root, e)[0], y0: vcPt(root, e)[1], dx: 0, moved: false, trail: [[e.timeStamp, vcPt(root, e)[0]]], onCard: !!e.target.closest('.vs-card') };
    try { root.setPointerCapture(e.pointerId); } catch (x) {}
    clearTimeout(vcTimer);   // 손가락을 대고 있는 동안은 자동으로 안 넘어감
    card.style.transition = 'none'; if (d.under) d.under.style.transition = 'none';
  });
  root.addEventListener('pointermove', e => {
    if (!d || e.pointerId !== d.id) return;
    const [px, py] = vcPt(root, e);
    d.dx = px - d.x0;
    const dy = py - d.y0;
    if (!d.moved && Math.hypot(d.dx, dy) < 8) return;
    d.moved = true;
    d.trail.push([e.timeStamp, px]); while (d.trail.length > 2 && e.timeStamp - d.trail[0][0] > 90) d.trail.shift();
    const p = Math.min(1, Math.abs(d.dx) / (d.card.offsetWidth * .28));
    // 카드가 손가락을 따라오며 살짝 기움
    d.card.style.transform = vcStill() ? `translateX(${d.dx}px)` : `translate(${d.dx}px, ${dy * .25}px) rotate(${Math.max(-15, Math.min(15, d.dx / 20))}deg)`;
    if (d.under) d.under.style.transform = `scale(${.95 + p * .05})`;
    const right = d.dx > 0;
    d.card.style.boxShadow = `0 0 0 ${2 + p * 2}px color-mix(in srgb, ${right ? '#3ccf8e' : '#ff9a3d'} ${Math.round(p * 100)}%, transparent)`;
  });
  const up = e => {
    if (!d || e.pointerId !== d.id) return;
    const x = d; d = null;
    if (!x.card.isConnected) return;   // 그 사이 키보드·자동으로 넘어감
    if (e.type === 'pointercancel') { vcSpring(x.card); vcTick(); return; }
    if (!x.moved) { vcSpring(x.card); if (x.onCard) { vcStop(); vcFlip(); } return; }
    const [t0, x0] = x.trail[0], v = (vcPt(root, e)[0] - x0) / Math.max(1, e.timeStamp - t0), adx = Math.abs(x.dx);
    const back = Math.abs(v) >= .3 && Math.sign(v) !== Math.sign(x.dx);   // 되돌려 놓으려고 반대로 튕김
    if (!back && (adx >= x.card.offsetWidth * .28 || (Math.abs(v) >= .4 && adx >= 30))) vcMove(Math.sign(x.dx), Math.max(Math.abs(v), 1.01));
    else { vcSpring(x.card); vcTick(); }
  };
  root.addEventListener('pointerup', up);
  root.addEventListener('pointercancel', up);
}
addEventListener('keydown', e => {
  if (!vcS) return;
  const k = e.key;
  if (k === 'Escape') vcQuit();
  else if (k === ' ' || (k === 'Enter' && e.target.classList.contains('vs-inner'))) { if (k === ' ' && e.target.tagName === 'BUTTON') return; vcStop(); vcFlip(); }
  else if (k === 'ArrowRight') { if (!e.repeat) vcMove(1); }
  else if (k === 'ArrowLeft') { if (!e.repeat) vcMove(-1); }
  else if ((e.ctrlKey || e.metaKey) && k.toLowerCase() === 'z') vcUndo();
  else return;
  e.preventDefault();
});

// ---- 📖 독해 연습: 분야를 고르고 예문을 읽다가 모르는 단어를 눌러 '독해 담은 단어' 단어장에 담기
const VC_MINE = '독해 담은 단어', VC_PAGE = 10;
const vcReadSets = () => vcBaseRead;
const vcReadBtn = () => `<button class="vc-resume" data-v="read">📖 독해 연습하기</button>`;
let vcR = null;   // {f: 분야 번호, ko: 해석 펼친 문장들, pick: 누른 단어}
const vcReadPos = () => Object.assign({ f: '', p: {} }, vcGet('yp-voc-read-pos', {}));
const vcMine = () => vcSets().find(s => s.id === VC_MINE);
const vcMineHas = w => { const m = vcMine(); return !!m && m.ch.some(c => c.w.some(x => x[0].toLowerCase() === w.toLowerCase())); };
function vcReadOpen() {
  const all = vcReadSets(), pos = vcReadPos();
  vcR = { f: Math.max(0, all.findIndex(x => x.name === pos.f)), ko: new Set(), pick: null };
  let el = document.getElementById('vcRead');
  if (!el) {
    el = document.createElement('div'); el.id = 'vcRead'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', '독해 연습');
    document.body.appendChild(el);
    el.addEventListener('click', vcReadClick);
    el.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.classList.contains('vr-w')) { e.preventDefault(); e.target.click(); } });
    ['touchstart', 'touchmove'].forEach(ev => el.addEventListener(ev, e => e.stopPropagation(), { passive: true }));
    history.pushState({ vc: 1 }, '');
  }
  document.documentElement.classList.add('vc-lock');
  vcReadDraw(true);
}
function vcReadClose() {
  const el = document.getElementById('vcRead'); if (!el) return;
  el.remove(); vcR = null;
  document.documentElement.classList.remove('vc-lock');
  vcRender();
}
// 예문 속 표제어는 색을 입힘 (lost the case ↔ lose a case처럼 모양이 조금 달라도)
function vcReadWords(en, head, i) {
  const keys = head.toLowerCase().split(/[^a-z']+/).filter(w => w.length > 2 && !['the', 'and', 'for'].includes(w));
  const hit = w => keys.some(k => w === k || (k.length > 3 && w.startsWith(k.slice(0, Math.max(4, k.length - 2)))));
  return en.split(/([A-Za-z]+(?:['’\-][A-Za-z]+)*)/).map((t, j) => j % 2
    ? `<span class="vr-w${hit(t.toLowerCase()) ? ' key' : ''}" role="button" tabindex="0" data-i="${i}">${vcEsc(t)}</span>` : vcEsc(t)).join('');
}
function vcReadDraw(top) {
  const el = document.getElementById('vcRead'), all = vcReadSets(), f = all[vcR.f], pos = vcReadPos();
  const pages = Math.ceil(f.s.length / VC_PAGE), p = Math.min(pos.p[f.name] || 0, pages - 1);
  const y = top ? 0 : el.querySelector('.vr-list').scrollTop, x = el.querySelector('.vr-fields');
  const fx = x ? x.scrollLeft : 0, n = vcMine() ? vcCount(vcMine()) : 0, k = vcR.pick;
  el.innerHTML = `
    <div class="vs-top"><button data-v="close" aria-label="닫기">✕</button><b>${p * VC_PAGE + 1}~${Math.min(f.s.length, (p + 1) * VC_PAGE)} / ${f.s.length}</b><span><small>담은 단어 ${n}</small></span></div>
    <div class="vr-fields" role="group" aria-label="분야">${all.map((x, i) => `<button data-v="field" data-i="${i}" aria-pressed="${i === vcR.f}">${vcEsc(x.name)}</button>`).join('')}</div>
    <ol class="vr-list">${f.s.slice(p * VC_PAGE, (p + 1) * VC_PAGE).map((s, j) => {
      const i = p * VC_PAGE + j, open = vcR.ko.has(i);
      return `<li><p lang="en"><small>${i + 1}</small>${vcReadWords(s[2], s[0], i)}</p><button class="vr-ko" data-v="ko" data-i="${i}" aria-expanded="${open}">${open ? vcEsc(s[3]) : '해석 보기'}</button></li>`;
    }).join('')}
      <li class="vr-nav"><button data-v="prev" ${p ? '' : 'disabled'}>‹ 이전</button><span>${p + 1} / ${pages}</span><button data-v="next" ${p < pages - 1 ? '' : 'disabled'}>다음 ›</button></li>
    </ol>
    ${k ? `<div class="vr-pick" role="status"><div><b>${vcEsc(k.w)}</b><span>${vcEsc(k.d || '뜻은 예문 해석으로 담겨요')}</span></div>
      <button data-v="save">${vcMineHas(k.w) ? '빼기' : '+ 단어장에 담기'}</button></div>` : '<p class="vs-help">모르는 단어를 누르면 단어장에 담을 수 있어요</p>'}`;
  el.querySelector('.vr-list').scrollTop = y;
  el.querySelector('.vr-fields').scrollLeft = fx;
}
// 누른 단어의 뜻: 그 문장의 표제어 → 넣어 둔 단어장에서 같은 단어(복수형 s는 떼고도 찾음)
function vcReadFind(el) {
  const s = vcReadSets()[vcR.f].s[+el.dataset.i], w = el.textContent, low = w.toLowerCase();
  if (el.classList.contains('key')) return { w: s[0], d: s[1], ko: s[3] };
  for (const t of [low, low.replace(/s$/, ''), low.replace(/es$/, '')]) {
    for (const set of vcSets()) for (const c of set.ch) { const hit = c.w.find(x => x[0].toLowerCase() === t); if (hit) return { w: hit[0], d: hit[1], ko: s[3] }; }
  }
  return { w: low, d: '', ko: s[3] };
}
function vcReadSave() {
  const k = vcR.pick, sets = vcStored(), name = vcReadSets()[vcR.f].name;
  let m = sets.find(s => s.id === VC_MINE);
  if (!m) sets.push(m = { id: VC_MINE, name: VC_MINE, ch: [] });
  if (vcMineHas(k.w)) m.ch.forEach(c => c.w = c.w.filter(x => x[0].toLowerCase() !== k.w.toLowerCase()));
  else {
    let c = m.ch.find(c => c.t === name);
    if (!c) m.ch.push(c = { n: Math.max(0, ...m.ch.map(c => c.n)) + 1, t: name, w: [] });
    const w = [k.w, k.d || `예문: ${k.ko}`];
    c.w.push(w); vcMark({ s: VC_MINE, k: vcKey(w) }, 'l');   // 담은 단어는 '모르는 단어'부터
  }
  m.ch = m.ch.filter(c => c.w.length);
  if (!vcPut('yp-voc-sets', m.ch.length ? sets : sets.filter(s => s !== m))) alert('저장 공간이 모자라 담지 못했어요.');
}
function vcReadClick(e) {
  const b = e.target.closest('button, .vr-w'); if (!b) return;
  const v = b.dataset.v, all = vcReadSets(), pos = vcReadPos(), name = all[vcR.f].name;
  if (v === 'close') { if (history.state && history.state.vc) history.back(); else vcReadClose(); return; }
  if (b.classList.contains('vr-w')) { vcR.pick = vcReadFind(b); vcReadDraw(); return; }
  if (v === 'ko') { const i = +b.dataset.i; vcR.ko.has(i) ? vcR.ko.delete(i) : vcR.ko.add(i); vcReadDraw(); return; }
  if (v === 'save') { vcReadSave(); vcReadDraw(); return; }
  if (v === 'field') { vcR.f = +b.dataset.i; pos.f = all[vcR.f].name; }
  else { pos.f = name; pos.p[name] = Math.max(0, (pos.p[name] || 0) + (v === 'next' ? 1 : -1)); }
  vcR.ko.clear(); vcR.pick = null;
  vcPut('yp-voc-read-pos', pos);
  vcReadDraw(true);
}

// ---- 기존 학습기 어휘에 단어장별 '○○ 출제' 표시만 (MD33000 두 파일은 'MD33000 출제' 하나) (요약표 첫 칸·규칙 카드 제목이 표제어와 똑같을 때)
function vcSources() {   // 단어 → 그 단어가 들어 있는 단어장 이름들
  const m = new Map();
  vcSets().filter(s => s.id !== VC_MINE && s.id !== VC_IDIOM).forEach(s => { const name = vcIsMD(s) ? 'MD33000' : vcName(s); s.ch.forEach(c => c.w.forEach(w => { const k = w[0].toLowerCase(); if (!m.has(k)) m.set(k, new Set()); m.get(k).add(name); })); });
  return m;
}
function vcMarkQuiz() {
  const f = document.getElementById('quizFrame'), doc = f && f.contentDocument;
  if (!doc || !doc.body) return;
  const words = vcSources();
  if (!doc.getElementById('vcStyle')) {
    const st = doc.createElement('style'); st.id = 'vcStyle';
    st.textContent = '.md33{display:inline-block;margin-left:6px;padding:0 6px;border:1px solid #d9822b;border-radius:99px;color:#d9822b;font-size:11px;font-weight:700;line-height:1.6;white-space:nowrap;vertical-align:middle}';
    doc.head.appendChild(st);
  }
  doc.querySelectorAll('.md33').forEach(x => x.remove());   // 단어장을 넣거나 빼면 새로 붙임
  doc.querySelectorAll('[data-md33]').forEach(x => delete x.dataset.md33);
  const run = () => doc.querySelectorAll('.sumt td:first-child, .rcard .rule').forEach(el => {
    if (el.dataset.md33 || el.children.length) return;
    const from = words.get(el.textContent.trim().toLowerCase());
    if (!from) return;
    el.dataset.md33 = '1';
    from.forEach(name => { const tag = doc.createElement('span'); tag.className = 'md33'; tag.textContent = `${name} 출제`; el.appendChild(tag); });
  });
  if (f.vcObs) f.vcObs.disconnect();
  if (!words.size) return;
  f.vcObs = new f.contentWindow.MutationObserver(run);
  f.vcObs.observe(doc.body, { childList: true, subtree: true });
  run();
}

(function vcSetup() {
  const anchor = document.querySelector('[data-page]'); if (!anchor) return;
  const sec = document.createElement('section');
  sec.className = 'card vc'; sec.id = 'secVoca'; sec.dataset.page = 'study'; sec.dataset.sub = 'en'; sec.dataset.ord = '-1';
  sec.innerHTML = `<h2>📚 어휘 학습 <small>파일별 단어장</small></h2><div id="vcBody"></div>`;
  anchor.parentNode.appendChild(sec);
  const body = sec.querySelector('#vcBody');
  body.addEventListener('click', vcClick);
  const hook = () => {
    const f = document.getElementById('quizFrame');
    if (f && !f.vcHooked) { f.vcHooked = true; f.addEventListener('load', vcMarkQuiz); vcMarkQuiz(); }
  };
  addEventListener('load', () => { hook(); vcRender(); });
  addEventListener('hashchange', () => setTimeout(() => { if (location.hash === '#study') vcRender(); }, 0));
  addEventListener('storage', e => { if (e.key && e.key.startsWith('yp-voc-')) { vcSt = vcGet('yp-voc-st', {}); vcStars = vcGet('yp-voc-star', {}); if (!vcS) vcRender(); } });
  vcRender();
  vcLoad();
})();

// 12-28 이어서 하기 줄을 꾹 누르면(0.6초) 그 항목만 목록에서 지움 (지우기 전에 한 번 물음)
(function () {
  let t = null, hit = false;
  const stop = () => { clearTimeout(t); t = null; };
  document.addEventListener('pointerdown', e => {
    const b = e.target.closest && e.target.closest('#vcPick .vc-resume[data-v="resume"]'); if (!b) return;
    hit = false; stop();
    t = setTimeout(() => {
      hit = true; t = null;
      if (confirm('이 이어서 하기를 목록에서 지울까요?\n' + b.textContent.replace('이어서 하기 · ', ''))) { vcDropSes(b.dataset.d); vcPickDraw(); }
    }, 600);
  });
  ['pointerup', 'pointercancel', 'pointermove', 'scroll'].forEach(n => document.addEventListener(n, stop, true));
  document.addEventListener('click', e => { if (hit && e.target.closest && e.target.closest('#vcPick .vc-resume')) { e.stopImmediatePropagation(); e.preventDefault(); } hit = false; }, true);
  document.addEventListener('contextmenu', e => { if (e.target.closest && e.target.closest('#vcPick .vc-resume')) e.preventDefault(); });
})();
