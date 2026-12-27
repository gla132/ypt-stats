// 🕐 홈 시간대 띠를 누르면 시간대별로 얼마나 집중했는지 (Yoon 2026-12-27)
// 띠나 아래 시각 눈금을 누르면 펼치고, 다시 누르면 접음. 띠와 같은 기록(d.today: 열품타 + 앱, 겹친 건 한 번)을 씀
(function hvSetup() {
  const strip = document.getElementById('strip'), axis = strip && strip.parentElement.querySelector('.strip-axis');
  if (!axis) return;
  axis.insertAdjacentHTML('afterend', '<button type="button" class="hv-btn" id="hvBtn" aria-expanded="false" aria-controls="hourView">시간대별 보기 ▾</button><div id="hourView" class="hv" hidden></div>');
  const btn = document.getElementById('hvBtn'), box = document.getElementById('hourView');
  let last = null, open = false, hvSel = null;

  // 05시부터 24칸에 과목별 분을 나눠 담음. 블록 분이 시작~끝보다 짧으면(중간에 쉼) 비율대로
  function hvHours(t) {
    const base = Date.parse(t.date + 'T05:00:00+09:00'), H = [...Array(24)].map(() => ({}));
    const put = (s, e, min, sub) => {
      if (!(e > s)) return;
      const k = min * 60e3 / (e - s);
      for (let i = Math.max(0, Math.floor((s - base) / 3600e3)); i < 24; i++) {
        const a = base + i * 3600e3, v = Math.min(e, a + 3600e3) - Math.max(s, a);
        if (a >= e) break;
        if (v > 0) H[i][sub] = (H[i][sub] || 0) + v * k / 60e3;
      }
    };
    t.blocks.forEach(b => put(Date.parse(b.start), Date.parse(b.end), b.minutes, b.subject));
    if (t.is_studying && !(last && last.demo)) {
      const extra = t.minutes - t.blocks.reduce((a, b) => a + b.minutes, 0), now = Date.now();
      if (extra > 0) put(now - extra * 60e3, now, extra, t.current_subject || '기타');
    }
    return H;
  }
  function draw() {
    if (!open || !last) return;
    const H = hvHours(last.today), sum = H.map(o => Object.values(o).reduce((a, v) => a + v, 0));
    const used = sum.map((v, i) => v >= .5 ? i : -1).filter(i => i >= 0);
    if (!used.length) { box.innerHTML = '<p class="hv-none">아직 오늘 기록이 없어요</p>'; return; }
    const name = i => `${ampm((i + DAY_START) % 24)}`, top = used.reduce((a, i) => sum[i] > sum[a] ? i : a, used[0]);
    const from = used[0], to = used[used.length - 1], n = to - from + 1, skip = n > 12 ? 2 : 1;
    let cols = '', sel = hvSel != null && hvSel >= from && hvSel <= to ? hvSel : null;
    for (let i = from; i <= to; i++) {
      const parts = Object.entries(H[i]).filter(([, v]) => v >= .5).sort((a, b) => b[1] - a[1]), min = Math.min(60, Math.round(sum[i]));
      cols += `<button type="button" class="hv-col${i === sel ? ' on' : ''}${i === top ? ' hv-peak' : ''}" data-hi="${i}" aria-label="${name(i)} ${min}분"><b>${min ? min : ''}</b><span class="hv-v">${parts.map(([s, v]) => `<i style="height:${Math.min(100, v / .6)}%;background:${subjectColor(s)}"></i>`).join('')}</span><em>${(i - from) % skip ? '' : name(i).replace(' ', '')}</em></button>`;
    }
    const det = sel == null ? '<p class="hv-det mute">막대를 누르면 그 시간의 과목별 분을 보여줘요</p>' : (() => { const parts = Object.entries(H[sel]).filter(([, v]) => v >= .5).sort((a, b) => b[1] - a[1]); return `<p class="hv-det"><b>${name(sel)}</b> ${parts.map(([s, v]) => `<i class="dot" style="background:${subjectColor(s)}"></i>${esc(s)} ${Math.round(v)}분`).join(' · ')}</p>`; })();
    box.innerHTML = `<p class="hv-top">가장 많이 집중한 때 <b>${name(top)}대 ${Math.min(60, Math.round(sum[top]))}분</b> <span>막대 높이 = 1시간(60분)</span></p><div class="hv-chart">${cols}</div>${det}`;
  }
  function toggle() {
    open = !open;
    box.hidden = !open;
    btn.textContent = open ? '시간대별 접기 ▴' : '시간대별 보기 ▾';
    btn.setAttribute('aria-expanded', open); strip.setAttribute('aria-expanded', open);
    draw();
  }
  box.addEventListener('click', e => { const c = e.target.closest('[data-hi]'); if (c) { hvSel = hvSel === +c.dataset.hi ? null : +c.dataset.hi; draw(); } });
  [strip, axis, btn].forEach(el => el.addEventListener('click', toggle));
  strip.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } });
  if (typeof render === 'function') {
    const _hvRender = render;
    render = function (d) {
      const r = _hvRender.apply(this, arguments);
      try { last = d; draw(); } catch (e) { console.warn(e); }
      return r;
    };
  }
})();
