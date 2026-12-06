// 8차: 언제 잘 되나 탭 · 집중 끊김 찾기 · 할 일 내일로 미루기 · 촘촘하게 보기

// ---- 2) '언제 잘 되나' 탭: 시간대별 / 요일별 (공부 패턴 진단 줄을 누르면 맞는 탭으로)
let whenTab = 'hour';
function setWhenTab(w) {
  whenTab = w;
  document.querySelectorAll('#whenSeg button').forEach(b => b.classList.toggle('on', b.dataset.w === w));
  if ($('whenHour')) { $('whenHour').hidden = w !== 'hour'; $('secWd').hidden = w !== 'wd'; }
  if ($('whenSub')) $('whenSub').textContent = w === 'hour' ? '기간 합계' : '하루 평균';
  whenTLDR();
}
function whenTLDR(d) {   // 한 줄 결론도 고른 탭을 따라감
  d = d || data; if (!d || typeof setTLDR !== 'function') return;
  const H = d.habits, W = (d.period.weekday_avg || []).filter(w => w.minutes > 0).sort((a, b) => b.minutes - a.minutes);
  setTLDR('hourWrap', whenTab === 'wd' ? (W.length ? `${W[0].weekday}요일에 가장 많이 해요(평균 ${hm(W[0].minutes)}).` : '')
    : (H ? `${ampm(H.best3)}~${ampm((H.best3 + 3) % 24)}에 가장 많이 해요.` : ''));
}
document.querySelectorAll('#whenSeg button').forEach(b => b.onclick = () => setWhenTab(b.dataset.w));
document.addEventListener('click', e => {   // 진단 줄 → 탭 먼저 바꾸고 스크롤
  const r = e.target.closest && e.target.closest('.dg-row'); if (!r) return;
  if (r.dataset.to === 'secWd') { setWhenTab('wd'); r.dataset.to = 'secHour'; setTimeout(() => r.dataset.to = 'secWd', 0); }
  else if (r.dataset.to === 'secHour') setWhenTab('hour');
}, true);

// ---- 6) 집중 끊김 찾기: 같은 과목을 5분 이하로 멈췄다 다시 시작한 횟수 (최근 30일), 가장 많은 2시간
function cutStats(d) {
  const H = d.habits; if (!H) return null;
  const end = d.period.end, byH = Array(24).fill(0);
  let n = 0, days = 0, blocks = 0;
  for (let k = 0; k < 30; k++) {
    const B = (H.blocksByDay[addDays(end, -k)] || []).slice().sort((a, b) => a.s - b.s); if (!B.length) continue;
    days++; blocks += B.length;
    for (let i = 1; i < B.length; i++) { const g = B[i].s - B[i - 1].e; if (g >= 0 && g <= 5 && B[i].subject === B[i - 1].subject) { n++; byH[Math.min(23, Math.floor(B[i - 1].e / 60))]++; } }
  }
  if (days < 5) return null;
  let bi = 0, bv = -1; for (let i = 0; i < 23; i++) { const v = byH[i] + byH[i + 1]; if (v > bv) { bv = v; bi = i; } }
  return { n, days, per: n / days, byH, bi, bv, share: n ? bv / n : 0 };
}
function cutHtml(d) {
  const C = cutStats(d); if (!C) return '';
  const hr = i => ampm((i + DAY_START) % 24), max = Math.max(1, ...C.byH);
  const bars = C.byH.map((v, i) => `<i class="${i === C.bi || i === C.bi + 1 ? 'hot' : ''}" style="height:${Math.max(v ? 8 : 2, v / max * 100)}%" title="${hr(i)} ${v}번"></i>`).join('');
  const H = d.habits, fl = H ? H.focusLen : 50;
  const msg = C.n < 5 ? '최근 30일 동안 짧게 끊긴 일이 거의 없어요. 지금처럼 이어 가요 👍'
    : `<b>${hr(C.bi)}~${hr(C.bi + 2)}</b>에 가장 많이 끊겨요 (전체의 ${Math.round(C.share * 100)}%). 이 시간엔 ${Math.max(25, fl - 10)}분 공부하고 5~10분 쉬는 걸 미리 정해 두면, 중간에 멈추는 일이 줄어요.`;
  return `<div class="subhead" style="margin-top:14px">⚡ 집중 끊김 <small>같은 과목을 5분 이하로 멈췄다 다시 한 횟수 · 최근 30일</small></div>
    <div class="gb-text"><span>하루 평균 <b>${Math.round(C.per * 10) / 10}번</b></span><span>${C.n}번 / ${C.days}일</span></div>
    <div class="cut-bars">${bars}</div><div class="gb-text" style="font-size:10px">${[5, 11, 17, 23, 5].map(h => `<span>${ampm(h)}</span>`).join('')}</div>
    <p class="insight">${msg}</p>`;
}

