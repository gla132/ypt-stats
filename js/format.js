// 표시 도우미·과목 색·그래프 그리기
// ---- 표시 도우미
const hm = m => m < 60 ? `${m}분` : `${Math.floor(m / 60)}시간${m % 60 ? ' ' + (m % 60) + '분' : ''}`;
// 받침에 맞는 조사만 돌려줌: jo('단어', '을/를') → '를', jo('6시간', '으로/로') → '으로'
const jo = (w, pair) => { const s = String(w).replace(/<[^>]+>/g, '').trim(), c = s.charCodeAt(s.length - 1), b = c >= 0xAC00 && c <= 0xD7A3 ? (c - 0xAC00) % 28 : 0, [x, y] = pair.split('/'); return pair === '으로/로' ? (b && b !== 8 ? x : y) : (b ? x : y); };
const hmShort = hm;   // 시간 표기는 "3시간 58분" 한 가지로
const clock = m => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
const tileHM = m => `${Math.floor(m / 60)}<small>시간</small> ${m % 60}<small>분</small>`;
const $ = id => document.getElementById(id);

// 과목 색은 과목에 고정 (순위가 바뀌어도 색이 안 바뀜). 정해 둔 과목 외에는 남은 색을 차례로, 4개 넘으면 회색.
const SUBJECT_FIXED = { '문법': '#338ced', '단어': '#0aac23', '독해': '#c060d8', '수학': '#b84a14' };
const SLOTS_REST = ['--s3', '--s4', '--s5'];
const COLOR_CHOICES = ['#338ced', '#0aac23', '#c060d8', '#b84a14', '#e76624', '#00a888', '#d28e05', '#e24d8b', '#6b7cff', '#7a8a00', '#0097b8', '#8a6b4e'];
function subjectColor(name) {
  if (SET.colors && SET.colors[name]) return SET.colors[name];
  if (SUBJECT_FIXED[name]) return SUBJECT_FIXED[name];
  const map = JSON.parse(localStorage.getItem('yp-subject-colors2') || '{}');
  if (!(name in map)) {
    const used = Object.keys(map).length;
    map[name] = used < SLOTS_REST.length ? SLOTS_REST[used] : '--sx';
    localStorage.setItem('yp-subject-colors2', JSON.stringify(map));
  }
  return `var(${map[name]})`;
}

function el(tag, attrs = {}, parent) {
  const n = document.createElementNS(NS, tag);
  for (const k in attrs) n.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(n);
  return n;
}

// 막대 그래프 (한 가지 값, 위쪽만 둥근 막대, 탭하면 말풍선)
const cz = h => Math.round(h * (SET.compact ? .74 : 1));   // 촘촘하게 보기: 그래프 높이 줄이기
function barChart(wrap, tip, items, opt = {}) {
  wrap.querySelectorAll('svg').forEach(s => s.remove());
  const W = 600, H = cz(opt.h || 260), padL = 44, padB = 34, padT = 26;
  const max = Math.max(60, ...items.map(i => i.v));
  const stepH = max > 480 ? 180 : max > 240 ? 120 : 60;
  const top = Math.ceil(max / stepH) * stepH;
  const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': opt.label || '' });
  const y = v => padT + (H - padT - padB) * (1 - v / top);
  for (let g = 0; g <= top; g += stepH) {
    el('line', { x1: padL, x2: W, y1: y(g), y2: y(g), class: 'gridline' }, svg);
    el('text', { x: padL - 8, y: y(g) + 6, 'text-anchor': 'end' }, svg).textContent = g ? (opt.count ? `${g / 60}번` : `${g / 60}시간`) : '0';
  }
  const n = items.length, slot = (W - padL) / n, bw = Math.max(3, Math.min(28, slot * 0.62));
  items.forEach((it, i) => {
    const cx = padL + slot * i + slot / 2, x = cx - bw / 2;
    const h = Math.max(it.v ? 2 : 1.5, (H - padT - padB) - (y(it.v) - padT));
    const r = Math.min(4, bw / 2, h);
    const yb = H - padB, yt = yb - h;
    el('path', {
      d: `M${x},${yb} V${yt + r} Q${x},${yt} ${x + r},${yt} H${x + bw - r} Q${x + bw},${yt} ${x + bw},${yt + r} V${yb} Z`,
      class: 'bar' + (it.v ? (it.dim ? ' dim' : '') : ' zero'),
      style: `--i:${i}` + (opt.color && it.v ? `;fill:${opt.color}` : ''),
    }, svg);
    if (it.tick) el('text', { x: cx, y: H - 8, 'text-anchor': 'middle' }, svg).textContent = it.tick;
    const hit = el('rect', { x: padL + slot * i, y: 0, width: slot, height: H, class: 'hit' }, svg);
    const show = () => {
      tip.innerHTML = it.tip;
      tip.style.left = `${(cx / W) * 100}%`;
      tip.style.top = `${(yt / H) * 100}%`;
      tip.classList.add('show'); fitTip(tip);
    };
    hit.addEventListener('pointerenter', show);
    hit.addEventListener('click', show);
    hit.addEventListener('pointerleave', () => tip.classList.remove('show'));
  });
  if (opt.avg) {
    el('line', { x1: padL, x2: W, y1: y(opt.avg), y2: y(opt.avg), class: 'avgline' }, svg);
    el('text', { x: W, y: y(opt.avg) - 4, 'text-anchor': 'end' }, svg).textContent = `평균 ${hmShort(opt.avg)}`;
  }
  wrap.appendChild(svg);
  if (typeof chartTable === 'function') chartTable(wrap, opt.thead || ['', '값'], items.map(it => tipCells(it.tip)));   // 그래프 아래 '표로 보기'
}

