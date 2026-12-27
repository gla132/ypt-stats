// 가독성: 홈 응원 자동 넘김 · 라이벌 따라잡기 문구 색 강조 · 밤 '하루 마무리' ↔ 낮 '오늘 한눈에' 전환
// 다른 파일은 고치지 않고, 기존 함수(renderNight·renderHomeCard·renderRival)를 감싸서 덧붙임

// ---- 1) 응원 문구 자동 넘김 (오늘 상황에 맞는 말부터 차례로, 설정한 초마다 · 0 = 끄기)
const cheerSec = () => { const v = SET.cheerSec == null ? 7 : +SET.cheerSec; return [0, 4, 7, 12].includes(v) ? v : 7; };
let cheerStep = 0, cheerTimer = null;
function cheerShow(el, animate) {
  if (!data || typeof cheerPick !== 'function') return;
  let c; try { c = cheerPick(data, cheerStep); } catch { return; }
  if (!c || !c.text) return;
  const put = () => {
    el.innerHTML = `<span class="ch-txt">“${esc(c.text)}”</span>${c.label ? `<small class="ch-tag">${esc(c.label)}</small>` : ''}${cheerSec() ? '<i class="ch-bar" aria-hidden="true"></i>' : ''}`;
    el.classList.remove('ch-out');
  };
  if (animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) { el.classList.add('ch-out'); setTimeout(put, 260); } else put();
}
function cheerTick() {
  if (document.hidden) return;
  const els = [...document.querySelectorAll('.hc-cheer')].filter(x => x.offsetParent);
  if (!els.length || els.some(x => x.matches(':active'))) return;
  cheerStep++;
  els.forEach(x => cheerShow(x, true));
}
function cheerAuto() {
  const sec = cheerSec();
  document.querySelectorAll('.hc-cheer').forEach(x => { x.classList.add('ch-auto'); x.classList.toggle('ch-still', !sec); x.style.setProperty('--ch-dur', sec + 's'); cheerShow(x, false); });
  clearInterval(cheerTimer); cheerTimer = sec ? setInterval(cheerTick, sec * 1000) : null;   // 다시 그릴 때마다 처음부터 셈
}
// 설정 › 화면 에 '응원 문구 넘김' 줄
function cheerSettingRow() {
  const sb = $('setBody'); if (!sb || $('sCheer')) return;
  const grp = [...sb.querySelectorAll('.set-group')].find(g => /화면/.test((g.querySelector('h3') || {}).textContent || '')); if (!grp) return;
  const cur = cheerSec(), opts = [[4, '빠르게'], [7, '보통'], [12, '느리게'], [0, '끄기']];
  grp.insertAdjacentHTML('beforeend', `<div class="set-row" id="sCheer"><div><div>응원 문구 넘김</div><div class="d">홈 응원 문구가 ${cur ? `${cur}초마다 바뀌어요` : '바뀌지 않고 하루 한 문구만 보여요'}</div></div>
    <div class="pills">${opts.map(([v, t]) => `<button data-cs="${v}" class="${cur === v ? 'on' : ''}">${t}</button>`).join('')}</div></div>`);
  grp.querySelectorAll('[data-cs]').forEach(b => b.onclick = () => { saveSet({ cheerSec: +b.dataset.cs }); $('sCheer').remove(); cheerSettingRow(); if (data) render(data); });
}
if (typeof settingsExtra === 'function') {
  const _settingsExtraUi = settingsExtra;
  settingsExtra = function () { _settingsExtraUi(); try { cheerSettingRow(); } catch (e) { console.error(e); } };
}

