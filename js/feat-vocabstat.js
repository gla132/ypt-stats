// 📊 단어 통계·학습법: 어휘 카드를 넘길 때마다 단어별 횟수를 세고, 기록 모양에 맞는 외우는 방법을 알려 줌
// - 저장: yp-voc-n {since:'처음 센 날', w:{단어장id:{'단어|뜻':[넘긴 횟수, 모름 횟수, ▶자동 모름 횟수, 최근 결과('1'아는·'0'모름, 10개), 마지막 날]}}}
// - 이 기능 전의 횟수는 저장된 적이 없어 0부터 셈 (yp-voc-st 는 마지막 결과만 있음)
// - 들어가는 곳: 목차 고르기 위 '📊 통계', 학습 끝 화면. '처음부터 다시'로 아는·모르는 기록을 지워도 횟수는 남음
const VN_KEY = 'yp-voc-n';
if (typeof BK_NAMES === 'object') BK_NAMES[VN_KEY] = '어휘 학습';
const vnGet = () => { const d = vcGet(VN_KEY, {}); d.w = d.w || {}; return d; };
const vnToday = () => (d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`)(new Date(Date.now() - 5 * 3600e3));   // 하루는 새벽 5시부터
const vnDate = s => s ? `${+s.slice(5, 7)}월 ${+s.slice(8)}일` : '';

// 카드 하나를 넘김. 돌려주는 값은 되돌리기용
function vnCount(c, ok, auto) {
  const d = vnGet(), day = vnToday(), m = d.w[c.s] = d.w[c.s] || {}, prev = m[c.k] || null;
  const [n, x, a, h] = prev || [0, 0, 0, ''];
  m[c.k] = [n + 1, x + (ok ? 0 : 1), a + (auto ? 1 : 0), (h + (ok ? '1' : '0')).slice(-10), day];
  const since = d.since; d.since = since || day;
  vcPut(VN_KEY, d);
  return { s: c.s, k: c.k, prev };
}
function vnUncount(u) {
  if (!u) return;
  const d = vnGet(), m = d.w[u.s]; if (!m) return;
  if (u.prev) m[u.k] = u.prev; else delete m[u.k];
  vcPut(VN_KEY, d);
}
{
  const move0 = vcMove;
  vcMove = function (dir, speed = 0) {
    const c = vcS && vcS.i < vcS.keys.length ? vcS.m.get(vcS.keys[vcS.i]) : null, len = vcS ? vcS.hist.length : 0;
    const auto = dir === -1 && !speed && vcPlaying;
    move0.apply(this, arguments);
    if (!c || !vcS || vcS.hist.length <= len) return;
    try { vcS.hist[vcS.hist.length - 1].vn = vnCount(c, dir === 1, auto); vcSave(); } catch (e) { console.error(e); }
  };
  const undo0 = vcUndo;
  vcUndo = function () {
    const h = vcS && vcS.hist[vcS.hist.length - 1];
    undo0.apply(this, arguments);
    try { if (h) vnUncount(h.vn); } catch (e) { console.error(e); }
  };
}

// ---- 기록 모양 → 종류와 외우는 방법
const VN_TYPES = {
  auto:  ['직접 확인', '▶ 자동으로 넘어가서 모름이 된 적이 많아요. ▶를 끄고 직접 밀어 보면 진짜 모르는지 갈려요.'],
  stuck: ['계속 모름', '보기만 해서는 안 붙는 단어예요. 뜻을 가리고 소리 내어 3번 말하고 한 번 써 본 뒤, 내 예문을 하나 만들어요. 오늘과 내일 한 번씩 더 봐요.'],
  flip:  ['알쏭달쏭', '알았다 몰랐다 해요. 설정(⚙)의 ‘뜻을 앞면에’를 켜고 뜻 → 단어로 거꾸로 떠올려 봐요.'],
  got:   ['잡히는 중', '최근 두 번은 맞혔어요. 3일 뒤에 한 번, 1주 뒤에 한 번만 더 보면 돼요.'],
  new:   ['아직 낯섦', '오늘 자기 전에 한 번, 내일 한 번 더 보세요. 처음에는 첫 번째 뜻 하나만 외워요.'],
  easy:  ['이미 앎', '볼 때마다 맞혔어요. ‘모르는 것만’으로 공부해서 시간을 아껴요.'],
  ok:    ['지켜보는 중', '아직 횟수가 적어요. 몇 번 더 보면 방법을 골라 드려요.'],
};
function vnType([n, x, a, h]) {
  if (x && a * 2 >= x) return 'auto';
  if (x >= 3 && h.endsWith('0')) return 'stuck';
  if (x && h.endsWith('11')) return 'got';
  if (h.split('').filter((r, i) => i && r !== h[i - 1]).length >= 2) return 'flip';
  if (x) return x >= 2 && x / n >= .6 ? 'stuck' : 'new';
  return n >= 3 ? 'easy' : 'ok';
}
const vnRows = () => {
  const d = vnGet(), cards = vcIndex(), out = [];
  Object.entries(d.w).forEach(([s, m]) => Object.entries(m).forEach(([k, r]) => {
    const c = cards.get(vcId({ s, k }));
    if (c) out.push({ c, r, type: vnType(r) });
  }));
  return out;
};
// 철자가 비슷한 단어 (글자 1~2개 차이, 또는 앞부분이 길게 같음)
function vnDist(a, b) {
  const row = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++) {
    let diag = row[0]; row[0] = i;
    for (let j = 1; j <= b.length; j++) { const up = row[j]; row[j] = Math.min(up + 1, row[j - 1] + 1, diag + (a[i - 1] !== b[j - 1])); diag = up; }
  }
  return row[b.length];
}
function vnSimilar(word) {
  const w = word.toLowerCase(), found = new Map();
  if (!/^[a-z]{4,}$/.test(w)) return [];
  vcSets().filter(s => s.id !== VC_IDIOM).forEach(s => s.ch.forEach(c => c.w.forEach(([t, mean]) => {
    const o = t.toLowerCase();
    if (o === w || found.has(o) || !/^[a-z]{4,}$/.test(o) || Math.abs(o.length - w.length) > 2 || o.startsWith(w) || w.startsWith(o)) return;
    const d = vnDist(w, o);
    if (d <= (w.length >= 7 ? 2 : 1)) found.set(o, [t, mean, d]);
  })));
  return [...found.values()].sort((a, b) => a[2] - b[2]).slice(0, 3);
}
// 이 단어에만 해당하는 실마리
function vnClues({ c }) {
  const out = [], meanings = String(c.d).split(/[,;]/).map(x => x.trim()).filter(Boolean);
  if (meanings.length >= 3) out.push(['뜻이 여러 개', `먼저 ‘${meanings[0]}’ 하나만. 익숙해지면 나머지를 붙여요.`]);
  if (/\s/.test(c.t)) out.push(['여러 낱말', '전치사까지 한 덩어리로 통째로 소리 내어 읽어요.']);
  if (c.s === 'MD33000 접두어') {
    const set = vcSets().find(s => s.id === c.s), ch = set && set.ch.find(x => x.n === c.n);
    const mates = ch ? ch.w.map(w => w[0]).filter(t => t !== c.t && t.slice(0, 2).toLowerCase() === c.t.slice(0, 2).toLowerCase()).slice(0, 3) : [];
    if (mates.length) out.push(['같은 접두어', `${mates.join(', ')} 와 앞부분이 같아요. 묶어서 앞부분의 뜻을 잡아요.`]);
  }
  const sim = vnSimilar(c.t);
  if (sim.length) out.push(['헷갈리기 쉬운 짝', sim.map(([t, m]) => `${t} (${m})`).join(' · ')]);
  for (const f of vcReadSets()) {
    const s = f.s.find(s => s[0].toLowerCase() === c.t.toLowerCase());
    if (s) { out.push(['예문', `${s[2]} — ${s[3]}`]); break; }
  }
  return out;
}

// ---- 통계 화면
let vnV = { tab: 'x', type: '', open: '', max: 30 };
function vnList(rows) {
  const list = vnV.type ? rows.filter(r => r.type === vnV.type) : rows.filter(r => vnV.tab === 'n' ? r.r[0] >= 2 : r.r[1] >= 1);
  const by = vnV.tab === 'n' && !vnV.type ? (a, b) => b.r[0] - a.r[0] || b.r[1] - a.r[1] : (a, b) => b.r[1] - a.r[1] || b.r[1] / b.r[0] - a.r[1] / a.r[0];
  return list.sort((a, b) => by(a, b) || a.c.t.localeCompare(b.c.t));
}
function vnItem(row, i) {
  const { c, r: [n, x, a, h], type } = row, id = vcId(c), open = vnV.open === id;
  return `<li>
    <button class="vn-row" data-v="open" data-i="${i}" aria-expanded="${open}">
      <span class="vn-w"><b>${vcEsc(c.t)}</b><span>${vcEsc(c.d)}</span><em class="t-${type}">${VN_TYPES[type][0]}</em></span>
      <span class="vn-n"><b>모름 ${x}</b><small>봄 ${n}</small><i aria-label="최근 결과 ${[...h].map(r => r === '1' ? '앎' : '모름').join(' ')}">${[...h].slice(-5).map(r => `<u class="${r === '1' ? 'k' : 'l'}"></u>`).join('')}</i></span>
    </button>
    ${open ? `<div class="vn-how">
      <p><b>이렇게 외워요</b>${VN_TYPES[type][1]}</p>
      ${vnClues(row).map(([t, v]) => `<p><b>${t}</b>${vcEsc(v)}</p>`).join('')}
      <div><button data-v="say" data-i="${i}">🔊 듣기</button></div>
      <small>${c.n}챕터 · ${vcEsc(c.s)} · 마지막 ${vnDate(row.r[4])}${a ? ` · ▶ 자동 모름 ${a}번` : ''}</small>
    </div>` : ''}
  </li>`;
}
let vnShown = [];
function vnDraw() {
  const el = document.getElementById('vcStats'); if (!el) return;
  const body = el.querySelector('.vn-body'), y = body.scrollTop;
  if (!vcBase) { body.innerHTML = '<p class="vc-empty">단어장을 불러오는 중…</p>'; return; }
  const d = vnGet(), rows = vnRows(), sum = i => rows.reduce((a, r) => a + r.r[i], 0), n = sum(0), x = sum(1);
  const old = Object.values(vcSt).reduce((a, m) => a + Object.values(m).filter(v => v === 'l').length, 0);
  const note = `<p class="vn-note">${d.since ? `${vnDate(d.since)}부터 센 횟수예요.` : '지금부터 셉니다.'} 그 전에 학습한 횟수는 저장돼 있지 않아요.${old ? ` 지금 ‘모르는 단어’로 표시된 것은 ${old}개예요.` : ''}</p>`;
  if (!rows.length) { body.innerHTML = `${note}<p class="vc-empty">아직 센 단어가 없어요. 어휘 카드를 한 번 넘기면 여기에 쌓여요.</p>`; vnShown = []; return; }
  const steps = [['1번', r => r.r[1] === 1], ['2번', r => r.r[1] === 2], ['3번 이상', r => r.r[1] >= 3]].map(([t, f]) => [t, rows.filter(f).length]);
  const max = Math.max(1, ...steps.map(s => s[1]));
  const types = Object.keys(VN_TYPES).map(k => [k, rows.filter(r => r.type === k).length]).filter(t => t[1] && t[0] !== 'ok');
  const list = vnList(rows);
  vnShown = list.slice(0, vnV.max);
  body.innerHTML = `${note}
    <div class="vs-sum"><div><b>${rows.length}</b>본 단어</div><div><b>${n}</b>넘긴 횟수</div><div class="l"><b>${x}</b>모름 (${Math.round(x / n * 100)}%)</div></div>
    <div class="vn-steps" aria-label="모른 횟수별 단어 수">${steps.map(([t, c]) => `<div><span>${t} 모름</span><i><u style="width:${c / max * 100}%"></u></i><b>${c}개</b></div>`).join('')}</div>
    <div class="vn-types" role="group" aria-label="종류별로 보기">${types.map(([k, c]) => `<button data-v="type" data-t="${k}" aria-pressed="${vnV.type === k}">${VN_TYPES[k][0]} ${c}</button>`).join('')}</div>
    <div class="vc-modes vn-tabs"><button data-v="tab" data-t="x" aria-pressed="${!vnV.type && vnV.tab === 'x'}">자주 모르는 단어</button><button data-v="tab" data-t="n" aria-pressed="${!vnV.type && vnV.tab === 'n'}">자주 본 단어</button></div>
    ${vnShown.length ? `<ul>${vnShown.map(vnItem).join('')}</ul>` : `<p class="vc-empty">${vnV.tab === 'n' && !vnV.type ? '두 번 넘게 본 단어가 아직 없어요.' : '모르는 단어로 넘긴 적이 아직 없어요.'}</p>`}
    ${list.length > vnShown.length ? `<button class="vc-resume" data-v="more">${list.length - vnShown.length}개 더 보기</button>` : ''}`;
  body.scrollTop = y;
  const go = el.querySelector('.vc-start');
  go.hidden = !vnShown.length; go.textContent = `▶ 위 ${vnShown.length}단어만 학습`;
}
function vnClose() {
  const el = document.getElementById('vcStats'); if (!el) return;
  el.remove(); document.documentElement.classList.remove('vn-lock');
}
function vnOpen(replace) {
  if (document.getElementById('vcStats')) return;
  vnV = { tab: 'x', type: '', open: '', max: 30 };
  const el = document.createElement('div');
  el.id = 'vcStats'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', '단어 통계');
  el.innerHTML = '<div class="vn-top"><button data-v="close" aria-label="닫기">✕</button><b>단어 통계·학습법</b></div><div class="vn-body"></div><button class="vc-start" data-v="study" hidden></button>';
  document.body.appendChild(el);
  ['touchstart', 'touchmove'].forEach(ev => el.addEventListener(ev, e => e.stopPropagation(), { passive: true }));
  el.addEventListener('click', vnClick);
  const state = { vcn: 1, vcp: document.getElementById('vcPick') ? 1 : 0 };
  replace ? history.replaceState(state, '') : history.pushState(state, '');   // 폰 뒤로 가기 = 닫기
  document.documentElement.classList.add('vn-lock');
  vnDraw();
  el.querySelector('[data-v="close"]').focus();
}
function vnClick(e) {
  const b = e.target.closest('button'); if (!b) return;
  const v = b.dataset.v, row = vnShown[+b.dataset.i];
  if (v === 'close') { if (history.state && history.state.vcn) history.back(); else vnClose(); return; }
  if (v === 'say') { vxUnlock(); if (vxTalking()) vxStop(); else vxSay(row.c, 'en'); return; }
  if (v === 'study') { vxUnlock(); vcStart(vnShown.map(r => r.c), vnV.type ? `${VN_TYPES[vnV.type][0]} 단어` : vnV.tab === 'n' ? '자주 본 단어' : '자주 모르는 단어', 1); return; }
  if (v === 'open') { const id = vcId(row.c); vnV.open = vnV.open === id ? '' : id; }
  if (v === 'tab') Object.assign(vnV, { tab: b.dataset.t, type: '', open: '', max: 30 });
  if (v === 'type') Object.assign(vnV, { type: vnV.type === b.dataset.t ? '' : b.dataset.t, open: '', max: 30 });
  if (v === 'more') vnV.max += 30;
  vnDraw();
}
addEventListener('popstate', e => { if (!(e.state && e.state.vcn)) vnClose(); });
addEventListener('hashchange', vnClose);
addEventListener('keydown', e => { if (e.key === 'Escape' && document.getElementById('vcStats') && !document.getElementById('vcStudy')) { e.stopImmediatePropagation(); history.back(); } }, true);

// ---- 들어가는 곳: 목차 고르기 위, 학습 끝 화면
{
  const pick0 = vcPickOpen;
  vcPickOpen = function () {
    pick0.apply(this, arguments);
    const read = document.querySelector('#vcPick .vp-top [data-v="read"]');
    if (!read || document.querySelector('#vcPick [data-v="stats"]')) return;
    read.insertAdjacentHTML('beforebegin', '<button data-v="stats">📊 통계</button>');
    read.previousElementSibling.addEventListener('click', () => vnOpen());
  };
  const result0 = vcResult;
  vcResult = function (el) {
    result0.apply(this, arguments);
    const box = el.querySelector('.vs-result'), at = box && (box.querySelector('ul') || null);
    if (!box) return;
    const b = document.createElement('button');
    b.className = 'vc-resume'; b.textContent = '📊 단어 통계·학습법';
    b.addEventListener('click', e => {
      e.stopPropagation();
      const under = document.getElementById('vcStats');
      if (under) { history.back(); return; }   // 통계에서 시작한 학습이면 통계로 돌아감
      vcClose(); vnOpen(true);
    });
    box.insertBefore(b, at);
  };
  const close0 = vcClose;
  vcClose = function () { close0.apply(this, arguments); try { vnDraw(); } catch (e) { console.error(e); } };
}