// 05시 기준 분 → "13:20" (24시 넘으면 다음날 새벽)
const ampm = h => SET.clock24 ? `${h}시` : `${h % 12 || 12} ${h < 12 ? 'AM' : 'PM'}`;   // 13 → "1 PM"
const tclock = m => { const t = (m + DAY_START * 60) % 1440, h = Math.floor(t / 60); if (SET.clock24) return `${h}:${String(t % 60).padStart(2, '0')}`; return `${h % 12 || 12}:${String(t % 60).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`; };
const tlabel = m => ampm(((m / 60) + DAY_START) % 24);

// 일별: 과목별로 쌓은 막대 + 같은 칸 위에 시작·종료 시각 선 (왼쪽 눈금 = 공부시간, 오른쪽 눈금 = 시각)
function dailyCombo(wrap, tip, p, every) {
  wrap.querySelectorAll('svg').forEach(s => s.remove());
  const items = p.daily, n = items.length, detail = $('dailyDetail');
  const W = 600, padL = 44, padR = 66, top0 = 40, PH = cz(330), padB = 34, H = top0 + PH + padB;
  const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': '날짜별 과목별 공부시간과 시작·종료 시각' });
  const slot = (W - padL - padR) / n, bw = Math.max(4, Math.min(30, slot * 0.6));
  const cx = i => padL + slot * i + slot / 2, base = top0 + PH;

  // 왼쪽: 공부시간
  const max = Math.max(60, ...items.map(d => d.minutes));
  const stepH = max > 480 ? 180 : max > 240 ? 120 : 60, top = Math.ceil(max / stepH) * stepH;
  const by = v => top0 + PH * (1 - v / top);
  // 오른쪽: 시각 (늦은 시각이 위)
  const pts = items.filter(d => d.first != null);
  let lo = 0, hi = 1440;
  if (pts.length) {
    lo = Math.max(0, Math.floor((Math.min(...pts.map(d => d.first)) - 30) / 60) * 60);
    hi = Math.min(1440, Math.ceil((Math.max(...pts.map(d => d.last)) + 30) / 60) * 60);
    if (hi - lo < 360) hi = Math.min(1440, lo + 360);
  }
  const ty = m => top0 + PH * (1 - (m - lo) / (hi - lo));

  el('text', { x: padL - 8, y: top0 - 18, 'text-anchor': 'end', class: 'axis-h' }, svg).textContent = '시간';
  el('text', { x: W - padR + 8, y: top0 - 18, class: 'axis-h t' }, svg).textContent = '시각';
  for (let g = 0; g <= top; g += stepH) {
    el('line', { x1: padL, x2: W - padR, y1: by(g), y2: by(g), class: 'gridline' }, svg);
    el('text', { x: padL - 8, y: by(g) + 6, 'text-anchor': 'end' }, svg).textContent = g ? `${g / 60}` : '0';
  }
  const lblStep = hi - lo > 840 ? 180 : 120;
  for (let g = lo; g <= hi; g += lblStep) {
    el('line', { x1: W - padR, x2: W - padR + 4, y1: ty(g), y2: ty(g), stroke: '#6b7790' }, svg);
    el('text', { x: W - padR + 8, y: ty(g) + 6, class: 'axis-t' }, svg).textContent = tlabel(g);
  }
  el('line', { x1: W - padR, x2: W - padR, y1: top0, y2: base, style: 'stroke:var(--axis)' }, svg);
  const hl = el('rect', { x: 0, y: top0 - 8, width: slot, height: PH + 12, rx: 8, class: 'colhi', opacity: 0 }, svg);

  // 막대 (과목별로 쌓기, 많이 한 과목이 아래)
  const order = p.subjects.map(s => s.subject);
  items.forEach((d, i) => {
    const x = cx(i) - bw / 2;
    const segs = Object.entries(d.bySubject).sort((a, b) => order.indexOf(a[0]) - order.indexOf(b[0]));
    const segSum = segs.reduce((a, s) => a + s[1], 0) || 1, scale = d.minutes / segSum;
    let yb = base;
    const stack = el('g', { class: 'stack', style: `--i:${i}` }, svg);
    if (!d.minutes) el('rect', { x, y: base - 1.5, width: bw, height: 1.5, class: 'bar zero' }, svg);
    segs.forEach(([sub, m], k) => {
      const h = base - by(m * scale);
      if (h <= 0) return;
      const isTop = k === segs.length - 1, yt = yb - h, r = isTop ? Math.min(4, bw / 2, h) : 0, hh = Math.max(1, h - (isTop ? 0 : 2));
      el('path', {
        d: r ? `M${x},${yb} V${yt + r} Q${x},${yt} ${x + r},${yt} H${x + bw - r} Q${x + bw},${yt} ${x + bw},${yt + r} V${yb} Z`
             : `M${x},${yb} V${yb - hh} H${x + bw} V${yb} Z`,
        fill: subjectColor(sub), opacity: 0.9,
      }, stack);
      if (i === n - 1 && bw >= 24 && h >= 24) el('text', { x: x + bw / 2, y: yb - h / 2 + 5, 'text-anchor': 'middle', class: 'seglbl' }, stack).textContent = sub.slice(0, 2);
      yb = yt;
    });
    if (i % every === 0 || i === n - 1) el('text', { x: cx(i), y: H - 8, 'text-anchor': 'middle' }, svg).textContent = d.label;
    d._segs = segs; d._scale = scale;
  });
  if (p.daily_avg) el('line', { x1: padL, x2: W - padR, y1: by(p.daily_avg), y2: by(p.daily_avg), class: 'avgline' }, svg);

  // 시작·종료 선 (막대 위에 겹침, 공부 안 한 날은 끊김)
  ['first', 'last'].forEach(k => {
    let dpath = '', pen = false;
    items.forEach((d, i) => {
      if (d[k] == null) { pen = false; return; }
      dpath += `${pen ? 'L' : 'M'}${cx(i)},${ty(d[k])} `; pen = true;
    });
    el('path', { d: dpath, class: 'tline halo' }, svg);
    el('path', { d: dpath, class: 'tline ' + (k === 'first' ? 's' : 'e') }, svg);
  });
  pts.forEach(d => {
    const i = items.indexOf(d);
    el('circle', { cx: cx(i), cy: ty(d.first), r: 5.5, class: 'tpt s' }, svg);
    el('circle', { cx: cx(i), cy: ty(d.last), r: 5.5, class: 'tpt e' }, svg);
  });

  // 선택한 날: 점 옆에 정확한 시각 + 아래 상세 칸
  const selG = el('g', {}, svg);
  const tag = (x, y, text, anchor) => {
    const k = W / (svg.getBoundingClientRect().width || W), fs = 12 * k;   // 화면에서 항상 12px
    const t = el('text', { x, y: y + fs * 0.35, 'text-anchor': anchor, class: 'seltag', style: `font-size:${fs}px` }, selG);
    t.textContent = text;
    const b = t.getBBox();
    selG.insertBefore(el('rect', { x: b.x - 4 * k, y: b.y - 2 * k, width: b.width + 8 * k, height: b.height + 4 * k, rx: 4 * k, class: 'seltagbg' }), t);
  };
  const select = i => {
    const d = items[i];
    hl.setAttribute('x', cx(i) - slot / 2); hl.setAttribute('opacity', 1);
    selG.innerHTML = '';
    if (d.first != null) {
      const right = i < n / 2, ax = cx(i) + (right ? 12 : -12), anc = right ? 'start' : 'end';
      el('circle', { cx: cx(i), cy: ty(d.first), r: 8, class: 'tpt s' }, selG);
      el('circle', { cx: cx(i), cy: ty(d.last), r: 8, class: 'tpt e' }, selG);
      tag(ax, ty(d.last), `종료 ${tclock(d.last)}`, anc);
      tag(ax, ty(d.first), `시작 ${tclock(d.first)}`, anc);
    }
    const rows = d._segs.map(([sub, m]) => `<span><i class="dot" style="background:${subjectColor(sub)}"></i>${sub} ${hm(Math.round(m * d._scale))}</span>`).join('');
    detail.innerHTML = `<div class="dd-head"><b>${d.label} (${d.weekday})</b><b>${hm(d.minutes)}</b></div>` +
      (d.first != null ? `<div class="dd-time">${tclock(d.first)} 시작 → ${tclock(d.last)} 종료 <span>(${hm(d.last - d.first)} 동안)</span></div>` : '<div class="dd-time">공부 기록 없음</div>') +
      (rows ? `<div class="chips" style="justify-content:flex-start">${rows}</div>` : '');
  };
  items.forEach((d, i) => {
    const hit = el('rect', { x: cx(i) - slot / 2, y: 0, width: slot, height: H, class: 'hit' }, svg);
    hit.addEventListener('click', () => select(i));
    hit.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') select(i); });
  });
  wrap.appendChild(svg);
  let def = n - 1;
  for (let i = n - 1; i >= 0; i--) if (items[i].minutes) { def = i; break; }
  select(def);
}