// ---- 2) 라이벌: 따라잡으려면 얼마나 더 해야 하는지 색으로 강조
function rivalDecor() {
  const els = document.querySelectorAll('[id=hcRival]');
  if (!els.length || !rivalNow || !data) return;
  const R = rivalNow, name = esc(R.name), idx = WD.indexOf(wdOf(data.period.end));
  const left = Math.max(1, 7 - (idx < 0 ? 6 : idx));   // 오늘 포함 이번 주 남은 날
  let cls, html;
  if (R.gap > 0) {
    const per = Math.max(10, Math.ceil(R.gap / left / 10) * 10), near = R.gap <= 60;
    cls = near ? 'rv-near' : 'rv-chase';
    html = `<span class="rv-main">⚔️ <b>${name}</b>까지 <em>${hm(R.gap)}</em></span>
      <span class="rv-tip">${near ? '🔥 거의 다 왔어요! ' : ''}${left > 1 ? `하루 <em>${hm(per)}</em>씩 더 하면 역전` : `오늘 <em>${hm(R.gap)}</em> 더 하면 역전`}</span>`;
  } else {
    cls = 'rv-ahead';
    html = `<span class="rv-main">⚔️ <b>${name}</b>보다 <em>${hm(-R.gap)}</em> 앞서요</span><span class="rv-tip">이대로 지켜요 💪</span>`;
  }
  els.forEach(el => { el.className = `hc-rv rv-hl ${cls}`; el.innerHTML = html; const row = el.closest('.hc-row'); if (row) row.classList.add('hc-rival'); });
}

// ---- 3) 밤에 '하루 마무리' ↔ '오늘 한눈에' 바꾸기 (그날만 기억, 다음 날은 다시 자동)
// ---- 12) 낮에도 '하루 마무리' 미리 보기
const homeView = () => { const v = xGet('yp-home-view', {}); return data && v.day === data.period.end ? v.v : ''; };
let nightTime = false, nightPreview = false;
function setHomeView(v) { xSet('yp-home-view', { day: data.period.end, v }); if (data) render(data); window.scrollTo({ top: 0 }); }
function viewSwitch() {
  document.querySelectorAll('.hv-sw').forEach(x => x.remove());
  const nc = $('nightCard'), hc = $('homeCard'), ncOn = nc && !nc.hidden;
  if (ncOn) {   // 하루 마무리가 보일 때: 낮 화면으로
    const h3 = nc.querySelector('h3');
    if (h3) h3.insertAdjacentHTML('beforeend', `<button class="hv-sw" data-v="${nightTime ? 'day' : ''}">☀️ 오늘 한눈에</button>${nightPreview ? '<small class="hv-pre">미리 보기</small>' : ''}`);
  } else if (hc && !hc.hidden) {
    if (nightTime) { const h2 = hc.querySelector('h2'); if (h2) h2.insertAdjacentHTML('afterend', '<button class="hv-sw hv-big" data-v="">🌙 하루 마무리로 돌아가기</button>'); }
    else hc.insertAdjacentHTML('beforeend', '<button class="hv-sw hv-pv" data-v="night">🌙 하루 마무리 미리 보기</button>');
  }
  document.querySelectorAll('.hv-sw').forEach(b => b.onclick = e => { e.preventDefault(); setHomeView(b.dataset.v); });
}

if (typeof renderNight === 'function') {
  const _renderNightUi = renderNight;
  renderNight = function (d) {
    _renderNightUi(d);
    const box = $('nightCard'), want = homeView(); if (!box) return;
    nightTime = !box.hidden; nightPreview = false;
    if (nightTime && want === 'day') box.hidden = true;   // 낮 화면으로 보기 → 마무리 카드 숨김, 홈 카드가 그대로 나옴
    if (!nightTime && want === 'night') {   // 낮에 미리 보기: 잠깐 주소에 ?night 를 붙여 그린 뒤 바로 되돌림
      const before = location.href, u = new URL(before); u.searchParams.set('night', '');
      history.replaceState(history.state, '', u);
      try { _renderNightUi(d); nightPreview = !box.hidden; } finally { history.replaceState(history.state, '', before); }
    }
  };
}
if (typeof renderHomeCard === 'function') {
  const _renderHomeUi = renderHomeCard;
  renderHomeCard = function (d) {
    _renderHomeUi(d);
    try { viewSwitch(); rivalDecor(); cheerAuto(); } catch (e) { console.error(e); }
  };
}
if (typeof renderRival === 'function') {
  const _renderRivalUi = renderRival;
  renderRival = function (list, d) { _renderRivalUi(list, d); try { rivalDecor(); } catch (e) { console.error(e); } };
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) cheerTick(); });

