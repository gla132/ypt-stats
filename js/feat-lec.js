// 📺 강의 진도: 김영편입·편입N 인강을 몇 강까지 들었는지 체크하고, 오늘 들을 강의를 할 일·홈에 띄움
// - 강의 목록은 lec-data.js (학원 사이트 강의목차)
// - 교재와 이어진 강좌(장황 THE 개념)는 강을 들으면 교재 진도표의 그 Chapter도 같이 차고,
//   오늘 할 일에는 교재 줄 대신 강의 줄 하나만 나옴 (같은 공부가 두 번 뜨지 않게)
// 저장: yp-lec { on:[강좌 키], done:{키:들은 강 수}, per:{키:하루 강 수}, log:[{date,k,n,bk:[[교재id,n]]}] }
(() => {
  const { C, CHAINS } = LEC_DATA;
  const ST = () => Object.assign({ on: [], done: {}, per: {}, log: [] }, xGet('yp-lec', {}));
  const save = S => { S.log = (S.log || []).slice(-300); xSet('yp-lec', S); };
  const clean = t => String(t).replace(/^\[[^\]]*\]\s*/, '').replace(/^\d+강\s*-\s*/, '').replace(/Review Test\s*-\s*/, '');
  const short = c => `${c.prof} ${c.name.replace(' : ', ' ')}`;
  const no = (c, pos) => c.rows[pos - 1] ? c.rows[pos - 1][0] : pos;   // pos(1부터) → 강 번호(OT는 0강)
  const span = (c, a, b) => a === b ? `${no(c, a)}강` : `${no(c, a)}~${no(c, b)}강`;
  const mins = (c, a, b) => c.rows.slice(a - 1, b).reduce((s, r) => s + (r[2] || 40), 0);
  const fin = (S, k) => (S.done[k] || 0) >= C[k].rows.length;
  const todayN = (S, k, end) => S.log.filter(l => l.date === end && l.k === k).reduce((a, l) => a + l.n, 0);

  // 처음 한 번: Yoon이 쓰는 교재(장황 THE 개념)에 맞는 강좌를 켜 둠
  // (윤여홍 문법 강의는 Yoon 요청으로 뺌 2026-12-08 — 예전에 켜진 게 있으면 지움)
  try {
    if (!xGet('yp-lec-seed', false)) {
      const S = ST(); ['ky-calc-w'].forEach(k => { if (!S.on.includes(k)) S.on.push(k); S.per[k] = S.per[k] || 1; });
      save(S); xSet('yp-lec-seed', true);
    }
    // 2026-12-08 Yoon: 영어는 편입N 강민형 문법 · 송지민 독해로 (기초훈련부터, 한 번만 켬)
    if (!xGet('yp-lec-seed2', false)) {
      const S = ST(); ['tn-gr-1', 'tn-rd-1'].forEach(k => { if (C[k] && !S.on.includes(k)) S.on.push(k); S.per[k] = S.per[k] || 1; });
      save(S); xSet('yp-lec-seed2', true);
    }
    const S0 = ST(); if (S0.on.some(k => !C[k])) { S0.on = S0.on.filter(k => C[k]); save(S0); }
  } catch (e) { console.warn(e); }

  // 이어 듣기: 앞 강좌를 다 들으면 같은 줄의 다음 강좌를 켬
  const advance = () => {
    const S = ST(); let ch = false;
    Object.values(CHAINS).forEach(L => L.forEach((k, i) => {
      const nx = L[i + 1]; if (!nx || !S.on.includes(k) || !fin(S, k) || S.on.includes(nx) || fin(S, nx)) return;
      if ((S.skip || []).includes(nx)) return;
      S.on.push(nx); S.per[nx] = S.per[k] || 1; ch = true;
    }));
    if (ch) save(S);
  };

  // 교재 연결: 강 번호 → 교재 목차 몇 개째까지 끝났는지
  const chOf = it => { const m = String(it[1]).match(/^Ch(\d+)/) || String(it[0]).match(/^Ch(\d+)/); return m ? +m[1] : 0; };
  const bookTarget = (c, pos) => {
    const out = {}, last = pos ? no(c, pos) : -1;
    (c.seg || []).forEach(([s, e, key, ch]) => {
      const T = BOOK_TOC[key] && BOOK_TOC[key].items; if (!T) return;
      const before = T.filter(it => chOf(it) < ch).length, m = T.filter(it => chOf(it) === ch).length;
      if (!m || last < s) { if (!(key in out)) out[key] = 0; return; }
      out[key] = Math.max(out[key] || 0, before + (last >= e ? m : Math.ceil((last - s + 1) / (e - s + 1) * m)));
    });
    return out;
  };
  const bookOf = key => books().find(b => b.toc === key);
  const linkedKeys = c => [...new Set((c.seg || []).map(s => s[2]))];
  // 지금 듣는 강이 이어진 교재 (다음 강 기준)
  const nowBook = (c, pos) => { const n = no(c, Math.min(pos, c.rows.length)); const s = (c.seg || []).find(([a, e]) => n >= a && n <= e) || (c.seg || []).find(([a]) => n < a); return s ? { key: s[2], ch: s[3] } : null; };

  const hear = (k, n, end) => {
    const S = ST(), c = C[k], from = (S.done[k] || 0); n = Math.min(n, c.rows.length - from); if (n <= 0) return;
    S.done[k] = from + n;
    const bk = [];
    if (c.seg) {
      const T = bookTarget(c, S.done[k]);
      linkedKeys(c).forEach(key => {
        if (typeof fbkAdvance === 'function') fbkAdvance(end);
        const b = bookOf(key), want = T[key] || 0;
        if (b && want > b.done) { const before = b.done; bookAdd(b.id, want - b.done, end); const b2 = bookOf(key); if (b2 && b2.done > before) bk.push([b.id, b2.done - before]); }
      });
    }
    // 들은 강은 1·3·7일 뒤 '오늘 복습'·할 일 제안에 복습 줄로 뜸 (같은 yp-learn 간격 복습을 같이 씀, 새 화면 없음)
    const lid = xUid();
    try { const Lr = xGet('yp-learn', []); Lr.push({ id: lid, label: `${short(c)} ${span(c, from + 1, from + n)}`, sub: c.sub, date: end }); xSet('yp-learn', Lr.filter(x => x.date >= addDays(end, -30))); } catch (e) { console.warn(e); }
    S.log.push({ date: end, k, n, bk, lid });
    save(S); advance();
  };
  const undo = (k, end) => {
    const S = ST(), i = S.log.map(l => l.date === end && l.k === k).lastIndexOf(true); if (i < 0) return;
    const l = S.log.splice(i, 1)[0]; S.done[k] = Math.max(0, (S.done[k] || 0) - l.n);
    (l.bk || []).forEach(([id]) => bookUndo(id, end));
    if (l.lid) xSet('yp-learn', xGet('yp-learn', []).filter(x => x.id !== l.lid));
    save(S);
  };

  // White ↔ Black 바꾸기: 들은 강을 교재 목차 위치로 바꿔서, 다른 반에서 몇 강부터 들으면 되는지 찾음
  const twin = k => /^ky-.*-[wb]$/.test(k) ? k.replace(/-([wb])$/, (m, x) => x === 'w' ? '-b' : '-w') : null;
  const twinStart = (k, done) => {
    const o = twin(k), A = C[k], B = o && C[o]; if (!B || !A.seg || !B.seg) return null;
    const T = bookTarget(A, done), sum = X => Object.values(X).reduce((a, v) => a + v, 0);
    if (!done || !sum(T)) return 0;
    let p = 0;
    for (let i = 1; i <= B.rows.length; i++) { const U = bookTarget(B, i); if (Object.keys(U).every(key => (U[key] || 0) <= (T[key] || 0))) p = i; else break; }
    return p;
  };
  const switchTwin = k => {
    const S = ST(), o = twin(k); if (!o || !C[o]) return;
    const p = twinStart(k, S.done[k] || 0);
    S.on = S.on.map(x => x === k ? o : x); S.done[o] = Math.max(S.done[o] || 0, p); S.per[o] = S.per[k] || 1;
    S.skip = [...new Set([...(S.skip || []).filter(x => x !== o), k])];
    save(S);
  };

  // ---- 오늘 할 일: 강의 줄 (교재와 이어진 강좌면 그 교재 줄은 숨김)
  const lecItems = (d, S) => {
    const end = d.period.end, out = [], hide = new Set();
    S.on.forEach(k => {
      const c = C[k]; if (!c) return;
      const per = S.per[k] || 1, tn = todayN(S, k, end), done = S.done[k] || 0;
      if (fin(S, k) && !tn) return;
      if (c.seg && !fin(S, k)) linkedKeys(c).forEach(key => hide.add(key));
      if (isRest(end) && !tn) return;
      const left = Math.max(0, Math.min(per - tn, c.rows.length - done)), a = done + 1, b = done + left;
      const nb = nowBook(c, a), B = nb && BOOK_TOC[nb.key];
      const note = left && B ? '📘 교재도' : '';
      out.push(left
        ? { src: 'lec', key: 'lec:' + k, lk: k, n: left, sub: c.sub, done: false, title: `📺 ${short(c)} ${span(c, a, b)} · ${clean(c.rows[a - 1][1])}${left > 1 ? ' 외' : ''}`, est: mins(c, a, b), note }
        : { src: 'lec', key: 'lec:' + k, lk: k, n: 0, sub: c.sub, done: true, title: `📺 ${short(c)} 오늘 ${tn}강 들음` });
    });
    return { out, hide };
  };
  if (typeof SRC === 'object') SRC.lec = '강의';
  if (typeof todayItems === 'function') {
    const lecToday0 = todayItems;
    todayItems = function (d) {
      const base = lecToday0.apply(this, arguments);
      try {
        const { out, hide } = lecItems(d, ST()); if (!out.length) return base;
        const rest = base.filter(x => !(x.src === 'book' && hide.has((books().find(b => b.id === x.id) || {}).toc)));
        const O = typeof tdOrder === 'function' ? tdOrder(d.period.end) : [];
        const all = [...out, ...rest].map((x, i) => [x, i]), oi = k => { const i = O.indexOf(k); return i < 0 ? 1e3 : i; };
        return all.sort(([a, ia], [b, ib]) => a.done - b.done || (O.length ? oi(a.key) - oi(b.key) : 0) || ia - ib).map(x => x[0]);
      } catch (e) { console.warn(e); return base; }
    };
  }
  if (typeof toggleToday === 'function') {
    const lecToggle0 = toggleToday;
    toggleToday = function (d, it, on) {
      if (it && it.src === 'lec') { const end = d.period.end; if (on) hear(it.lk, it.n, end); else undo(it.lk, end); if (data) render(data); return; }
      return lecToggle0.apply(this, arguments);
    };
  }

  // ---- 앞으로 할 일 제안: 강의를 날짜별로, 이어진 교재 진도 줄은 빼기
  if (typeof extraSuggest === 'function') {
    const lecSug0 = extraSuggest;
    extraSuggest = function (d, days, push) {
      const S = ST(), hideNames = new Set();
      S.on.forEach(k => { const c = C[k]; if (c && c.seg && !fin(S, k)) linkedKeys(c).forEach(key => { const b = bookOf(key); if (b) hideNames.add(b.name + ' '); }); });
      const push2 = (day, title, sub, src, ...r) => { if (src === '진도표' && [...hideNames].some(n => String(title).startsWith(n))) return; push(day, title, sub, src, ...r); };
      lecSug0.call(this, d, days, push2);
      try {
        const end = d.period.end;
        S.on.forEach(k => {
          const c = C[k]; if (!c || fin(S, k)) return;
          const per = S.per[k] || 1; let cur = S.done[k] || 0;
          days.forEach((day, di) => {
            if (isRest(day) || cur >= c.rows.length) return;
            const n = di === 0 ? Math.max(0, per - todayN(S, k, end)) : per; if (!n) return;
            const a = cur + 1, b = Math.min(c.rows.length, cur + n); cur = b;
            push(day, `${short(c)} ${span(c, a, b)} · ${clean(c.rows[a - 1][1])}`, c.sub, '강의', 'next', 3);
          });
        });
      } catch (e) { console.warn(e); }
    };
  }

  // ---- 강의 진도 카드 (할 일 페이지, 교재 진도표 아래)
  let open = null, addOpen = false;
  const endDay = (k, S, end) => { const c = C[k], per = S.per[k] || 1; let left = Math.ceil((c.rows.length - (S.done[k] || 0)) / per), x = end; if (left <= 0) return null; if (todayN(S, k, end) >= per) x = addDays(x, 1); let g = 0; while (left > 0 && g++ < 800) { if (!isRest(x)) left--; if (left > 0) x = addDays(x, 1); } return x; };
  // 12-28 장황수학 파트별 구분: 강좌 안의 파트(미분학·적분학·급수…)별로 몇 강·몇 분·며칠 남았는지 (하루 강 수 기준, 쉬는 날 제외)
  const PART = { 'jh-diff': '미분학', 'jh-integ': '적분학', 'jh-series': '급수', 'jh-linear': '선형대수', 'jh-multi': '다변수미적분', 'jh-eng': '공학수학' };
  const partsOf = (k, S, end) => {
    const c = C[k]; if (!c.seg || !/^ky-/.test(k)) return [];
    const per = S.per[k] || 1, done = S.done[k] || 0, M = {};
    c.rows.forEach((r, i) => { const sg = c.seg.find(([a, e]) => r[0] >= a && r[0] <= e); if (!sg) return; const P = M[sg[2]] = M[sg[2]] || { key: sg[2], n: 0, dn: 0, min: 0, last: -1 }; P.n++; P.min += r[2] || 40; if (i < done) P.dn++; P.last = i; });
    let x = end; if (todayN(S, k, end) >= per) x = addDays(x, 1);
    const dayAt = cnt => { let left = Math.ceil(cnt / per), y = x, gg = 0; if (left <= 0) return null; while (left > 0 && gg++ < 800) { if (!isRest(y)) left--; if (left > 0) y = addDays(y, 1); } return y; };
    return Object.values(M).sort((a, b) => a.last - b.last).map(P => { const rest = P.n - P.dn, until = P.last + 1 - done; return Object.assign(P, { name: PART[P.key] || P.key, rest, days: Math.ceil(rest / per), end: rest ? dayAt(Math.max(0, until)) : null }); });
  };
  // A4 인쇄용(feat-print.js): 켜 둔 강좌의 진도·다음 강 목록
  window.lecSheet = d => {
    const S = ST(), end = d.period.end;
    return S.on.filter(k => C[k]).map(k => { const c = C[k], done = S.done[k] || 0;
      return { k, name: short(c), acad: c.acad, sub: c.sub, book: c.book, done, total: c.rows.length, per: S.per[k] || 1, tn: todayN(S, k, end),
        end: fin(S, k) ? null : endDay(k, S, end), rows: c.rows.map(r => [r[0], clean(r[1]), r[2] || 40]) }; });
  };
  window.renderLec = d => {
    const box = $('lecBody'); if (!box) return;
    advance();
    const S = ST(), end = d.period.end;
    const card = k => {
      const c = C[k], done = S.done[k] || 0, tot = c.rows.length, pct = Math.round(done / tot * 100), per = S.per[k] || 1, tn = todayN(S, k, end), f = done >= tot;
      const nx = f ? null : c.rows[done], ed = f ? null : endDay(k, S, end), nb = f ? null : nowBook(c, done + 1), B = nb && BOOK_TOC[nb.key], bk = nb && bookOf(nb.key);
      const L = Object.values(CHAINS).find(x => x.includes(k)), nxt = L && L[L.indexOf(k) + 1];
      return `<div class="book lec" data-lk="${k}">
        <div class="bk-top"><span><i class="dot" style="background:${subjectColor(c.sub)}"></i> <b>${esc(short(c))}</b> <span class="bk-round">${esc(c.acad)}</span></span><span>${done}/${tot}강 · ${pct}%</span></div>
        <div class="gb-track"><i class="${f ? 'done' : ''}" style="width:${pct}%"></i></div>
        <div class="bk-sub">${f ? '🎉 다 들었어요!' : `하루 <select data-lper>${[1, 2, 3, 4].map(n => `<option ${n === per ? 'selected' : ''}>${n}</option>`).join('')}</select>강씩 · ${ed ? `${xMd(ed)}쯤 끝` : ''}`}${tn ? ` · 오늘 +${tn}${tn >= per ? ' ✓' : ''}` : ''}</div>
        ${(() => { const L = f ? [] : partsOf(k, S, end); return L.length > 1 ? `<details class="lec-parts"><summary>📚 파트별 ${L.map(P => `${P.name} ${P.dn}/${P.n}`).join(' · ')}</summary>${L.map(P => `<div class="lp-row${P.rest ? '' : ' fin'}"><b>${P.name}</b><span>${P.dn}/${P.n}강 · ${Math.round(P.min / 60 * 10) / 10}시간</span><span>${P.rest ? `${P.days}일 남음 · ${xMd(P.end)}쯤 끝` : '✓ 끝'}</span></div>`).join('')}<small>하루 ${per}강 기준(쉬는 날 빼고). 파트 나눔은 강 순서로 정한 추정이에요.</small></details>` : ''; })()}
        ${nx ? `<div class="bk-sub">다음: <b>${nx[0]}강</b> ${esc(clean(nx[1]))} <small style="color:var(--mute)">${nx[2] || 40}분</small></div>` : ''}
        ${B ? `<div class="bk-sub">📘 ${esc(B.name)} Ch${nb.ch} 연결 · ${bk ? '들으면 교재 진도도 같이 차요' : '교재가 진도표에 들어오면 같이 차요'}</div>` : `<div class="bk-sub" style="color:var(--mute)">교재: ${esc(c.book)}</div>`}
        ${!f && twin(k) && C[twin(k)] ? (() => { const o = twin(k), p = twinStart(k, done); return `<div class="bk-sub">⇄ ${o.endsWith('-b') ? 'Black(THE 쎄다)' : 'White(THE 단단)'}으로 바꾸면 <b>${p >= C[o].rows.length ? '다 들은 것' : `${C[o].rows[p][0]}강`}</b>부터 들으면 돼요 <button class="btn" data-ltwin style="padding:2px 9px;font-size:11.5px">바꾸기</button></div>`; })() : ''}
        ${f && nxt ? `<div class="bk-sub">다음 강좌 <b>${esc(short(C[nxt]))}</b>가 이어서 들어와요.</div>` : ''}
        ${open === k ? `<div class="lec-list">${c.rows.map((r, i) => `<button class="lec-row${i < done ? ' on' : ''}" data-lto="${i + 1}"><span>${i < done ? '✓' : ''}</span><b>${r[0]}강</b> ${esc(clean(r[1]))} <small>${r[2] || 40}분</small></button>`).join('')}<div class="bk-sub" style="color:var(--mute)">강을 누르면 거기까지 들은 걸로 맞춰요. (교재 진도는 진도표에서 따로 맞춰 주세요)</div></div>` : ''}
        <div class="bk-btns">${f ? '' : `<button class="btn" data-lhear>+1강 들음</button>`}${tn ? '<button class="btn" data-lundo>되돌리기</button>' : ''}<button class="btn" data-lopen>${open === k ? '목록 닫기' : '📋 강의 목록'}</button><a class="btn" href="${c.url}" target="_blank" rel="noopener">학원 사이트</a><button class="btn" data-loff>빼기</button></div>
      </div>`;
    };
    const ordK = Object.values(CHAINS).flat(), avail = Object.keys(C).filter(k => !S.on.includes(k)).sort((a, b) => (ordK.indexOf(a) + 1 || 99) - (ordK.indexOf(b) + 1 || 99));
    const grp = a => avail.filter(k => C[k].acad === a).map(k => `<button class="btn" data-lon="${k}">＋ ${esc(short(C[k]))} <small>${C[k].rows.length}강</small></button>`).join('');
    box.innerHTML = (S.on.length ? S.on.map(card).join('') : '<div class="empty">듣는 인강을 넣으면 오늘 들을 강의가 할 일과 홈에 떠요.</div>') +
      `<div class="lec-add" ${addOpen ? '' : 'hidden'}>
        <div class="bk-sub"><b>김영편입</b> · 장황 White = THE 개념 + THE 단단, Black = THE 개념 + THE 쎄다</div><div class="lec-btns">${grp('김영편입') || '<small>다 넣었어요</small>'}</div>
        <div class="bk-sub" style="margin-top:8px"><b>편입N</b> (편입N패스 자연계열 강의목차 · 강민형 문법·송지민 독해는 기초→기본→적용→심화→실전→총정리 순서로 이어져요)</div><div class="lec-btns">${grp('편입N') || '<small>다 넣었어요</small>'}</div>
        <div class="bk-sub" style="color:var(--mute);margin-top:6px">목록 기준: 2026-12-08 학원 사이트. 매주 월요일에 새 강좌(2028)가 올라왔는지 확인해서 바꿔 드려요.</div>
        <div class="bk-sub" style="color:var(--mute);margin-top:6px">30 CODE 구문독해·MD VOCA는 공개된 인강 목차를 못 찾아서 교재 진도표로만 따라가요.</div>
      </div>
      <div style="display:flex;justify-content:flex-end;margin-top:8px"><button class="btn" id="lecAdd">${addOpen ? '닫기' : '＋ 강의 추가'}</button></div>`;
    const rr = () => { if (data) render(data); };
    $('lecAdd').onclick = () => { addOpen = !addOpen; renderLec(d); };
    box.querySelectorAll('[data-lon]').forEach(b => b.onclick = () => { const S2 = ST(), k = b.dataset.lon; S2.on.push(k); S2.per[k] = S2.per[k] || 1; S2.skip = (S2.skip || []).filter(x => x !== k); save(S2); addOpen = false; rr(); });
    box.querySelectorAll('.lec').forEach(el => {
      const k = el.dataset.lk, q = s => el.querySelector(s);
      if (q('[data-lhear]')) q('[data-lhear]').onclick = () => { hear(k, 1, end); rr(); };
      if (q('[data-lundo]')) q('[data-lundo]').onclick = () => { undo(k, end); rr(); };
      if (q('[data-ltwin]')) q('[data-ltwin]').onclick = e => { const b = e.target; if (!b.dataset.armed) { b.dataset.armed = '1'; b.textContent = '한 번 더 누르면 바꿔요'; setTimeout(() => { if (b.isConnected) { delete b.dataset.armed; b.textContent = '바꾸기'; } }, 3000); return; } switchTwin(k); open = null; rr(); };
      q('[data-lopen]').onclick = () => { open = open === k ? null : k; renderLec(d); };
      if (q('[data-lper]')) q('[data-lper]').onchange = e => { const S2 = ST(); S2.per[k] = +e.target.value || 1; save(S2); rr(); };
      q('[data-loff]').onclick = e => armDelete(e.target, () => { const S2 = ST(); S2.on = S2.on.filter(x => x !== k); S2.skip = [...new Set([...(S2.skip || []), k])]; save(S2); rr(); });
      el.querySelectorAll('[data-lto]').forEach(b => b.onclick = () => { const S2 = ST(), to = +b.dataset.lto; S2.done[k] = (S2.done[k] || 0) === to ? to - 1 : to; save(S2); advance(); renderLec(d); rr(); });
    });
    const act = S.on.filter(k => C[k] && !fin(S, k)), left = act.filter(k => todayN(S, k, end) < (S.per[k] || 1));
    if (typeof setTLDR === 'function') setTLDR('lecBody', act.length ? (left.length ? `오늘 들을 강의가 ${left.length}개 남았어요.` : '오늘 강의를 다 들었어요 ✓') : '');
  };
  // 교재 진도표를 그릴 때 같이 그림
  if (typeof renderBooks === 'function') {
    const lecBooks0 = renderBooks;
    renderBooks = function (d) { lecBooks0.apply(this, arguments); try { renderLec(d); } catch (e) { console.warn(e); } };
  }
})();