// ---- 움직임: 오늘 숫자 올라가기 · 페이지 열 때만 그래프 자라기
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const hmHtml = m => m >= 60 ? `${Math.floor(m / 60)}<small>시간</small> ${m % 60}<small>분</small>` : `${m}<small>분</small>`;
function countUp(el, to) {
  const from = el.dataset.v == null ? 0 : +el.dataset.v;
  el.dataset.v = to;
  cancelAnimationFrame(el._raf);
  if (from === to || calm()) { el.innerHTML = hmHtml(to); return; }
  const t0 = performance.now(), dur = Math.min(900, 350 + Math.abs(to - from) * 2);
  const step = now => {
    const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
    el.innerHTML = hmHtml(Math.round(from + (to - from) * e));
    if (k < 1) el._raf = requestAnimationFrame(step);
  };
  el._raf = requestAnimationFrame(step);
}
let animT = 0;
function animate() {
  if (calm()) return;
  document.body.classList.add('anim');
  clearTimeout(animT); animT = setTimeout(() => document.body.classList.remove('anim'), 1100);
}
// 내리면 상단바 아래에 얇은 선
addEventListener('scroll', () => { const t = document.querySelector('.top'); if (t) t.classList.toggle('scrolled', scrollY > 4); }, { passive: true });

// 말풍선이 카드 밖으로 나가지 않게 가운데 기준을 좌우로 당김
function fitTip(tip) {
  const box = tip.parentElement; if (!box) return;
  tip.style.marginLeft = '0px';
  const W = box.clientWidth, w = tip.offsetWidth, cx = tip.offsetLeft;
  if (!W || !w) return;
  const lo = w / 2 + 2, hi = W - w / 2 - 2;
  const want = cx < lo ? lo : cx > hi ? Math.max(lo, hi) : cx;
  tip.style.marginLeft = `${want - cx}px`;
}
