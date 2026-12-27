// 5차: 밤 마무리 합치기 · 주간 회고 컨디션 · 달력 표시 · 단어 테스트 점수 · 시간표 칸 할 일 · 반복 할 일 · 요일별 목표 · 카드 숨기기
const WDS = ['월', '화', '수', '목', '금', '토', '일'];

// ---- 1) 밤에는 '오늘 한눈에'를 '하루 마무리' 한 카드로 (컨디션 버튼도 한 곳만)
function nightMerge(d) {
  const nc = $('nightCard'), hc = $('homeCard'), on = !!(nc && !nc.hidden);
  if (hc) hc.hidden = on;
  if (!on) return false;
  const items = todayItems(d), left = items.filter(x => !x.done);
  const st = (() => { try { return streaksFor(d)[0]; } catch { return null; } })();
  const cheer = (() => { try { return cheerPick(d).text; } catch { return ''; } })();
  nc.querySelectorAll('.night-x, .hc-cheer').forEach(x => x.remove());
  const at = nc.querySelector('h3 + p') || nc.querySelector('h3');
  at.insertAdjacentHTML('afterend', `<div class="night-x">
    <a class="hc-row" href="#todo"><span class="hc-k">✅ 오늘 할 일</span><span>${items.length ? (left.length ? `<b>${left.length}개</b> 남음 · ${items.length - left.length}/${items.length} 완료` : '다 했어요 ✓') : '없었어요'}</span><span class="hc-go">›</span></a>
    <a class="hc-row" href="#rank"><span class="hc-k">🔥 흐름</span><span><span id="hcRival" class="hc-rv">${rivalLine()}</span>${st && st.cur ? `<span class="hc-st">${esc(st.sub)} ${st.cur}일 연속</span>` : ''}</span><span class="hc-go">›</span></a></div>`);
  if (cheer) nc.insertAdjacentHTML('beforeend', `<a class="hc-cheer" href="#cheer">“${esc(cheer)}”</a>`);
  return true;
}

// ---- 4) 주간·월간 회고에 컨디션
function moodRangeHtml(d, mode) {
  if (mode === 'day') return '';
  const end = d.period.end, M = moods(), W = mode === 'week';
  const days = W ? [...Array(7)].map((_, i) => addDays(d.week.start, i)) : [...Array(+end.slice(8))].map((_, i) => addDays(end.slice(0, 8) + '01', i));
  const rec = days.filter(x => x <= end && M[x] && M[x].m), em = v => (MOODS.find(m => m[0] === v) || [])[1] || '·';
  const head = `<div class="subhead" style="margin-top:12px">${W ? '이번 주' : '이번 달'} 컨디션</div>`;
  if (!rec.length) return `<div class="mr">${head}<div class="gb-text"><span>아직 컨디션 기록이 없어요. 밤에 '하루 마무리'에서 남기면 여기 모여요.</span></div></div>`;
  const strip = W ? `<div class="mr-strip">${days.map(x => `<span class="${x > end ? 'fut' : ''}${x === end ? ' now' : ''}"><small>${wdOf(x)}</small><b>${M[x] && M[x].m ? em(M[x].m) : '·'}</b><small>${x <= end && actOf(d, x) ? (actOf(d, x) / 60).toFixed(1) + '시간' : ''}</small></span>`).join('')}</div>` : '';
  const good = rec.filter(x => M[x].m >= 4), bad = rec.filter(x => M[x].m <= 2);
  const avg = L => Math.round(L.reduce((a, x) => a + actOf(d, x), 0) / L.length);
  const line = good.length && bad.length ? `컨디션 좋은 날은 평균 <b>${hm(avg(good))}</b>, 안 좋은 날은 <b>${hm(avg(bad))}</b> 공부했어요.`
    : `${rec.length}일 기록했어요 · 평균 컨디션 ${em(Math.round(rec.reduce((a, x) => a + M[x].m, 0) / rec.length))}`;
  const notes = rec.filter(x => M[x].note).slice(-3).reverse();
  return `<div class="mr">${head}${strip}<div class="gb-text" style="margin-top:6px"><span>${line}</span></div>
    ${notes.map(x => `<div class="mr-note"><span>${xMd(x)} ${em(M[x].m)}</span><span>${esc(M[x].note)}</span></div>`).join('')}</div>`;
}