// ---- 8) 할 일 내일로 미루기: 내 계획은 옮기고, 반복 할 일은 오늘 건너뛰고 내일 계획에 넣음
const movable = it => !it.done && (it.src === 'plan' || it.src === 'rpt');
function moveTomorrow(d, its) {
  const end = d.period.end, tom = addDays(end, 1), P = myPlan(), D = xGet('yp-rpt-done', {});
  const tomWd = wdOf(tom), tomRpt = new Set(repeats().filter(r => r.wd && r.wd.length ? r.wd.includes(tomWd) : !isRest(tom)).map(r => r.id));
  const add = (title, subject, mv) => {   // mv = 몇 번 미뤘는지 (9차: 자주 미루는 할 일)
    P[tom] = P[tom] || []; const y = P[tom].find(x => x.title === title);
    if (y) y.mv = Math.max(y.mv || 0, mv); else P[tom].push({ title, subject, done: false, mv });
  };
  // 계획은 뒤에서부터 빼야 번호가 안 꼬임
  its.filter(x => x.src === 'plan').sort((a, b) => b.i - a.i).forEach(it => { const x = (P[end] || [])[it.i]; if (!x) return; P[end].splice(it.i, 1); add(x.title, x.subject || '', (x.mv || 0) + 1); });
  if (P[end] && !P[end].length) delete P[end];
  its.filter(x => x.src === 'rpt').forEach(it => { D[`${it.rid}|${end}`] = 'skip'; add(tomRpt.has(it.rid) ? `${it.title} (어제 몫)` : it.title, it.sub || '', 1); });
  savePlan(P); xSet('yp-rpt-done', D);
  return its.length;
}
let moveMsg = '';
function moveAllHtml(d, items) {
  const L = items.filter(movable);
  if (moveMsg) return `<div class="mv-msg">${moveMsg}</div>`;
  return L.length && nowMin5() >= 13 * 60 ? `<button class="btn" id="tdMoveAll">⏭ 남은 ${L.length}개 내일로</button>` : '';
}
function bindMove(box, d, items) {
  box.querySelectorAll('[data-tmv]').forEach(b => b.onclick = e => {
    e.preventDefault(); e.stopPropagation();
    const it = items.find(x => x.key === b.dataset.tmv); if (!it) return;
    moveTomorrow(d, [it]); if (data) render(data);
  });
  const all = box.querySelector('#tdMoveAll'); if (all) all.onclick = () => {
    const n = moveTomorrow(d, items.filter(movable));
    moveMsg = `✓ ${n}개를 내일로 옮겼어요. "내일" 탭에서 볼 수 있어요.`; setTimeout(() => { moveMsg = ''; if (data) renderTodayList(data); }, 4000);
    if (data) render(data);
  };
}
// 밤 카드: 못 한 계획을 한 번에 내일로
function nightMove(d) {
  const nc = $('nightCard'); document.querySelectorAll('.night-mv').forEach(x => x.remove());
  if (!nc || nc.hidden) return;
  const L = todayItems(d).filter(movable); if (!L.length) return;
  const at = nc.querySelector('.night-x'); if (!at) return;
  at.insertAdjacentHTML('beforeend', `<div class="hc-row night-mv"><span class="hc-k">⏭ 못 한 것</span><span>계획·반복 ${L.length}개</span><button class="btn" id="nightMv">내일로 넘기기</button></div>`);
  $('nightMv').onclick = () => { moveTomorrow(d, L); if (data) render(data); };
}

// ---- 10) 촘촘하게 보기
function applyCompact() { document.body.classList.toggle('compact', !!SET.compact); }
applyCompact();

function renderMore8(d) {
  setWhenTab(whenTab);
  const cb = $('cutBody'); if (cb) cb.innerHTML = cutHtml(d);
  try { nightMove(d); } catch (e) { console.error(e); }
  applyCompact();
}
