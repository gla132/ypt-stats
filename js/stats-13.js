// 13차 통계: 할 일이 잘 끝나는 시간대
// 할 일을 체크한 시각을 적어 둠(yp-done-at {날짜: {항목: 분}}). 처음 켠 날 이미 체크돼 있던 건 시각을 모르니 null.
// 기록이 적은 지난날은 그날 그 과목 마지막 공부가 끝난 시각으로 추정해서 함께 보여 줌.
Object.assign(BK_NAMES, { 'yp-done-at': '할 일' });
const doneKey = x => `${x.src}|${x.title}`;
function logDoneTimes(d) {
  const end = d.period.end, first = localStorage.getItem('yp-done-at') == null, L = xGet('yp-done-at', {}), T = L[end] = L[end] || {};
  const now = nowMin5(), cur = new Set();
  (doneMap(d)[end] || []).filter(x => x.src !== 'ypt').forEach(x => {
    const k = doneKey(x); cur.add(k);
    if (!(k in T)) T[k] = first ? null : { t: now, s: x.sub || '기타' };
  });
  Object.keys(T).forEach(k => { if (!cur.has(k)) delete T[k]; });   // 체크를 풀면 지움
  if (!Object.keys(T).length) delete L[end];
  const lim = addDays(end, -60); Object.keys(L).forEach(k => { if (k < lim) delete L[k]; });
  xSet('yp-done-at', L);
}
const BK2 = [...Array(12)].map((_, i) => i * 2);   // 오전 5시부터 2시간씩 12칸 (분 단위 시작 = i*120)
function doneTimeStats(d) {
  const end = d.period.end, from = addDays(end, -30), H = d.habits, L = xGet('yp-done-at', {}), DM = doneMap(d);
  const cnt = Array(12).fill(0), est = Array(12).fill(0), study = Array(12).fill(0), bySub = {};
  let real = 0, guess = 0;
  const put = (m, sub, isEst) => { const i = Math.min(11, Math.max(0, Math.floor(m / 120))); cnt[i]++; if (isEst) est[i]++; (bySub[sub] = bySub[sub] || Array(12).fill(0))[i]++; };
  for (let x = from; x <= end; x = addDays(x, 1)) {
    const B = ((H && H.blocksByDay[x]) || []).slice().sort((a, b) => a.s - b.s);
    B.forEach(b => { for (let m = b.s; m < b.e; m++) { const i = Math.floor(m / 120); if (i >= 0 && i < 12) study[i]++; } });
    const T = L[x];
    if (T && Object.values(T).some(v => v)) { Object.values(T).forEach(v => { if (v) { put(v.t, v.s); real++; } }); continue; }
    if (!B.length) continue;
    (DM[x] || []).filter(it => it.src !== 'ypt').forEach(it => {   // 추정: 그날 같은 과목 마지막 공부가 끝난 시각
      const sb = B.filter(b => b.subject === it.sub), b = (sb.length ? sb : B)[(sb.length ? sb : B).length - 1];
      put(b.e, it.sub || '기타', true); guess++;
    });
  }
  const n = real + guess; if (n < 5) return { n, real, guess };
  const rate = cnt.map((c, i) => study[i] >= 60 ? c / (study[i] / 60) : null);
  const top = cnt.indexOf(Math.max(...cnt)), okR = rate.map((r, i) => [r, i]).filter(([r, i]) => r != null && cnt[i] >= 2).sort((a, b) => b[0] - a[0]);
  const subTop = Object.entries(bySub).filter(([, a]) => a.reduce((x, y) => x + y, 0) >= 3).map(([s, a]) => [s, a.indexOf(Math.max(...a))]);
  return { n, real, guess, cnt, est, rate, top, best: okR[0] ? okR[0][1] : null, bestR: okR[0] ? okR[0][0] : null, subTop };
}
const bkLabel = i => `${ampm((i * 2 + DAY_START) % 24)}~${ampm((i * 2 + 2 + DAY_START) % 24)}`;
function doneTimeHtml(d) {
  const S = doneTimeStats(d);
  const head = '<div class="subhead" style="margin-top:14px">☑️ 할 일이 잘 끝나는 시간대 <small>최근 30일</small></div>';
  if (S.n < 5) return `<div class="dt">${head}<p class="insight" style="margin:0">할 일을 체크한 시각을 오늘부터 적어 둬요. 5개 넘게 쌓이면 어느 시간대에 할 일이 잘 끝나는지 보여 줘요.</p></div>`;
  const mx = Math.max(1, ...S.cnt), tot = S.cnt.reduce((a, b) => a + b, 0);
  const cols = S.cnt.map((c, i) => `<div class="dt-c${i === S.top ? ' dt-top' : ''}${i === S.best ? ' dt-best' : ''}" title="${bkLabel(i)} ${c}개"><b class="trk"><i class="${S.est[i] ? '' : 'real'}" style="height:${c / mx * 100}%"></i>${S.est[i] && S.est[i] < c ? `<i class="real" style="height:${(c - S.est[i]) / mx * 100}%"></i>` : ''}</b><small>${c || ''}</small></div>`).join('');
  const ticks = [0, 3, 6, 9].map(i => `<span style="left:${i / 12 * 100}%">${ampm((i * 2 + DAY_START) % 24)}</span>`).join('');
  const msg = [`할 일은 <b>${bkLabel(S.top)}</b>에 가장 많이 끝내요 (전체의 ${Math.round(S.cnt[S.top] / tot * 100)}%).`];
  if (S.best != null && S.best !== S.top) msg.push(`공부 1시간당 끝낸 할 일로 보면 <b>${bkLabel(S.best)}</b>가 가장 잘 돼요 (1시간에 ${Math.round(S.bestR * 10) / 10}개). 미루기 쉬운 할 일은 이때 넣어 보세요.`);
  else if (S.best != null) msg.push(`이때가 공부 1시간당 끝내는 할 일도 가장 많아요 (${Math.round(S.bestR * 10) / 10}개). 중요한 할 일은 이 시간에 두세요.`);
  const subs = S.subTop.slice(0, 4).map(([s, i]) => `<span><i class="dot" style="background:${subjectColor(s)}"></i>${esc(s)} ${ampm((i * 2 + DAY_START) % 24)}~</span>`).join('');
  return `<div class="dt">${head}
    <div class="dt-g">${cols}</div><div class="dt-ax">${ticks}</div>
    <div class="dt-leg"><span><i class="g"></i>가장 많이 끝낸 때</span><span><i class="b"></i>1시간당 가장 잘 끝낸 때</span></div>
    ${subs ? `<div class="dt-sub">과목별 가장 많이 끝낸 때 ${subs}</div>` : ''}
    <p class="insight" style="margin:6px 0 0">${msg.join(' ')}${S.guess ? ` <small class="dt-note">진한 막대 = 체크한 시각 기록 ${S.real}개, 옅은 막대 = 그날 그 과목 공부가 끝난 시각으로 추정 ${S.guess}개. 기록이 쌓일수록 정확해져요.</small>` : ''}</p></div>`;
}
function renderStats13(d) {
  try { logDoneTimes(d); } catch (e) { console.error(e); }
  try { const w = $('whenHour'); if (!w) return; let b = $('dtBody'); if (!b) { w.insertAdjacentHTML('beforeend', '<div id="dtBody"></div>'); b = $('dtBody'); } b.innerHTML = doneTimeHtml(d); } catch (e) { console.error(e); }
}
const _renderMore_s13 = renderMore;
renderMore = function (d) { _renderMore_s13(d); renderStats13(d); };
