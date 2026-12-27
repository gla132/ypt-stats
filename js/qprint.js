// 🖨️ 영어 문제지 인쇄 (qprint.html 전용)
// 학습기 복사본(quiz/*.js)의 문항을 목차(단원 › 세부 목차)별로 골라 A4 문제지로 만들고,
// 답과 해설은 문제지 뒤에 한쪽으로 모아 답안지로 붙임. 고른 목차·설정은 yp-qprint 에 저장.
(function () {
  'use strict';
  const W = window, $ = id => document.getElementById(id);
  const KEY = 'yp-qprint';
  const NUM = ['①', '②', '③', '④', '⑤', '⑥'];
  const RET = new Set(W.RETIRED || []);

  // ── 목차 만들기: 칸 → 단원 → 세부 목차(문항 묶음)
  const preById = {}; (W.PREUNITS || []).forEach(u => { preById[u.id] = u; });
  const bookOf = id => (W.BOOKS || []).find(b => b.id === id);
  const subSecs = id => ((W.SUBS || {})[id] || []).map((s, i) => ({ id: 's' + i, name: s.name, q: s.q || [] }));
  // 채점 기록용 문항 id: 학습기와 같은 규칙 (U1-g3 · U1-r0 · 단원-s0q2 · U1-t0q1)
  const QID = new Map();
  const tagQ = (q, id) => { if (q) QID.set(q, id); return q; };

  function gramUnits() {
    return (W.BANK || []).map(u => {
      const secs = [];
      (u.g || []).forEach((q, i) => tagQ(q, `${u.id}-g${i}`)); (u.r || []).forEach((q, i) => tagQ(q, `${u.id}-r${i}`));
      const g = (u.g || []).filter((_, i) => !RET.has(`${u.id}-g${i}`));
      const r = (u.r || []).filter((_, i) => !RET.has(`${u.id}-r${i}`));
      if (g.length) secs.push({ id: 'g', name: '기본 문항 (빈칸·틀린 곳)', q: g });
      if (r.length) secs.push({ id: 'r', name: '구문 문항 (해석·구조)', q: r });
      subSecs(u.id).forEach((s, k) => { s.q.forEach((q, i) => tagQ(q, `${u.id}-s${k}q${i}`)); secs.push(s); });
      const th = ((W.THEORYB || {})[u.id] || []).flatMap(s => (s.quiz || []).map((q, i) => tagQ(q, `${u.id}-t${s.sub}q${i}`)));
      if (th.length) secs.push({ id: 't', name: '이론 퀴즈 (O/X·빈칸)', q: th });
      return { id: u.id, name: `${u.id} ${u.name}`, secs, bid: 'kimyoung' };
    });
  }
  function bookUnits(ids) {
    const out = [];
    ids.forEach(bid => {
      const b = bookOf(bid); if (!b) return;
      (b.units || []).forEach(uid => {
        const u = preById[uid]; if (!u) return;
        let secs = subSecs(uid);
        secs.forEach((s, k) => s.q.forEach((q, i) => tagQ(q, `${uid}-s${k}q${i}`)));
        (u.g || []).forEach((q, i) => tagQ(q, `${uid}-g${i}`));
        if (!secs.length && (u.g || []).length) secs = [{ id: 'g', name: '단원 문항', q: u.g }];
        if (secs.length) out.push({ id: uid, name: `${uid} ${u.name}`, book: b.title, secs, bid: b.id });
      });
    });
    return out;
  }
  const CATS = [
    { k: 'gram', name: '문법', units: gramUnits() },
    { k: 'vocab', name: '어휘', units: bookUnits(['cat-vocab']) },
    { k: 'idiom', name: '숙어', units: bookUnits(['idiom-pyeonip', 'idiom-md-33000', 'idiom-vocabible']) },
    { k: 'logic', name: '논리', units: bookUnits(['cat-logic']) },
    { k: 'read', name: '독해', units: bookUnits(['cat-reading']) },
  ].filter(c => c.units.length);

  // ── 저장된 고름·설정
  let st = {};
  try { st = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { st = {}; }
  st.sel = st.sel || {}; st.cat = st.cat || 'gram'; st.open = st.open || {};
  if (!CATS.some(c => c.k === st.cat)) st.cat = CATS[0].k;
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { } };
  const sk = (c, u, s) => `${c}|${u}|${s}`;

  const esc = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

  // ── 목차 화면
  function drawTabs() {
    $('qpTabs').innerHTML = CATS.map(c => {
      const n = c.units.reduce((a, u) => a + u.secs.filter(s => st.sel[sk(c.k, u.id, s.id)]).length, 0);
      return `<button type="button" role="tab" data-k="${c.k}" class="${c.k === st.cat ? 'on' : ''}" aria-selected="${c.k === st.cat}">${c.name}${n ? ` <i>${n}</i>` : ''}</button>`;
    }).join('');
  }
  function drawTree() {
    const c = CATS.find(x => x.k === st.cat);
    let lastBook = '', h = '';
    c.units.forEach(u => {
      if (u.book && u.book !== lastBook) { h += `<div class="qp-book">${esc(u.book)}</div>`; lastBook = u.book; }
      const on = u.secs.filter(s => st.sel[sk(c.k, u.id, s.id)]).length;
      const all = on === u.secs.length, some = on > 0 && !all;
      const nq = u.secs.reduce((a, s) => a + s.q.length, 0);
      const op = st.open[c.k + u.id];
      h += `<div class="qp-unit${op ? ' open' : ''}">
        <div class="qp-urow">
          <label><input type="checkbox" data-u="${u.id}" ${all ? 'checked' : ''} ${some ? 'data-some="1"' : ''}> <b>${esc(u.name)}</b> <small>${nq}문항</small></label>
          <button type="button" class="qp-fold" data-o="${u.id}" aria-expanded="${!!op}" aria-label="세부 목차 ${op ? '접기' : '펼치기'}">${op ? '▴' : '▾'} 세부</button>
        </div>
        <div class="qp-secs">${u.secs.map(s => `<label><input type="checkbox" data-u="${u.id}" data-s="${s.id}" ${st.sel[sk(c.k, u.id, s.id)] ? 'checked' : ''}> ${esc(s.name)} <small>${s.q.length}</small></label>`).join('')}</div>
      </div>`;
    });
    $('qpTree').innerHTML = h;
    $('qpTree').querySelectorAll('input[data-some]').forEach(x => { x.indeterminate = true; });
  }

  $('qpTabs').addEventListener('click', e => {
    const b = e.target.closest('button[data-k]'); if (!b) return;
    st.cat = b.dataset.k; save(); drawTabs(); drawTree();
  });
  $('qpTree').addEventListener('click', e => {
    const b = e.target.closest('button[data-o]'); if (!b) return;
    const k = st.cat + b.dataset.o; st.open[k] = !st.open[k]; if (!st.open[k]) delete st.open[k];
    save(); drawTree();
  });
  $('qpTree').addEventListener('change', e => {
    const x = e.target; if (!x.dataset.u) return;
    const c = CATS.find(y => y.k === st.cat), u = c.units.find(y => y.id === x.dataset.u);
    const ids = x.dataset.s ? [x.dataset.s] : u.secs.map(s => s.id);
    ids.forEach(id => { const k = sk(c.k, u.id, id); if (x.checked) st.sel[k] = 1; else delete st.sel[k]; });
    save(); drawTabs(); drawTree(); build();
  });
  $('qpClear').addEventListener('click', () => { st.sel = {}; save(); drawTabs(); drawTree(); build(); });

  // ── 설정
  const OPT = { qpTitle: 'title', qpMax: 'max', qpShuf: 'shuf', qpCols: 'cols', qpSheet: 'sheet', qpExp: 'exp', qpMix: 'mix' };
  Object.entries(OPT).forEach(([id, k]) => {
    const el = $(id);
    if (k in st) { if (el.type === 'checkbox') el.checked = !!st[k]; else el.value = st[k]; }
    el.addEventListener(el.type === 'text' ? 'input' : 'change', () => { st[k] = el.type === 'checkbox' ? el.checked : el.value; save(); build(); });
  });
  const opt = k => { const el = $(Object.keys(OPT).find(i => OPT[i] === k)); return el.type === 'checkbox' ? el.checked : el.value; };

  // ── 고른 문항 모으기 (목차 순서대로)
  function picked() {
    const max = +opt('max') || 0, groups = [];
    CATS.forEach(c => c.units.forEach(u => u.secs.forEach(s => {
      if (!st.sel[sk(c.k, u.id, s.id)]) return;
      let q = s.q.slice(); if (max) q = q.slice(0, max);
      if (q.length) groups.push({ cat: c.name, unit: u.name, uid: u.id, bid: u.bid, sec: s.name, q });
    })));
    return groups;
  }
  function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  // 보기 섞기: 학습기와 같은 규칙(NOSHUF 유형·(A)~(D) 보기·O/X는 그대로)
  const NOSHUF = ['틀린 곳', '구조', 'O/X', '삽입', '순서', '흐름', '문장 삽입', '무관한 문장', '순서 배열'];
  function mixChoices(q) {
    const opts = q[2] || [];
    if (NOSHUF.includes(q[0]) || opts.length < 3 || opts.some(o => /^\(?[A-D]\)?$/.test(String(o).replace(/<[^>]*>/g, '').trim()))) return q;
    const ord = shuffle(opts.map((_, i) => i));
    return tagQ([q[0], q[1], ord.map(i => opts[i]), ord.indexOf(q[3]), q[4]], QID.get(q));
  }
  const isOX = q => q[2].length === 2 && q[2][0] === 'O' && q[2][1] === 'X';
  const ansText = q => isOX(q) ? q[2][q[3]] : (NUM[q[3]] || String(q[3] + 1));
  // 해설 안의 "정답 근거:" 같은 머리말은 그대로 두고, 빈 해설만 거름
  const expText = q => (q[4] || '').trim();

  function qHTML(q, n) {
    const ch = isOX(q)
      ? `<div class="qp-ch ox"><span>O</span><span>X</span></div>`
      : `<div class="qp-ch${q[2].some(o => String(o).length > 18) ? ' long' : ''}">${q[2].map((o, i) => `<span>${NUM[i]} ${o}</span>`).join('')}</div>`;
    return `<div class="qp-q"><div class="qp-qh"><b>${n}.</b> <em>${esc(q[0])}</em></div><div class="qp-qt">${q[1]}</div>${ch}</div>`;
  }

  function build() {
    const groups = picked();
    let items = [];
    groups.forEach(g => g.q.forEach(q => items.push({ g, q })));
    if (opt('shuf')) items = shuffle(items);
    if (opt('mix')) items = items.map(it => ({ g: it.g, q: mixChoices(it.q) }));
    const total = items.length;
    shown = items;
    $('qpCount').textContent = `${total}문항`;
    $('qpPrint').disabled = !total;
    if (!total) { $('qpOut').innerHTML = `<p class="qp-empty">목차에서 단원이나 세부 목차를 고르면 여기에 문제지 미리보기가 나와요.</p>`; return; }

    const units = [...new Set(groups.map(g => g.unit))];
    const cats = [...new Set(groups.map(g => g.cat))];
    const auto = `${cats.join('·')} ${units.length > 2 ? `${units[0]} 외 ${units.length - 1}단원` : units.join(', ')}`;
    const title = (opt('title') || '').trim() || auto;
    const range = groups.map(g => `${g.unit} › ${g.sec}`);
    const date = new Date().toLocaleDateString('ko-KR');

    // 문제지
    let body = '', last = '';
    items.forEach((it, i) => {
      if (!opt('shuf')) {
        const head = `${it.g.unit} · ${it.g.sec}`;
        if (head !== last) { body += `<div class="qp-gh">${esc(head)}</div>`; last = head; }
      }
      body += qHTML(it.q, i + 1);
    });
    const sheet = opt('sheet') ? `<div class="qp-sheet"><div class="qp-sh">답 적는 칸</div><div class="qp-grid">${items.map((_, i) => `<span><b>${i + 1}</b><i></i></span>`).join('')}</div></div>` : '';

    // 답안지 (한쪽에 모음)
    const keyGrid = `<div class="qp-key">${items.map((it, i) => `<span><b>${i + 1}</b>${ansText(it.q)}</span>`).join('')}</div>`;
    const exps = opt('exp') ? `<div class="qp-exps">${items.map((it, i) => {
      const e = expText(it.q);
      return `<div class="qp-e"><b>${i + 1}. ${ansText(it.q)}</b> ${e ? e : ''}<span class="qp-src">${esc(it.g.unit)}</span></div>`;
    }).join('')}</div>` : '';

    $('qpOut').innerHTML = `
      <section class="qp-page qp-paper">
        <header class="qp-hd">
          <div><h2>${esc(title)}</h2><p>${total}문항 · ${esc(date)}</p></div>
          <div class="qp-who"><span>이름</span><span>점수 <i></i> / ${total}</span></div>
        </header>
        <div class="qp-range">범위: ${esc(range.length > 6 ? range.slice(0, 6).join(' / ') + ` 외 ${range.length - 6}곳` : range.join(' / '))}</div>
        <div class="qp-body${opt('cols') ? ' cols' : ''}">${body}</div>
        ${sheet}
      </section>
      <section class="qp-page qp-ans">
        <header class="qp-hd"><div><h2>정답과 해설</h2><p>${esc(title)} · ${total}문항</p></div></header>
        ${keyGrid}
        ${exps}
      </section>`;
  }

  // ── 📝 채점: 인쇄한 문제지(마지막 것)의 틀린 번호만 누르면 학습기 풀이 기록(gq2-att)에 넣음 → 📊 기록·약점·오답노트에 반영
  const LAST = 'yp-qprint-last';
  let shown = [];   // 지금 미리보기의 문항
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
  const strip = s => String(s == null ? '' : s).replace(/<[^>]*>/g, '');
  function keep() {
    if (!shown.length) return;
    const items = shown.map(({ g, q }) => ({ qid: QID.get(q), uid: g.uid, unit: g.unit, bid: g.bid, type: q[0], question: strip(q[1]), answer: strip(q[2][q[3]]), explain: strip(q[4]) })).filter(x => x.qid);
    try { localStorage.setItem(LAST, JSON.stringify({ ts: Date.now(), items })); } catch (e) { console.warn(e); }
    wrong.clear(); drawGrade();
  }
  const wrong = new Set();
  function drawGrade() {
    const box = $('qpGrade'), L = read(LAST, null);
    box.hidden = !L || !L.items || !L.items.length;
    if (box.hidden) return;
    const d = new Date(L.ts);
    box.innerHTML = L.saved ? `<p>✅ ${d.getMonth() + 1}/${d.getDate()} 문제지 채점을 기록에 넣었어요 (${L.saved}).</p>` :
      `<p><b>📝 채점</b> ${d.getMonth() + 1}/${d.getDate()}에 인쇄한 ${L.items.length}문항 · <b>틀린 번호</b>만 누르세요</p>
       <div class="qp-nums">${L.items.map((_, i) => `<button type="button" data-n="${i}" class="${wrong.has(i) ? 'on' : ''}" aria-pressed="${wrong.has(i)}">${i + 1}</button>`).join('')}</div>
       <button type="button" class="qp-go" id="qpSave">${L.items.length - wrong.size}/${L.items.length}점으로 기록</button>`;
  }
  function saveGrade() {
    const L = read(LAST, null); if (!L || L.saved) return;
    const by = new Map();   // 단원마다 풀이 한 번
    L.items.forEach((x, i) => (by.get(x.uid) || by.set(x.uid, []).get(x.uid)).push(Object.assign({ ok: !wrong.has(i) }, x)));
    const att = read('gq2-att', []), ts = Date.now();
    [...by.values()].forEach((list, n) => {
      const score = list.filter(x => x.ok).length, x0 = list[0];
      att.unshift({ ts: ts + n, unit: x0.uid, unitName: x0.unit.replace(x0.uid + ' ', ''), book: x0.bid, mode: 'test', paper: true, counted: true, score, total: list.length,
        passed: score / list.length >= .8, answers: list.map(x => ({ qid: x.qid, ok: x.ok, my: null })),
        wrong: list.filter(x => !x.ok).map(x => ({ qid: x.qid, type: x.type, question: x.question, my: '', answer: x.answer, explain: x.explain })) });
    });
    try { localStorage.setItem('gq2-att', JSON.stringify(att.slice(0, 300))); } catch (e) { console.warn(e); return; }
    L.saved = `${L.items.length - wrong.size}/${L.items.length}`;
    localStorage.setItem(LAST, JSON.stringify(L)); drawGrade();
  }
  $('qpGrade').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.id === 'qpSave') return saveGrade();
    const n = +b.dataset.n; if (wrong.has(n)) wrong.delete(n); else wrong.add(n); drawGrade();
  });
  W.addEventListener('beforeprint', keep);
  $('qpPrint').addEventListener('click', () => { keep(); W.print(); });
  drawGrade();

  drawTabs(); drawTree(); build();
  W.qprintCats = CATS; // 테스트용
})();