// ---- 5) 달력 표시: 모의고사 📝 · 디데이 🎯 · 컨디션 (쉬는 날 🌿 는 원래 있음)
function calMarks(d) {
  const o = {}, put = (k, f, v) => { (o[k] = o[k] || {})[f] = v; };
  scores().forEach(s => put(s.date, 'score', s));
  const dd = (d.ddays || [])[0]; if (dd && dd.date) put(String(dd.date).slice(0, 10), 'dday', dd);
  return o;
}
function calDetailMore(d, day) {
  const mk = calMarks(d)[day] || {}, M = moods()[day], em = M && M.m ? (MOODS.find(m => m[0] === M.m) || [])[1] : '';
  return (mk.score ? `<div class="dd-time cd-mark">📝 ${esc(mk.score.name)} ${mk.score.score}/${mk.score.max}</div>` : '') +
    (mk.dday ? `<div class="dd-time cd-mark">🎯 ${esc(mk.dday.title || '디데이')}</div>` : '') +
    (em ? `<div class="dd-time">컨디션 ${em}${M.note ? ` · ${esc(M.note)}` : ''}</div>` : '');
}

// ---- 6) 단어 테스트 점수: 80% 안 되면 다음 날 다시 테스트
const TEST_PASS = 80;
const testLog = () => xGet('yp-test-log', []);
let scoreAsk = null;
function testSave(d, it, p) {
  const end = d.period.end, D = xGet('yp-test-done', {}); D[it.tk] = p == null ? 1 : p;
  const lim = addDays(end, -14); Object.keys(D).forEach(k => { if (k.split('|')[1] < lim) delete D[k]; }); xSet('yp-test-done', D);
  const L = testLog().filter(x => x.tk !== it.tk);
  if (p != null) L.push({ tk: it.tk, bid: it.bid, day: end, a: it.ta, b: it.tb, r: it.round || 1, p, rng: it.rng, re: !!it.re });
  xSet('yp-test-log', L.slice(-300));
}
function testUndo(d, it) {
  const D = xGet('yp-test-done', {}); delete D[it.tk]; xSet('yp-test-done', D);
  xSet('yp-test-log', testLog().filter(x => x.tk !== it.tk));
}
// 지난 7일 안에 80% 안 된 테스트가 있고, 그 뒤로 같은 범위를 통과한 적 없으면 오늘 다시
function retestFor(d, bk) {
  const end = d.period.end, L = testLog().filter(x => x.bid === bk.id);
  const c = L.filter(x => x.day < end && x.day >= addDays(end, -7) && x.p < TEST_PASS).pop(); if (!c) return null;
  if (L.some(x => x.day > c.day && x.day < end && x.p >= TEST_PASS && x.a <= c.a && x.b >= c.b)) return null;
  return c;
}
function scoreAskHtml(it) {
  return `<div class="score-ask" data-sk="${esc(it.key)}"><span>몇 % 맞혔어요?</span>${[100, 90, 80, 70, 60, 50].map(v => `<button class="btn" data-sp="${v}">${v === 50 ? '50% 이하' : v + '%'}</button>`).join('')}<button class="btn ghost" data-sp="">점수 없이</button></div>`;
}
function bindScoreAsk(box, d, items) {
  box.querySelectorAll('.score-ask').forEach(el => el.querySelectorAll('[data-sp]').forEach(b => b.onclick = e => {
    e.preventDefault(); const it = items.find(x => x.key === el.dataset.sk); scoreAsk = null;
    if (it) toggleToday(d, it, true, b.dataset.sp === '' ? null : +b.dataset.sp); else if (data) render(data);
  }));
}
function testStatsHtml(b) {
  const L = testLog().filter(x => x.bid === b.id && x.p != null); if (!L.length) return '';
  const byR = {}; L.forEach(x => (byR[x.r || 1] = byR[x.r || 1] || []).push(x.p));
  const avg = a => Math.round(a.reduce((s, v) => s + v, 0) / a.length), last = L[L.length - 1];
  return `<details class="bk-acc" data-acc="${b.id}"><summary>📊 테스트 정답률 · 최근 ${last.p}% · ${Object.entries(byR).map(([r, a]) => `${r}회독 평균 ${avg(a)}%`).join(' · ')}</summary>
    <div class="chartwrap" id="acc-${b.id}"><div class="tip" id="accTip-${b.id}"></div></div><div class="bk-sub">점선 = 통과 기준 ${TEST_PASS}%. 이보다 낮으면 다음 날 같은 범위를 다시 테스트해요.</div></details>`;
}
function drawTestCharts(box) {
  box.querySelectorAll('details.bk-acc').forEach(dt => {
    const id = dt.dataset.acc;
    const draw = () => {
      const L = testLog().filter(x => x.bid === id && x.p != null).slice(-12); if (!L.length) return;
      lineChart($('acc-' + id), $('accTip-' + id), L.map(x => ({ lbl: xMd(x.day).replace(/ \(.\)/, ''), v: x.p, tip: `${xMd(x.day)} · ${x.r || 1}회독 ${esc(x.rng || '')}${x.re ? ' (다시)' : ''} <b>${x.p}%</b>`, end: `${x.p}%` })),
        { lo: 0, hi: 100, yfmt: v => v + '%', ref: TEST_PASS, refLabel: '통과 80%', label: '단어 테스트 정답률 선 그래프' });
    };
    dt.ontoggle = () => { if (dt.open) draw(); };
    if (dt.open) draw();
  });
}

