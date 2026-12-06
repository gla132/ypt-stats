// 가독성: 홈 응원 자동 넘김 · 라이벌 따라잡기 문구 색 강조 · 밤 '하루 마무리' ↔ 낮 '오늘 한눈에' 전환
// 다른 파일은 고치지 않고, 기존 함수(renderNight·renderHomeCard·renderRival)를 감싸서 덧붙임

// ---- 1) 응원 문구 자동 넘김 (오늘 상황에 맞는 말부터 차례로, 7초마다)
const CHEER_EVERY = 7000;
let cheerStep = 0, cheerTimer = null;
function cheerShow(el, animate) {
  if (!data || typeof cheerPick !== 'function') return;
  let c; try { c = cheerPick(data, cheerStep); } catch { return; }
  if (!c || !c.text) return;
  const put = () => {
    el.innerHTML = `<span class="ch-txt">“${esc(c.text)}”</span>${c.label ? `<small class="ch-tag">${esc(c.label)}</small>` : ''}<i class="ch-bar" aria-hidden="true"></i>`;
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
  document.querySelectorAll('.hc-cheer').forEach(x => { x.classList.add('ch-auto'); cheerShow(x, false); });
  clearInterval(cheerTimer); cheerTimer = setInterval(cheerTick, CHEER_EVERY);   // 다시 그릴 때마다 7초를 새로 셈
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

// ---- 3) 밤에 '하루 마무리' ↔ '오늘 한눈에' 바꾸기 (그날 밤 동안만 기억, 다음 날은 다시 자동)
const homeView = () => { const v = xGet('yp-home-view', {}); return data && v.day === data.period.end ? v.v : ''; };
let nightTime = false;
function setHomeView(v) { xSet('yp-home-view', { day: data.period.end, v }); if (data) render(data); window.scrollTo({ top: 0 }); }
function viewSwitch() {
  document.querySelectorAll('.hv-sw').forEach(x => x.remove());
  if (!nightTime) return;
  const nc = $('nightCard'), hc = $('homeCard');
  if (homeView() === 'day') {
    const h2 = hc && hc.querySelector('h2');
    if (h2) h2.insertAdjacentHTML('afterend', '<button class="hv-sw" data-v="night">🌙 하루 마무리로 돌아가기</button>');
  } else if (nc && !nc.hidden) {
    const h3 = nc.querySelector('h3');
    if (h3) h3.insertAdjacentHTML('beforeend', '<button class="hv-sw" data-v="day">☀️ 오늘 한눈에</button>');
  }
  document.querySelectorAll('.hv-sw').forEach(b => b.onclick = e => { e.preventDefault(); setHomeView(b.dataset.v === 'day' ? 'day' : ''); });
}

if (typeof renderNight === 'function') {
  const _renderNightUi = renderNight;
  renderNight = function (d) {
    _renderNightUi(d);
    const box = $('nightCard'); nightTime = !!(box && !box.hidden);
    if (nightTime && homeView() === 'day') box.hidden = true;   // 낮 화면으로 보기 → 마무리 카드 숨김, 홈 카드가 그대로 나옴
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
