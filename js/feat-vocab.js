// 📚 어휘 학습: 단어 md 파일 하나 = 단어장 하나. 학습 › 영어 맨 위 카드 + 스와이프 낱말카드
// - 단어는 저장소에 넣지 않음(저작권). 사용자가 md 파일을 고르면 이 기기 localStorage에만 저장
// - 저장: yp-voc-sets [{id,name,ch:[{n,w:[[단어,뜻]]}]}] · yp-voc-st {세트id:{'단어|뜻':'k'|'l'}} (k 알아요, l 학습 중)
// - '예문' 칸이 있는 md는 독해 연습용: yp-voc-read [{name,s:[[단어,뜻,예문,해석]]}] (## 분야) · yp-voc-read-pos {f:분야,p:{분야:쪽}}
//         yp-voc-opt {shuffle,unknownOnly,merge,sorting,back,tab,sel:{탭:[챕터]}} · yp-voc-ses (이어서 하기)
// - 기존 학습기 어휘(V1~V8)는 합치지 않고, MD33000과 겹치는 표제어 옆에 'MD33000 출제' 표시만 (vcMarkQuiz)

const vcGet = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch { return d; } };
const vcPut = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
const vcEsc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const vcSets = () => vcGet('yp-voc-sets', []);
const vcOpt = () => Object.assign({ shuffle: false, unknownOnly: false, merge: false, sorting: true, back: false, tab: '', sel: {} }, vcGet('yp-voc-opt', {}));
const vcSetOpt = o => vcPut('yp-voc-opt', Object.assign(vcOpt(), o));
let vcSt = vcGet('yp-voc-st', {});
const vcKey = w => w[0] + '|' + w[1];
const vcStatus = c => (vcSt[c.s] || {})[c.k];
function vcMark(c, v) { const m = vcSt[c.s] = vcSt[c.s] || {}; if (v) m[c.k] = v; else delete m[c.k]; vcPut('yp-voc-st', vcSt); }