// ---- 7) 시간표 칸에 오늘 할 일 붙이기 (끝난 칸은 건너뜀)
function ttTodoMap(d, rows) {
  const now = nowMin5(), pool = {};
  todayItems(d).filter(x => !x.done).forEach(x => { const k = x.sub || '기타'; (pool[k] = pool[k] || []).push(x.title); });
  return rows.map(r => r.rest || r.e <= now ? null : ((pool[r.sub] || []).shift() || null));
}

// ---- 8) 반복 할 일 (매일 / 고른 요일)
const repeats = () => xGet('yp-repeat', []);
function repeatItems(d) {
  const end = d.period.end, wd = wdOf(end), D = xGet('yp-rpt-done', {});
  return repeats().filter(r => (r.wd && r.wd.length ? r.wd.includes(wd) : !isRest(end)) && D[`${r.id}|${end}`] !== 'skip')   // 'skip' = 내일로 미룸
    .map(r => { const st = typeof rptStreak === 'function' ? rptStreak(r, end, D) : { cur: 0 };
      return { src: 'rpt', key: 'rp:' + r.id, rid: r.id, title: r.title, sub: r.sub, done: !!D[`${r.id}|${end}`], note: (r.wd && r.wd.length ? r.wd.join('') : '매일') + (st.cur >= 2 ? ` · 🔥${st.cur}일` : '') }; });
}
function repeatToggle(d, it, on) {
  const end = d.period.end, D = xGet('yp-rpt-done', {}), k = `${it.rid}|${end}`;
  if (on) D[k] = 1; else delete D[k];
  const lim = addDays(end, -90); Object.keys(D).forEach(x => { if (x.split('|')[1] < lim) delete D[x]; });   // 연속 기록 때문에 90일 보관
  xSet('yp-rpt-done', D);
  if (on && typeof rptMilestone === 'function') rptMilestone(d, it);
}
let repeatOpen = false, rpWd = [];
function repeatPanelHtml(d) {
  const R = repeats(), subs = subjList(d);
  return `<div class="rpt" id="rptBox" ${repeatOpen ? '' : 'hidden'}><div class="subhead">🔁 반복 할 일 <small style="color:var(--mute);font-weight:400">고른 요일마다 오늘 할 일에 들어가요</small></div>
    ${R.map(r => `<div class="rpt-row"><span><i class="dot" style="background:${subjectColor(r.sub)}"></i> ${esc(r.title)}</span><small>${r.wd && r.wd.length ? r.wd.join('·') : '매일 (쉬는 날 빼고)'}${(() => { const st = typeof rptStreak === 'function' ? rptStreak(r, d.period.end) : null; return st && (st.cur || st.best) ? ` · 🔥 ${st.cur}일 연속${st.best > st.cur ? ` (최고 ${st.best}일)` : ''}` : ''; })()}</small><button class="q" data-rpdel="${r.id}" aria-label="반복 지우기">✕</button></div>`).join('') || '<div class="gb-text"><span>아직 없어요.</span></div>'}
    <div class="rpt-form"><input type="text" id="rpTitle" maxlength="30" placeholder="예: 문법 1강 · 단어 테스트"><select id="rpSub">${subs.map(s => `<option>${esc(s)}</option>`).join('')}</select></div>
    <div class="pills rpt-wd">${['매일', ...WDS].map(w => `<button data-rw="${w}" class="${(w === '매일' ? !rpWd.length : rpWd.includes(w)) ? 'on' : ''}">${w}</button>`).join('')}</div>
    <div style="display:flex;justify-content:flex-end;margin-top:6px"><button class="btn primary" id="rpSave">반복 추가</button></div></div>`;
}
function bindRepeat(d) {
  const box = $('rptBox'); if (!box) return;
  box.querySelectorAll('[data-rw]').forEach(b => b.onclick = () => {
    const w = b.dataset.rw; rpWd = w === '매일' ? [] : rpWd.includes(w) ? rpWd.filter(x => x !== w) : WDS.filter(x => x === w || rpWd.includes(x));
    box.querySelectorAll('[data-rw]').forEach(x => x.classList.toggle('on', x.dataset.rw === '매일' ? !rpWd.length : rpWd.includes(x.dataset.rw)));
  });
  $('rpSave').onclick = () => {
    const t = $('rpTitle').value.trim(); if (!t) { $('rpTitle').focus(); return; }
    xSet('yp-repeat', repeats().concat({ id: xUid(), title: t.slice(0, 30), sub: $('rpSub').value, wd: rpWd.slice() }));
    rpWd = []; if (data) render(data);
  };
  box.querySelectorAll('[data-rpdel]').forEach(b => b.onclick = e => armDelete(e.target, () => { xSet('yp-repeat', repeats().filter(r => r.id !== b.dataset.rpdel)); if (data) render(data); }));
}