// ---- 13) 숫자 색 통일: 목표를 채운 숫자는 초록, 모자란 숫자는 주황
function numColor() {
  const mark = (el, ok) => { if (!el) return; el.classList.remove('n-ok', 'n-short'); el.classList.add(ok ? 'n-ok' : 'n-short'); };
  const pct = el => { const m = /(\d+)%/.exec(el.textContent); return m ? +m[1] : null; };
  const g = $('goalTodayText'); if (g && g.lastElementChild) mark(g.lastElementChild, /달성/.test(g.textContent));
  document.querySelectorAll('.ch .ch-top span:last-child').forEach(el => mark(el, !!el.closest('.ch.done')));
  document.querySelectorAll('.hc-ch-t span:last-child').forEach(el => mark(el, pct(el) >= 100));
  document.querySelectorAll('.goalrow .gr-top span:last-child').forEach(el => mark(el, /달성/.test(el.textContent) || pct(el) >= 100));
  document.querySelectorAll('.wk-row:not(.future) .wk-v, .wk-sub .wk-v').forEach(el => { if (!/🌿/.test(el.textContent)) mark(el, /✓/.test(el.textContent)); });
  const p = document.querySelector('#nightCard > p'); if (p && !p.querySelector('.n-ok, .n-short'))
    p.innerHTML = p.innerHTML.replace(/(목표의 |시간표는 )(\d+)%/g, (m, a, n) => `${a}<span class="${+n >= 100 ? 'n-ok' : 'n-short'}">${n}%</span>`);
}

// ---- 14) 하루 마무리 카드를 '오늘 정리' · '내일 준비' 탭으로 (내일 칸이 있을 때만)
let nightTab = 'today';
function nightTabs() {
  const nc = $('nightCard'); if (!nc || nc.hidden) return;
  nc.querySelectorAll('.nt-tabs').forEach(x => x.remove());
  const kids = [...nc.children], h3s = kids.filter(x => x.tagName === 'H3');
  const tomH = h3s.find(x => /^\s*내일은/.test(x.textContent)); if (!tomH) { nc.classList.remove('nt-on'); return; }
  let inTom = false, nTom = 0;
  kids.forEach(x => {
    x.classList.remove('nt-today', 'nt-tom');
    if (x === h3s[0] || x.classList.contains('hc-cheer')) return;   // 제목과 응원은 두 탭 다
    if (x.tagName === 'H3') inTom = x === tomH;
    x.classList.add(inTom ? 'nt-tom' : 'nt-today'); if (inTom && x.classList.contains('sug')) nTom++;
  });
  tomH.classList.add('nt-h');
  h3s[0].insertAdjacentHTML('afterend', `<div class="nt-tabs seg2" role="tablist"><button data-nt="today">오늘 정리</button><button data-nt="tom">내일 준비${nTom ? ` <small>${nTom}</small>` : ''}</button></div>`);
  const set = t => { nightTab = t; nc.classList.toggle('show-tom', t === 'tom'); nc.querySelectorAll('[data-nt]').forEach(b => { b.classList.toggle('on', b.dataset.nt === t); b.setAttribute('aria-selected', b.dataset.nt === t); }); };
  nc.classList.add('nt-on'); set(nightTab);
  nc.querySelectorAll('[data-nt]').forEach(b => b.onclick = () => set(b.dataset.nt));
}

if (typeof render === 'function') {
  const _renderUi = render;
  render = function (d) { _renderUi(d); try { nightTabs(); numColor(); } catch (e) { console.error(e); } };
}