// ---- md 읽기: '## 챕터 N' = 챕터, 표의 '| 번호 | 단어 | 뜻 |' 또는 '| 단어 | 뜻 |' 한 줄 = 카드 하나
function vcMergeDef(a, b) {
  const parts = a.split(';').map(x => x.trim()).filter(Boolean);
  b.split(';').map(x => x.trim()).filter(Boolean).forEach(p => {
    if (parts.some(x => x.includes(p))) return;
    const i = parts.findIndex(x => p.includes(x));
    if (i >= 0) parts[i] = p; else parts.push(p);
  });
  return parts.join('; ');
}
function vcParse(text, fileName) {
  const ch = []; let cur = null, title = '', head = false;
  const chapter = (n, t) => { cur = ch.find(c => c.n === n); if (!cur) ch.push(cur = { n, w: [] }); if (t) cur.t = t; };
  for (const line of String(text).replace(/^\uFEFF/, '').split(/\r?\n/)) {
    let m;
    if (!title && (m = line.match(/^#\s+(.+)/))) { title = m[1]; continue; }
    if ((m = line.match(/^##+\s*(?:챕터|Chapter|Day|DAY)\s*(\d+)(.*)/i)) || (m = line.match(/^##+\s*(\d+)\s*(?:챕터|장|일차)(.*)/))) {
      const t = m[2].replace(/^[\s.:)\-—–]+/, '').trim();   // '## 챕터 3 문화·언어'처럼 짧은 이름이 붙으면 격자에 이름을 씀
      chapter(+m[1], t.length <= 10 && !/[()~]/.test(t) ? t : ''); head = false; continue;
    }
    if (!/^\s*\|/.test(line)) { head = false; continue; }
    const cells = line.replace(/\\\|/g, '\u0001').trim().replace(/^\||\|$/g, '').split('|').map(x => x.replace(/\u0001/g, '|').replace(/\*\*/g, '').trim());
    if (cells.every(x => /^:?-{2,}:?$/.test(x))) { head = true; continue; }
    if (!head || cells.length < 2) continue;   // 표의 제목 줄은 건너뜀
    if (cells.length > 2 && /^\d+\.?$/.test(cells[0])) cells.shift();
    const [term, def] = cells;
    if (!term || !def) continue;
    if (!cur) chapter(1);
    cur.w.push([term, def]);
  }
  // 겹침 정리: 같은 챕터의 같은 단어는 뜻을 합쳐 한 장, 다른 챕터에 단어·뜻이 똑같이 또 나오면 뺌(뜻이 다르면 둘 다 둠)
  const seen = new Set();
  ch.forEach(c => {
    const by = new Map();
    c.w.forEach(([t, d]) => { const k = t.toLowerCase(); if (by.has(k)) by.get(k)[1] = vcMergeDef(by.get(k)[1], d); else by.set(k, [t, d]); });
    c.w = [...by.values()].filter(w => { const k = vcKey(w).toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; });
  });
  const name = (title || fileName.replace(/\.(md|markdown|txt)$/i, '').replace(/_/g, ' ')).replace(/\([^)]*\)/g, '').replace(/표제어/g, '').replace(/\s+/g, ' ').trim();
  return { id: name, name, ch: ch.filter(c => c.w.length).sort((a, b) => a.n - b.n) };
}
const vcCount = s => s.ch.reduce((a, c) => a + c.w.length, 0);

async function vcImport(files) {
  const sets = vcSets(), done = [], fail = [];
  for (const f of files) {
    const text = await f.text();
    const read = vcParseRead(text);
    if (read.length) { const n = vcSaveRead(read); if (n) done.push(`독해 예문 ${n}문장`); else fail.push(f.name); continue; }
    const s = vcParse(text, f.name);
    if (!vcCount(s)) { fail.push(f.name); continue; }
    const i = sets.findIndex(x => x.id === s.id);
    if (i >= 0) sets[i] = s; else sets.push(s);
    done.push(`${s.name} ${vcCount(s)}단어`);
  }
  if (done.length && !vcPut('yp-voc-sets', sets)) { vcMsg = '저장 공간이 모자라 넣지 못했어요.'; vcRender(); return; }
  vcMsg = (done.length ? `넣었어요: ${done.join(' · ')}` : '') + (fail.length ? ` 표를 못 읽은 파일: ${fail.join(', ')}` : '');
  const first = vcTabs().find(t => t.sets.some(s => done.some(d => d.startsWith(s.name + ' '))));
  if (first) vcSetOpt({ tab: first.id });
  vcRender(); vcMarkQuiz();
}

// ---- 탭(단어장)과 고른 챕터
const vcIsMD = s => /^MD33000/i.test(s.name);
// '한꺼번에' 스위치를 켜면 MD33000 파일들(빈출어+접두어)이 탭 하나로 묶임
function vcTabs() {
  const sets = vcSets(), md = sets.filter(vcIsMD), merge = vcOpt().merge && md.length > 1;
  const one = s => ({ id: s.id, label: s.name.replace(/^MD33000\s*/i, '') || s.name, sets: [s] });
  if (!merge) return sets.map(one);
  return [{ id: '*md', label: md.map(s => one(s).label).join(' + '), sets: md }, ...sets.filter(s => !vcIsMD(s)).map(one)];
}
function vcTab() { const tabs = vcTabs(), id = vcOpt().tab; return tabs.find(t => t.id === id) || tabs.find(t => t.sets.some(s => s.id === id)) || tabs[0]; }
const vcChName = (tab, n) => { for (const s of tab.sets) { const c = s.ch.find(c => c.n === n); if (c && c.t) return c.t; } return ''; };
const vcChapters = tab => [...new Set(tab.sets.flatMap(s => s.ch.map(c => c.n)))].sort((a, b) => a - b);
function vcSel(tab) { const all = vcChapters(tab), s = vcOpt().sel[tab.id]; return s ? s.filter(n => all.includes(n)) : all.slice(0, 1); }
function vcSaveSel(tab, list) { const sel = vcOpt().sel; sel[tab.id] = list; vcSetOpt({ sel }); }
function vcCards(tab, nums) {
  const want = new Set(nums), out = [];
  tab.sets.forEach(s => s.ch.forEach(c => { if (want.has(c.n)) c.w.forEach(w => out.push({ s: s.id, k: vcKey(w), t: w[0], d: w[1] })); }));
  return out;
}

// ---- 시작 화면 (A안: 챕터 격자)
let vcMsg = '', vcOpen = false;
function vcRender() {
  const box = document.getElementById('vcBody'); if (!box) return;
  const sets = vcSets(), o = vcOpt();
  if (!sets.length) {
    box.innerHTML = `<p class="vc-empty">단어 md 파일을 넣으면 챕터별로 낱말카드를 넘길 수 있어요.<br>파일은 이 기기에만 저장돼요.</p>
      <button class="vc-start" data-v="add">+ md 파일 넣기</button>${vcReadBtn()}${vcMsg ? `<p class="vc-msg" role="status">${vcEsc(vcMsg)}</p>` : ''}`;
    return;
  }
  const tabs = vcTabs(), tab = vcTab(), nums = vcChapters(tab), sel = vcSel(tab), md = sets.filter(vcIsMD);
  const cards = vcCards(tab, sel), unknown = cards.filter(c => vcStatus(c) === 'l').length, n = o.unknownOnly ? unknown : cards.length;
  const named = nums.some(x => vcChName(tab, x));
  const shown = vcOpen || named || nums.length <= 15 ? nums : nums.slice(0, 15);
  const hidden = sel.filter(x => !shown.includes(x)).length;
  const label = sel.length === nums.length && sel.length > 1 ? '전체' : sel.length > (named ? 2 : 4) ? `${sel.length}개 ${named ? '분야' : '챕터'}` : named ? sel.map(x => vcChName(tab, x) || x).join(', ') : sel.join('·') + '챕터';
  const ses = vcGet('yp-voc-ses', null);
  box.innerHTML = `
    <div class="vc-tabs" role="group" aria-label="단어장">${tabs.map(t => `<button data-v="tab" data-id="${vcEsc(t.id)}" aria-pressed="${t.id === tab.id}">${vcEsc(t.label)} <small>${t.sets.reduce((a, s) => a + vcCount(s), 0)}</small></button>`).join('')}<button data-v="add">+ md</button></div>
    ${md.length > 1 ? `<button class="vc-switch" data-v="merge" role="switch" aria-checked="${o.merge}"><span>빈출어 + 접두어 한꺼번에 학습</span><i></i></button>` : ''}
    <div class="vc-row"><span class="vc-hint">눌러서 고르기 · 누른 채 끌면 여러 개</span><button class="vc-all" data-v="all">${sel.length === nums.length ? '선택 모두 풀기' : `전체 ${nums.length}챕터 선택`}</button></div>
    <div class="vc-grid${named ? ' named' : ''}">${shown.map(x => {
      const c = vcCards(tab, [x]), k = c.filter(w => vcStatus(w) === 'k').length;
      return `<button class="vc-ch" data-n="${x}" aria-pressed="${sel.includes(x)}" aria-label="${vcEsc(vcChName(tab, x) || '챕터 ' + x)}, ${c.length}단어 중 ${k}개 알아요">${vcEsc(vcChName(tab, x) || x)}<i style="width:${c.length ? k / c.length * 100 : 0}%"></i></button>`;
    }).join('')}</div>
    ${!named && nums.length > 15 ? `<button class="vc-more" data-v="more">${vcOpen ? '접기 ▴' : `${nums[15]}~${nums[nums.length - 1]}챕터 펼치기 ▾${hidden ? ` (${hidden}개 선택됨)` : ''}`}</button>` : ''}
    <div class="vc-modes">
      <button data-v="order" aria-pressed="${!o.shuffle}">→ 순서대로</button>
      <button data-v="shuffle" aria-pressed="${o.shuffle}">🔀 섞기</button>
      <button data-v="unknown" aria-pressed="${o.unknownOnly}">모르는 것만 ${unknown}</button>
    </div>
    <button class="vc-start" data-v="start" ${n ? '' : 'disabled'}>${!sel.length ? '챕터를 고르세요' : !n ? '모르는 단어가 없어요' : `▶ ${label} 시작 (${o.unknownOnly ? '모르는 ' : ''}${n}단어)`}</button>
    ${ses && ses.i < ses.keys.length ? `<button class="vc-resume" data-v="resume">이어서 하기 · ${vcEsc(ses.title)} ${ses.i + 1}/${ses.keys.length}</button>` : ''}
    ${vcReadBtn()}
    ${vcMsg ? `<p class="vc-msg" role="status">${vcEsc(vcMsg)}</p>` : ''}
    <button class="vc-del" data-v="del">이 단어장 파일 빼기</button>`;
}
function vcClick(e) {
  const b = e.target.closest('button'); if (!b) return;
  const v = b.dataset.v, o = vcOpt();
  if (v === 'add') { document.getElementById('vcFile').click(); return; }
  if (v === 'read') { if (vcReadSets().length) vcReadOpen(); else { vcMsg = '분야별 독해예문 md를 넣으면 시작할 수 있어요.'; vcRender(); document.getElementById('vcFile').click(); } return; }
  const tab = vcTab(); if (!tab) return;
  if (v === 'start') { const c = vcCards(tab, vcSel(tab)).filter(x => !o.unknownOnly || vcStatus(x) === 'l'); vcStart(c, tab.label, 1); return; }
  if (v === 'resume') { vcResume(); return; }
  vcMsg = '';
  if (b.classList.contains('vc-ch')) {   // 손가락·마우스는 아래 vcDrag가 처리, 여기는 키보드(Enter·Space)
    if (e.detail) return;
    const x = +b.dataset.n, sel = vcSel(tab);
    vcSaveSel(tab, sel.includes(x) ? sel.filter(y => y !== x) : [...sel, x].sort((a, c) => a - c));
    vcRender(); document.querySelector(`#vcBody .vc-ch[data-n="${x}"]`).focus(); return;
  }
  if (v === 'tab') { vcSetOpt({ tab: b.dataset.id }); vcOpen = false; }
  if (v === 'merge') vcSetOpt({ merge: !o.merge, tab: !o.merge ? '*md' : vcSets().filter(vcIsMD)[0].id });
  if (v === 'all') { const nums = vcChapters(tab); vcSaveSel(tab, vcSel(tab).length === nums.length ? [] : nums); }
  if (v === 'more') vcOpen = !vcOpen;
  if (v === 'order') vcSetOpt({ shuffle: false });
  if (v === 'shuffle') vcSetOpt({ shuffle: true });
  if (v === 'unknown') vcSetOpt({ unknownOnly: !o.unknownOnly });
  if (v === 'del') {
    if (!confirm(`'${tab.sets.map(s => s.name).join(', ')}' 단어장을 뺄까요? 알아요·학습 중 기록은 남아서 다시 넣으면 이어져요.`)) return;
    const ids = tab.sets.map(s => s.id);
    vcPut('yp-voc-sets', vcSets().filter(s => !ids.includes(s.id)));
    localStorage.removeItem('yp-voc-ses');
    vcRender(); vcMarkQuiz(); return;
  }
  vcRender();
}

// ---- 챕터 끌어 고르기: 누른 챕터부터 지금 손가락이 있는 챕터까지 한 번에 (아래 줄까지)
// 마우스는 바로, 손가락은 잠깐(0.22초) 누르고 있거나 옆으로 밀면 시작. 바로 위아래로 밀면 화면 스크롤
function vcDrag(body) {
  let d = null;
  const chAt = (x, y) => {
    const g = body.querySelector('.vc-grid'); if (!g) return null;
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
    body.querySelectorAll('.vc-ch').forEach(el => el.setAttribute('aria-pressed', d.sel.has(+el.dataset.n)));
  };
  const begin = () => {
    if (!d || d.live) return;
    d.live = true; body.classList.add('vc-dragging');
    if (d.type !== 'mouse' && navigator.vibrate) navigator.vibrate(12);
    paint(d.from);
  };
  const scrollTick = () => {   // 끄는 중 화면 위·아래 끝에 닿으면 따라 내려감
    if (!d || !d.live) return;
    const v = d.y > innerHeight - 110 ? 9 : d.y < 110 ? -9 : 0;
    if (v) {
      if (v > 0 && !vcOpen && d.nums.length > 15) { vcOpen = true; vcRender(); paint(d.last); }
      scrollBy(0, v);
      const el = chAt(d.x, d.y); if (el) paint(d.last = +el.dataset.n);
    }
    d.raf = requestAnimationFrame(scrollTick);
  };
  const end = save => {
    if (!d) return;
    clearTimeout(d.timer); cancelAnimationFrame(d.raf);
    body.classList.remove('vc-dragging');
    const tab = vcTab(), was = d; d = null;
    if (save && was.sel) vcSaveSel(tab, [...was.sel].sort((a, b) => a - b));
    vcRender();
  };
  body.addEventListener('pointerdown', e => {
    const ch = e.target.closest('.vc-ch'); if (!ch || e.button || d) return;
    const tab = vcTab(), base = new Set(vcSel(tab));
    d = { id: e.pointerId, type: e.pointerType, from: +ch.dataset.n, last: +ch.dataset.n, base, on: !base.has(+ch.dataset.n), nums: vcChapters(tab), x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY };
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
  });
  addEventListener('pointerup', e => {
    if (!d || e.pointerId !== d.id) return;
    if (!d.live) begin();   // 짧게 누름 = 하나 켜고 끄기
    end(true);
  });
  addEventListener('pointercancel', e => { if (d && e.pointerId === d.id) end(d.live); });
  body.addEventListener('touchmove', e => { if (d && d.live) e.preventDefault(); }, { passive: false });
  body.addEventListener('contextmenu', e => { if (e.target.closest('.vc-ch')) e.preventDefault(); });
  // 격자에서 아래로 끌 때 앱의 '당겨서 새로고침'·뒤로 밀기가 같이 움직이지 않게
  body.addEventListener('touchstart', e => { if (e.target.closest('.vc-grid')) e.stopPropagation(); }, { passive: true });
}

// ---- 학습 화면 (B안: 카드 하나 + 밀기)
let vcS = null, vcBusy = false;
const vcShuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const vcId = c => c.s + '\u0001' + c.k;
function vcStart(cards, title, round, first) {
  if (!cards.length) return;
  const base = cards.map(vcId);
  vcS = { title, round, base, first: first || base, keys: vcOpt().shuffle ? vcShuffle(base) : base.slice(), i: 0, hist: [] };
  vcSave(); vcShowStudy();
}
function vcIndex() {
  const m = new Map();
  vcSets().forEach(s => s.ch.forEach(c => c.w.forEach(w => { const card = { s: s.id, k: vcKey(w), t: w[0], d: w[1] }; m.set(vcId(card), card); })));
  return m;
}
function vcResume() {
  const s = vcGet('yp-voc-ses', null); if (!s) return;
  const m = vcIndex();
  s.i = s.keys.slice(0, s.i).filter(k => m.has(k)).length;
  s.keys = s.keys.filter(k => m.has(k)); s.base = s.base.filter(k => m.has(k)); s.hist = [];
  if (!s.keys.length) { localStorage.removeItem('yp-voc-ses'); vcRender(); return; }
  vcS = s; vcShowStudy();
}
const vcSave = () => vcPut('yp-voc-ses', { title: vcS.title, round: vcS.round, base: vcS.base, first: vcS.first, keys: vcS.keys, i: vcS.i, hist: vcS.hist.slice(-50) });
function vcShowStudy() {
  let el = document.getElementById('vcStudy');
  if (!el) {
    el = document.createElement('div'); el.id = 'vcStudy'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', '낱말카드');
    document.body.appendChild(el);
    el.addEventListener('click', vcStudyClick);
    ['touchstart', 'touchmove'].forEach(ev => el.addEventListener(ev, e => e.stopPropagation(), { passive: true }));
    vcSwipe(el);
    history.pushState({ vc: 1 }, '');   // 폰 뒤로 가기 = 카드 닫기
  }
  vcS.m = vcIndex(); vcBusy = false;
  document.documentElement.classList.add('vc-lock');
  vcDraw();
}
function vcClose() {
  const el = document.getElementById('vcStudy'); if (!el) return;
  el.remove(); vcS = null; vcBusy = false;
  document.documentElement.classList.remove('vc-lock');
  vcRender();
}
const vcQuit = () => { if (history.state && history.state.vc) history.back(); else vcClose(); };
addEventListener('popstate', () => { vcClose(); vcReadClose(); });
addEventListener('hashchange', () => { vcClose(); vcReadClose(); });

function vcDraw(enter) {
  const el = document.getElementById('vcStudy'), o = vcOpt(), total = vcS.keys.length;
  const got = vcS.keys.slice(0, vcS.i).map(k => vcStatus(vcS.m.get(k)));
  const nl = got.filter(x => x === 'l').length, nk = got.filter(x => x === 'k').length;
  if (vcS.i >= total) { vcResult(el); return; }
  const c = vcS.m.get(vcS.keys[vcS.i]), front = o.back ? c.d : c.t, back = o.back ? c.t : c.d;
  el.innerHTML = `
    <div class="vs-top"><button data-v="close" aria-label="닫기">✕</button><b>${vcS.i + 1} / ${total}</b>
      <span><button data-v="shuffle" aria-pressed="${o.shuffle}" aria-label="섞기 ${o.shuffle ? '켜짐' : '꺼짐'}">🔀</button><button data-v="menu" aria-label="옵션" aria-expanded="false">⚙</button></span></div>
    <div class="vs-menu" hidden><button data-v="sorting" role="switch" aria-checked="${o.sorting}">알아요·학습 중 나누기 <i></i></button><button data-v="back" role="switch" aria-checked="${o.back}">뜻을 앞면에 <i></i></button></div>
    <div class="vs-bar"><i style="width:${vcS.i / total * 100}%"></i></div>
    <div class="vs-count">${o.sorting ? `<span class="l">학습 중 ${nl}</span><span class="order">${o.shuffle ? '🔀 섞는 중' : '→ 순서대로'}</span><span class="k">알아요 ${nk}</span>` : '<span></span><span class="order">넘겨 보기</span><span></span>'}</div>
    <div class="vs-stage">
      <div class="vs-card${enter ? ' in' : ''}" tabindex="0" role="button" aria-label="${vcEsc(front)}. 눌러서 뒤집기">
        <div class="vs-inner"><div class="vs-face"><em></em><span class="vs-word${front.length > 14 ? ' long' : ''}">${vcEsc(front)}</span><small>눌러서 ${o.back ? '단어' : '뜻'} 보기</small></div>
        <div class="vs-face vs-back"><em></em><span class="vs-word${back.length > 14 ? ' long' : ''}">${vcEsc(back)}</span><small>${vcEsc(front)}</small></div></div>
      </div>
    </div>
    <p class="vs-help">${o.sorting ? '← 학습 중 · 누르면 뒤집기 · 알아요 →' : '← 다음 · 누르면 뒤집기 · 이전 →'}</p>
    <div class="vs-btns">${o.sorting ? '<button class="l" data-v="left" aria-label="학습 중">✕</button>' : `<button data-v="right" aria-label="이전" ${vcS.i ? '' : 'disabled'}>‹</button>`}<button class="u" data-v="undo" aria-label="되돌리기" ${vcS.hist.length ? '' : 'disabled'} ${o.sorting ? '' : 'hidden'}>↩</button>${o.sorting ? '<button class="k" data-v="right" aria-label="알아요">✓</button>' : '<button data-v="left" aria-label="다음">›</button>'}</div>`;
}
function vcResult(el) {
  const cards = vcS.keys.map(k => vcS.m.get(k)), l = cards.filter(c => vcStatus(c) === 'l'), k = cards.filter(c => vcStatus(c) === 'k').length;
  const sorting = vcOpt().sorting;
  el.innerHTML = `
    <div class="vs-top"><button data-v="close" aria-label="닫기">✕</button><b>${vcS.round}번째 끝</b><span><button data-v="undo" aria-label="마지막 분류 되돌리기" ${vcS.hist.length ? '' : 'disabled'}>↩</button></span></div>
    <div class="vs-result">
      <div class="vs-sum"><div class="k"><b>${k}</b>알아요</div><div class="l"><b>${l.length}</b>학습 중</div><div><b>${k + l.length ? Math.round(k / (k + l.length) * 100) : 0}%</b>아는 비율</div></div>
      ${l.length ? `<button class="vc-start" data-v="again">학습 중 ${l.length}단어만 다시</button>` : sorting ? '<p class="vs-done">🎉 다 알아요!</p>' : '<p class="vs-done">끝까지 봤어요.</p>'}
      <button class="vc-resume" data-v="reset">처음부터 다시</button>
      ${l.length ? `<ul>${l.map(c => `<li><b>${vcEsc(c.t)}</b><span>${vcEsc(c.d)}</span></li>`).join('')}</ul>` : ''}
    </div>`;
}
function vcMove(dir) {   // dir 1 = 오른쪽(알아요), -1 = 왼쪽(학습 중)
  if (vcBusy || !vcS || vcS.i >= vcS.keys.length) return;
  const o = vcOpt(), card = document.querySelector('#vcStudy .vs-card');
  if (!o.sorting && dir === 1 && vcS.i === 0) { vcSpring(card); return; }
  vcBusy = true;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  card.style.transition = 'transform .25s ease-in, opacity .25s';
  card.style.opacity = '0';
  if (!still) card.style.transform = `translateX(${dir * 115}%) rotate(${dir * 12}deg)`;
  setTimeout(() => {
    if (!vcS) return;
    if (o.sorting) {
      const c = vcS.m.get(vcS.keys[vcS.i]);
      vcS.hist.push({ k: vcId(c), prev: vcStatus(c) || '', i: vcS.i });
      vcMark(c, dir === 1 ? 'k' : 'l');
      vcS.i++;
    } else vcS.i += dir === 1 ? -1 : 1;
    vcSave(); vcBusy = false; vcDraw(true);
  }, still ? 120 : 230);
}
function vcUndo() {
  if (vcBusy) return;
  const h = vcS.hist.pop(); if (!h) return;
  vcMark(vcS.m.get(h.k), h.prev); vcS.i = h.i;
  vcSave(); vcDraw(true);
}
function vcToggleShuffle() {   // 남은 카드만 섞거나 원래 순서로
  const on = !vcOpt().shuffle; vcSetOpt({ shuffle: on });
  const done = vcS.keys.slice(0, vcS.i), seen = new Set(done), rest = vcS.base.filter(k => !seen.has(k));
  vcS.keys = done.concat(on ? vcShuffle(rest) : rest);
  vcSave(); vcDraw(true);
}
function vcStudyClick(e) {
  const b = e.target.closest('button'); if (!b) return;
  const v = b.dataset.v;
  if (v === 'close') vcQuit();
  else if (v === 'left') vcMove(-1);
  else if (v === 'right') vcMove(1);
  else if (v === 'undo') vcUndo();
  else if (v === 'shuffle') vcToggleShuffle();
  else if (v === 'menu') { const m = document.querySelector('#vcStudy .vs-menu'); m.hidden = !m.hidden; b.setAttribute('aria-expanded', !m.hidden); }
  else if (v === 'sorting' || v === 'back') { vcSetOpt({ [v]: !vcOpt()[v] }); vcDraw(); }
  else if (v === 'again') { const c = vcS.keys.map(k => vcS.m.get(k)).filter(x => vcStatus(x) === 'l'); vcStart(c, vcS.title, vcS.round + 1, vcS.first); }
  else if (v === 'reset') {
    const all = vcS.first || vcS.base;
    if (!confirm('이 단어들의 알아요·학습 중 기록을 지우고 처음부터 할까요?')) return;
    const c = all.map(k => vcS.m.get(k)).filter(Boolean);
    c.forEach(x => vcMark(x, ''));
    vcStart(c, vcS.title, 1);
  }
}
function vcFlip() { const c = document.querySelector('#vcStudy .vs-card'); if (c && !vcBusy) c.classList.toggle('flip'); }
function vcSpring(card) {
  card.style.transition = 'transform .2s ease-out, opacity .2s'; card.style.transform = ''; card.style.opacity = ''; card.style.boxShadow = '';
  card.classList.remove('go-k', 'go-l'); card.querySelectorAll('em').forEach(x => x.textContent = '');
}
// 밀기: 카드 둘레 어디서 시작해도 됨. 너비의 30% 이상, 또는 빠르게(0.5px/ms) 40px 이상이면 확정, 8px 미만은 누름(뒤집기)
function vcSwipe(root) {
  let d = null;
  root.addEventListener('pointerdown', e => {
    if (d || vcBusy || e.button || !e.target.closest('.vs-stage')) return;
    const card = root.querySelector('.vs-card'); if (!card) return;
    d = { id: e.pointerId, card, x0: e.clientX, y0: e.clientY, dx: 0, moved: false, trail: [[e.timeStamp, e.clientX]], onCard: !!e.target.closest('.vs-card') };
    try { root.setPointerCapture(e.pointerId); } catch (x) {}
    card.style.transition = 'none';
  });
  root.addEventListener('pointermove', e => {
    if (!d || e.pointerId !== d.id) return;
    d.dx = e.clientX - d.x0;
    if (!d.moved && Math.hypot(d.dx, e.clientY - d.y0) < 8) return;
    d.moved = true;
    d.trail.push([e.timeStamp, e.clientX]); if (d.trail.length > 6) d.trail.shift();
    const p = Math.min(1, Math.abs(d.dx) / (d.card.offsetWidth * .3)), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    d.card.style.transform = `translateX(${d.dx}px)${still ? '' : ` rotate(${Math.max(-12, Math.min(12, d.dx / 18))}deg)`}`;
    const o = vcOpt(), right = d.dx > 0;
    d.card.classList.toggle('go-k', o.sorting && right); d.card.classList.toggle('go-l', o.sorting && !right);
    d.card.style.boxShadow = o.sorting ? `0 0 0 ${2 + p * 2}px color-mix(in srgb, ${right ? 'var(--good)' : '#ff9a3d'} ${Math.round(p * 100)}%, transparent)` : '';
    d.card.querySelectorAll('em').forEach(x => { x.textContent = o.sorting ? (right ? '알아요' : '학습 중') : (right ? '이전' : '다음'); x.style.opacity = p; });
  });
  const up = e => {
    if (!d || e.pointerId !== d.id) return;
    const x = d; d = null;
    if (e.type === 'pointercancel') { vcSpring(x.card); return; }
    if (!x.moved) { vcSpring(x.card); if (x.onCard) vcFlip(); return; }
    const [t0, x0] = x.trail[0], v = (e.clientX - x0) / Math.max(1, e.timeStamp - t0), adx = Math.abs(x.dx);
    if (adx >= x.card.offsetWidth * .3 || (Math.abs(v) >= .5 && adx >= 40 && Math.sign(v) === Math.sign(x.dx))) vcMove(Math.sign(x.dx));
    else vcSpring(x.card);
  };
  root.addEventListener('pointerup', up);
  root.addEventListener('pointercancel', up);
}
addEventListener('keydown', e => {
  if (!vcS) return;
  const k = e.key;
  if (k === 'Escape') vcQuit();
  else if (k === ' ' || (k === 'Enter' && e.target.classList.contains('vs-card'))) { if (k === ' ' && e.target.tagName === 'BUTTON') return; vcFlip(); }
  else if (k === 'ArrowRight') vcMove(vcOpt().sorting ? 1 : -1);   // 넘겨 보기에서는 → 다음, ← 이전
  else if (k === 'ArrowLeft') vcMove(vcOpt().sorting ? -1 : 1);
  else if ((e.ctrlKey || e.metaKey) && k.toLowerCase() === 'z') vcUndo();
  else return;
  e.preventDefault();
});

// ---- 📖 독해 연습: 분야를 고르고 예문을 읽다가 모르는 단어를 눌러 '독해 담은 단어' 단어장에 담기
const VC_MINE = '독해 담은 단어', VC_PAGE = 10;
const vcReadSets = () => vcGet('yp-voc-read', []);
const vcReadBtn = () => `<button class="vc-resume" data-v="read">📖 독해 연습하기</button>`;
function vcParseRead(text) {   // '## 분야' 아래 '| 번호 | 단어 | 뜻 | 예문 | 해석 |' 표
  const out = []; let cur = null, col = null;
  for (const line of String(text).replace(/^\uFEFF/, '').split(/\r?\n/)) {
    const m = line.match(/^##+\s*(?:\d+[.)]\s*)?(.+)/);
    if (m) { cur = { name: m[1].trim(), s: [] }; col = null; continue; }
    if (!/^\s*\|/.test(line)) { col = null; continue; }
    const cells = line.trim().replace(/^\||\|$/g, '').split('|').map(x => x.replace(/\*\*/g, '').trim());
    if (cells.includes('예문')) { col = ['단어', '뜻', '예문', '해석'].map(h => cells.indexOf(h)); continue; }
    if (!col || cells.every(x => /^:?-{2,}:?$/.test(x))) continue;
    const row = col.map(i => cells[i] || '');
    if (!row[2]) continue;
    if (!cur) cur = { name: '독해', s: [] };
    if (!out.includes(cur)) out.push(cur);
    cur.s.push(row);
  }
  return out;
}
function vcSaveRead(list) {
  const all = vcReadSets();
  list.forEach(f => { const i = all.findIndex(x => x.name === f.name); if (i >= 0) all[i] = f; else all.push(f); });
  return vcPut('yp-voc-read', all) ? list.reduce((a, f) => a + f.s.length, 0) : 0;
}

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
  const k = vcR.pick, sets = vcSets(), name = vcReadSets()[vcR.f].name;
  let m = sets.find(s => s.id === VC_MINE);
  if (!m) sets.push(m = { id: VC_MINE, name: VC_MINE, ch: [] });
  if (vcMineHas(k.w)) m.ch.forEach(c => c.w = c.w.filter(x => x[0].toLowerCase() !== k.w.toLowerCase()));
  else {
    let c = m.ch.find(c => c.t === name);
    if (!c) m.ch.push(c = { n: Math.max(0, ...m.ch.map(c => c.n)) + 1, t: name, w: [] });
    const w = [k.w, k.d || `예문: ${k.ko}`];
    c.w.push(w); vcMark({ s: VC_MINE, k: vcKey(w) }, 'l');   // 담은 단어는 '학습 중'부터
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
  vcSets().filter(s => s.id !== VC_MINE).forEach(s => { const name = vcIsMD(s) ? 'MD33000' : s.name; s.ch.forEach(c => c.w.forEach(w => { const k = w[0].toLowerCase(); if (!m.has(k)) m.set(k, new Set()); m.get(k).add(name); })); });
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
  sec.innerHTML = `<h2>📚 어휘 학습 <small>파일별 단어장</small></h2><div id="vcBody"></div><input type="file" id="vcFile" accept=".md,.markdown,.txt,text/markdown,text/plain" multiple hidden>`;
  anchor.parentNode.appendChild(sec);
  const body = sec.querySelector('#vcBody');
  body.addEventListener('click', vcClick);
  vcDrag(body);
  sec.querySelector('#vcFile').addEventListener('change', e => { const f = [...e.target.files]; e.target.value = ''; if (f.length) vcImport(f); });
  const hook = () => {
    const f = document.getElementById('quizFrame');
    if (f && !f.vcHooked) { f.vcHooked = true; f.addEventListener('load', vcMarkQuiz); vcMarkQuiz(); }
  };
  addEventListener('load', () => { hook(); vcRender(); });
  addEventListener('hashchange', () => setTimeout(() => { if (location.hash === '#study') vcRender(); }, 0));
  addEventListener('storage', e => { if (e.key && e.key.startsWith('yp-voc-')) { vcSt = vcGet('yp-voc-st', {}); if (!vcS) vcRender(); } });
  vcRender();
})();