// ---- 9) 요일별 하루 목표 (설정 › 목표)
function wdGoalSum() {
  const G = SET.dayGoals || {}, g = goals().daily, n = (SET.restDays || []).length;
  const base = n && n < 7 ? Math.round(g * 7 / (7 - n) / 10) * 10 : g;
  return WDS.reduce((a, w) => a + ((SET.restDays || []).includes(w) ? 0 : G[w] != null ? G[w] : base), 0);
}
function wdGoalRow() {
  const G = SET.dayGoals || {}, g = goals().daily;
  return `<div class="set-row" style="display:block"><div>요일별 하루 목표</div><div class="d">비워 두면 기본 하루 목표(${hm(g)})를 써요. 시간 단위, 0.5 = 30분 · 쉬는 날은 0분</div>
    <div class="wdg">${WDS.map(w => `<label class="${(SET.restDays || []).includes(w) ? 'rest' : ''}"><span>${w}</span><input type="number" min="0" max="20" step="0.5" inputmode="decimal" data-wdg="${w}" value="${G[w] != null ? G[w] / 60 : ''}" placeholder="${Math.round(g / 6) / 10}" ${(SET.restDays || []).includes(w) ? 'disabled' : ''}></label>`).join('')}</div>
    <div class="wdg-sum" id="wdgSum"></div></div>`;
}
function wdGoalBind() {
  const sum = () => {
    const s = wdGoalSum(), wk = goals().weekly;
    $('wdgSum').innerHTML = `<span>한 주 합계 <b>${hm(s)}</b> · 주간 목표 ${hm(wk)}</span>${Math.abs(s - wk) >= 30 ? '<button class="btn" id="wdgWeek">주간 목표를 합계로</button>' : '<span>✓ 같아요</span>'}`;
    const b = $('wdgWeek'); if (b) b.onclick = () => { localStorage.setItem('yp-goals', JSON.stringify(Object.assign(goals(), { weekly: s }))); renderSettings(); if (raw) show(); };
  };
  document.querySelectorAll('[data-wdg]').forEach(inp => inp.onchange = () => {
    const G = Object.assign({}, SET.dayGoals || {}), v = inp.value.trim();
    if (v === '') delete G[inp.dataset.wdg]; else G[inp.dataset.wdg] = Math.round(Math.max(0, Math.min(20, +v || 0)) * 6) * 10;
    saveSet({ dayGoals: G }); sum(); if (data) render(data);
  });
  if ($('wdgSum')) sum();
}

// ---- 10) 카드 숨기기 (카드 ⓘ 설명 판에서 숨기고, 설정에서 다시 켜기)
document.querySelectorAll('section.card').forEach(s => { const h = s.querySelector(':scope > h2'), t = h && (h.querySelector('.h2t') ? h.querySelector('.h2t').firstChild : h.firstChild); if (t) s.dataset.hk = (t.textContent || '').replace('ⓘ', '').trim(); });
function applyHidden() {
  const H = SET.hideCards || [];
  document.querySelectorAll('section.card[data-hk]').forEach(s => s.classList.toggle('card-off', H.includes(s.dataset.hk)));
}
function sheetHide(sec) {
  const k = sec && sec.dataset.hk; if (!k || !$('sheetBody')) return;
  $('sheetBody').insertAdjacentHTML('beforeend', `<div class="sheet-hide"><button class="btn" id="sheetHide">🙈 이 카드 숨기기</button><span>⚙️ 설정 › 숨긴 카드에서 다시 켤 수 있어요</span></div>`);
  $('sheetHide').onclick = () => { saveSet({ hideCards: [...new Set([...(SET.hideCards || []), k])] }); applyHidden(); closeSheet(); };
}
function settingsMore() {
  const sb = $('setBody'); if (!sb) return;
  const H = SET.hideCards || [];
  sb.insertAdjacentHTML('beforeend', `<div class="set-group"><h3>🙈 숨긴 카드</h3>
    ${H.map((k, i) => `<div class="set-row${i === H.length - 1 ? ' last' : ''}"><div>${esc(k)}</div><button class="btn" data-unhide="${esc(k)}">다시 보기</button></div>`).join('') ||
      '<div class="set-row last"><div><div>숨긴 카드가 없어요</div><div class="d">카드 제목 옆 ⓘ를 누르면 맨 아래에 "이 카드 숨기기"가 있어요</div></div></div>'}</div>`);
  sb.querySelectorAll('[data-unhide]').forEach(b => b.onclick = () => { saveSet({ hideCards: (SET.hideCards || []).filter(x => x !== b.dataset.unhide) }); applyHidden(); renderSettings(); });
}