// ---- 15) '오늘 한눈에' 줄 순서 바꾸기 · 숨기기 (SET.hcOrder = 순서, SET.hcHide = 숨긴 줄)
const HC_ROWS = [
  ['next', '⏭ 다음 교시', b => b.querySelector(':scope > a.hc-row[href="#timetable"]')],
  ['todo', '✅ 오늘 할 일', b => b.querySelector(':scope > .hc-sec a[href="#todo"]')?.closest('.hc-sec')],
  ['ch', '🏁 도전과제', b => b.querySelector(':scope > .hc-sec a[href="#goals"]')?.closest('.hc-sec')],
  ['flow', '🔥 흐름 · 라이벌', b => b.querySelector(':scope > a.hc-row[href="#rank"]')],
  ['mood', '오늘 컨디션', b => b.querySelector(':scope > .hc-mood')],
  ['cheer', '💬 응원 문구', b => b.querySelector(':scope > .hc-cheer')],
];
let hcEdit = false;
const hcOrder = () => { const o = (SET.hcOrder || []).filter(k => HC_ROWS.some(r => r[0] === k)); HC_ROWS.forEach(r => { if (!o.includes(r[0])) r[3] ? o.unshift(r[0]) : o.push(r[0]); }); return o; };
const hcHide = () => SET.hcHide || [];
function hcArrange() {
  const box = $('homeBody'), hc = $('homeCard'); if (!box || !hc) return;
  const H = hcHide();
  hcOrder().forEach(k => { const el = HC_ROWS.find(r => r[0] === k)[2](box); if (!el) return; box.appendChild(el); el.classList.toggle('hc-off', H.includes(k)); });
  // 제목 옆 '줄 편집' 버튼
  const h2 = hc.querySelector('h2');
  if (h2 && !h2.querySelector('.hc-edit-b')) { h2.insertAdjacentHTML('beforeend', '<button class="hc-edit-b" aria-label="오늘 한눈에 줄 편집">✏️ 편집</button>'); }
  if (h2) h2.querySelector('.hc-edit-b').onclick = () => { hcEdit = !hcEdit; hcEditor(); };
  hcEditor();
}
function hcEditor() {
  const box = $('homeBody'); if (!box) return;
  box.querySelectorAll('.hc-editor').forEach(x => x.remove());
  const b = document.querySelector('#homeCard .hc-edit-b'); if (b) { b.textContent = hcEdit ? '완료' : '✏️ 편집'; b.classList.toggle('on', hcEdit); }
  if (!hcEdit) return;
  const O = hcOrder(), H = hcHide(), name = k => HC_ROWS.find(r => r[0] === k)[1];
  box.insertAdjacentHTML('afterbegin', `<div class="hc-editor"><div class="hce-t">줄 순서와 보이기를 정해요 <small>숨겨도 그 페이지에선 그대로 보여요</small></div>
    ${O.map((k, i) => `<div class="hce-row${H.includes(k) ? ' off' : ''}"><span class="hce-n">${name(k)}</span>
      <button data-up="${k}" ${i ? '' : 'disabled'} aria-label="${name(k)} 위로">▲</button><button data-dn="${k}" ${i < O.length - 1 ? '' : 'disabled'} aria-label="${name(k)} 아래로">▼</button>
      <input type="checkbox" class="sw" data-show="${k}" ${H.includes(k) ? '' : 'checked'} aria-label="${name(k)} 보이기"></div>`).join('')}
    <div class="hce-foot"><button class="btn ghost" id="hceReset">처음 순서로</button><button class="btn" id="hceDone">완료</button></div></div>`);
  const save = patch => { saveSet(patch); if (data) render(data); };
  const move = (k, dir) => { const o = hcOrder(), i = o.indexOf(k), j = i + dir; if (j < 0 || j >= o.length) return; [o[i], o[j]] = [o[j], o[i]]; save({ hcOrder: o }); };
  box.querySelectorAll('[data-up]').forEach(x => x.onclick = () => move(x.dataset.up, -1));
  box.querySelectorAll('[data-dn]').forEach(x => x.onclick = () => move(x.dataset.dn, 1));
  box.querySelectorAll('[data-show]').forEach(x => x.onchange = () => { const k = x.dataset.show, h = hcHide().filter(y => y !== k); if (!x.checked) h.push(k); save({ hcHide: h }); });
  $('hceReset').onclick = () => save({ hcOrder: [], hcHide: [] });
  $('hceDone').onclick = () => { hcEdit = false; hcEditor(); };
}
if (typeof renderHomeCard === 'function') {
  const _renderHomeArr = renderHomeCard;
  renderHomeCard = function (d) { _renderHomeArr(d); try { const hc = $('homeCard'); if (hc && !hc.hidden) hcArrange(); } catch (e) { console.error(e); } };
}
