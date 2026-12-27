// 🖨️ 진도표 A4 한 장 인쇄 (2026-12-20 Yoon 요청)
// - 📚 진도 탭의 교재·강의 카드 제목 옆 '🖨️ A4' 버튼 → 교재·강의 진도와 앞으로 7일 분량(☐ 체크칸)을 A4 한 장에 그려 인쇄
// - 앱 화면을 그대로 찍지 않고 종이용 표를 따로 만듦(흰 바탕·검은 글씨). 내용이 길면 한 장에 들어가게 글씨를 줄임
// - 아이폰: 인쇄 창에서 프린터로 보내거나, 두 손가락으로 벌려 PDF로 저장
(() => {
  const P = { w: 718, h: 1030 };   // A4(210×297mm)에서 여백 10mm 뺀 칸, 96dpi 기준 px (아래쪽 조금 여유)
  const e = s => (typeof esc === 'function' ? esc(s) : String(s));
  const md = x => `${+x.slice(5, 7)}/${+x.slice(8)}`;

  // 앞으로 7일 (오늘 포함). 쉬는 날은 표시만
  const days7 = end => [...Array(7)].map((_, i) => addDays(end, i));

  // 교재: 날마다 할 범위 (오늘은 남은 분량만)
  const bookRows = (d, D) => books().filter(b => b.done < b.total).map(b => {
    const P0 = bookPace(d, b), per = P0.per || 0; let cur = b.done;
    const cells = D.map((day, i) => {
      if (isRest(day)) return { rest: true };
      if (!per || cur >= b.total) return { txt: '' };
      const n = i === 0 ? Math.max(0, per - P0.todayN) : per; if (!n) return { txt: '✓ 오늘 끝', done: true };
      const a = cur + 1, z = Math.min(b.total, cur + n); cur = z; return { txt: bkRange(b, a, z) };
    });
    const nx = typeof bkNextUnit === 'function' ? bkNextUnit(b) : b.done + 1, T = tocOf(b);
    const fc = typeof bookForecast === 'function' ? bookForecast(d, b) : null;
    return { sub: b.sub, name: b.name, done: b.done, total: b.total, per, unit: b.unit, due: b.due, at: fc && fc.at && !fc.far ? fc.at : null,
      next: T && nx && T[nx - 1] ? `${T[nx - 1][0]} ${T[nx - 1][1].replace(/^Ch\d+ [^·]+ · /, '')}` : '', cells };
  });
  // 강의: 날마다 들을 강
  const lecRows = (d, D) => (typeof lecSheet === 'function' ? lecSheet(d) : []).filter(c => c.done < c.total).map(c => {
    let cur = c.done;
    const cells = D.map((day, i) => {
      if (isRest(day)) return { rest: true };
      if (cur >= c.total) return { txt: '' };
      const n = i === 0 ? Math.max(0, c.per - c.tn) : c.per; if (!n) return { txt: '✓ 오늘 끝', done: true };
      const a = cur + 1, z = Math.min(c.total, cur + n); cur = z;
      const A = c.rows[a - 1][0], Z = c.rows[z - 1][0], m = c.rows.slice(a - 1, z).reduce((s, r) => s + r[2], 0);
      return { txt: a === z ? `${A}강` : `${A}~${Z}강`, sm: `${m}분` };
    });
    const nx = c.rows[c.done];
    return Object.assign({}, c, { next: nx ? `${nx[0]}강 ${nx[1]}` : '', cells });
  });

  const bar = (a, t) => { const p = t ? Math.round(a / t * 100) : 0; return `<span class="pr-bar"><i style="width:${p}%"></i></span><b>${p}%</b>`; };
  const cellHtml = c => c.rest ? '<td class="pr-rest">쉼</td>' : `<td class="${c.done ? 'pr-ok' : ''}">${c.txt ? `${c.done ? '' : '<span class="pr-box"></span>'}${e(c.txt)}${c.sm ? `<small>${c.sm}</small>` : ''}` : ''}</td>`;
  const head = (D, first) => `<tr><th class="pr-name">${first}</th><th class="pr-prog">진도</th>${D.map(x => `<th class="${isRest(x) ? 'pr-rest' : ''}">${md(x)}<small>${wdOf(x)}</small></th>`).join('')}</tr>`;

  const sheetHtml = d => {
    const end = d.period.end, D = days7(end), B = bookRows(d, D), L = lecRows(d, D);
    const Q = xGet('yp-books-queue', []), dd = (d.ddays || [])[0];
    const nm = k => (BOOK_TOC[k] ? BOOK_TOC[k].name.replace('THE 개념 ', '') : k);
    const bookT = B.length ? `<table class="pr-t">${head(D, '📖 교재')}${B.map(r => `<tr>
        <td class="pr-name"><i class="pr-dot" style="background:${subjectColor(r.sub)}"></i><b>${e(r.name)}</b><small>${e(r.sub)} · 하루 ${r.per ? unitN(r.unit, r.per) : '-'}${r.due ? ` · 마감 ${md(r.due)}` : ''}${r.at ? ` · 지금 속도면 ${md(r.at)}` : ''}</small>${r.next ? `<small class="pr-next">다음 ▸ ${e(r.next)}</small>` : ''}</td>
        <td class="pr-prog">${r.done}/${r.total}<br>${bar(r.done, r.total)}</td>${r.cells.map(cellHtml).join('')}</tr>`).join('')}</table>` : '<p class="pr-empty">진도표에 넣은 교재가 없어요.</p>';
    const lecT = L.length ? `<table class="pr-t">${head(D, '📺 강의')}${L.map(r => `<tr>
        <td class="pr-name"><i class="pr-dot" style="background:${subjectColor(r.sub)}"></i><b>${e(r.name)}</b><small>${e(r.acad)} · 하루 ${r.per}강${r.end ? ` · ${md(r.end)}쯤 끝` : ''}</small>${r.next ? `<small class="pr-next">다음 ▸ ${e(r.next)}</small>` : ''}</td>
        <td class="pr-prog">${r.done}/${r.total}강<br>${bar(r.done, r.total)}</td>${r.cells.map(cellHtml).join('')}</tr>`).join('')}</table>` : '';
    const fin = books().filter(b => b.done >= b.total).map(b => b.name);
    return `<div class="pr-top"><div><h1>📚 공부 진도표</h1><span>${md(end)} (${wdOf(end)}) ~ ${md(D[6])} (${wdOf(D[6])}) · 열품타 통계 앱</span></div>
        ${dd && dd.date ? `<div class="pr-dd">${e(dd.title || dd.name || '시험')}<b>D-${dd.left != null ? dd.left : Math.max(0, Math.round((Date.parse(String(dd.date).slice(0, 10)) - Date.parse(end)) / 86400e3))}</b></div>` : ''}</div>
      ${bookT}${lecT}
      <div class="pr-foot">
        ${Q.length ? `<div>🔒 다음 수학 교재: ${Q.map(q => e(nm(q[0]))).join(' → ')}</div>` : ''}
        ${fin.length ? `<div>🎉 끝낸 교재: ${fin.map(e).join(' · ')}</div>` : ''}
        <div>☐ 칸은 한 날에 손으로 체크하세요. 앱에서 체크하면 다음 인쇄 때 날짜별 분량이 다시 맞춰져요.</div>
      </div>
      <div class="pr-memo"><b>메모</b></div>`;
  };

  // 화면 밖에서 그려 높이를 재고, A4 한 장을 넘으면 줄여서 맞춤
  const build = d => {
    let el = document.getElementById('prtSheet');
    if (!el) { el = document.createElement('div'); el.id = 'prtSheet'; document.body.appendChild(el); }
    el.innerHTML = sheetHtml(d); el.style.zoom = 1; el.classList.add('pr-measure');
    const memo = el.querySelector('.pr-memo'); memo.style.height = '0px';
    const h = el.scrollHeight;
    if (h > P.h) el.style.zoom = Math.max(0.5, P.h / h).toFixed(3);
    else memo.style.height = Math.max(40, P.h - h - 6) + 'px';   // 남는 칸은 메모 줄로
    el.classList.remove('pr-measure');
    return el;
  };
  window.printSheet = () => {
    if (!data) return;
    build(data);
    document.documentElement.classList.add('pr-on');
    const off = () => document.documentElement.classList.remove('pr-on');
    window.addEventListener('afterprint', off, { once: true });
    setTimeout(() => { try { window.print(); } finally { setTimeout(off, 1500); } }, 60);
  };
  // 📚 진도 탭 교재·강의 카드 제목에 버튼
  const addBtn = id => { const h = document.querySelector(`#${id} > h2`); if (!h || h.querySelector('.pr-btn')) return;
    h.insertAdjacentHTML('beforeend', '<button class="btn pr-btn" type="button" aria-label="진도표 A4로 인쇄" title="진도표 A4 인쇄">🖨️</button>');
    h.querySelector('.pr-btn').onclick = e2 => { e2.stopPropagation(); printSheet(); }; };
  ['secBook', 'secLec'].forEach(addBtn);
})();
