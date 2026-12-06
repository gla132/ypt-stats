// 12차 통계: 한 번 앉은 길이 변화 · 평일·주말 비교
// ---- 8) 한 번 앉은 길이: 5분 안쪽으로 끊긴 기록은 한 번 앉은 걸로 이어 붙여서, 주마다 25분 이하 / 25~50분 / 50분 넘게 비율
function sitSessions(B) {
  const S = []; (B || []).slice().sort((a, b) => a.s - b.s).forEach(b => { const L = S[S.length - 1]; if (L && b.s - L.e <= 5) L.e = Math.max(L.e, b.e); else S.push({ s: b.s, e: b.e }); });
  return S.map(x => x.e - x.s).filter(m => m >= 3);
}
function sitWeeks(d) {
  const H = d.habits, end = d.period.end; if (!H) return [];
  const thisMon = addDays(end, -WD.indexOf(wdOf(end))), out = [];
  for (let w = 7; w >= 0; w--) {
    const mon = addDays(thisMon, -7 * w), o = { mon, n: 0, a: 0, b: 0, c: 0, sum: 0 };
    for (let i = 0; i < 7; i++) { const x = addDays(mon, i); if (x > end) break; sitSessions(H.blocksByDay[x]).forEach(m => { o.n++; o.sum += m; if (m <= 25) o.a++; else if (m <= 50) o.b++; else o.c++; }); }
    if (o.n) out.push(Object.assign(o, { avg: Math.round(o.sum / o.n), pc: Math.round(o.c / o.n * 100), pa: Math.round(o.a / o.n * 100) }));
  }
  return out;
}
function sitHtml(d) {
  const W = sitWeeks(d); if (!W.length) return '';
  const md = x => `${+x.slice(5, 7)}/${+x.slice(8)}`, last = W[W.length - 1], first = W[0];
  const seg = (v, n, cls) => v ? `<i class="${cls}" style="width:${v / n * 100}%">${v / n >= 0.14 ? Math.round(v / n * 100) + '%' : ''}</i>` : '';
  let msg;
  if (W.length < 2) msg = '2주 넘게 쌓이면 길게 앉는 비율이 늘어나는지 보여 줘요.';
  else { const dc = last.pc - first.pc;
    msg = dc >= 10 ? `${W.length}주 전보다 50분 넘게 앉는 비율이 <b class="up">${dc}%p 늘었어요</b>. 집중이 길어지고 있어요 👍`
      : dc <= -10 ? `${W.length}주 전보다 50분 넘게 앉는 비율이 <b class="down">${-dc}%p 줄었어요</b>. 첫 칸 하나만이라도 50분을 채워 보세요.`
      : last.pa >= 50 ? `절반 넘게 25분 안에 일어나요. 휴대폰을 멀리 두고 한 번에 ${Math.max(30, (d.habits.focusLen || 50) - 10)}분부터 늘려 보세요.`
      : '앉는 길이가 비슷하게 유지되고 있어요.'; }
  return `<div class="sit"><div class="subhead" style="margin-top:14px">🪑 한 번 앉은 길이 <small>5분 안쪽 끊김은 이어서 셈 · 주마다</small></div>
    <div class="sit-leg"><span><i class="sa"></i>25분 이하</span><span><i class="sb"></i>25~50분</span><span><i class="sc"></i>50분 넘게</span><span style="margin-left:auto">오른쪽 = 평균</span></div>
    ${W.map(w => `<div class="sit-row${w === last ? ' now' : ''}"><span class="sit-k">${w === last ? '이번 주' : md(w.mon) + '~'}</span><div class="sit-bar">${seg(w.a, w.n, 'sa')}${seg(w.b, w.n, 'sb')}${seg(w.c, w.n, 'sc')}</div><span class="sit-v"><b>${hm(w.avg)}</b></span></div>`).join('')}
    <p class="insight" style="margin:6px 0 0">${msg}</p></div>`;
}

// ---- 9) 평일·주말 비교 (최근 4주): 하루 공부시간 · 시작·끝 시각 · 과목 비율
function wkeStats(d) {
  const H = d.habits, end = d.period.end; if (!H) return null;
  const G = { wd: { days: 0, tot: 0, st: [], en: [], sub: {} }, we: { days: 0, tot: 0, st: [], en: [], sub: {} } };
  for (let k = 0; k < 28; k++) {
    const x = addDays(end, -k); if (x === end) continue;   // 오늘은 아직 안 끝나서 뺌
    const g = '토일'.includes(wdOf(x)) ? G.we : G.wd, m = (d.wide || {})[x] || 0, B = H.blocksByDay[x] || [];
    if (isRest(x) && !m) continue;   // 쉬는 날로 정하고 안 한 날은 빼고 비교
    g.days++; g.tot += m;
    if (B.length) { g.st.push(Math.min(...B.map(b => b.s))); g.en.push(Math.max(...B.map(b => b.e))); }
    Object.entries(H.byDay[x] || {}).forEach(([s, v]) => g.sub[s] = (g.sub[s] || 0) + v);
  }
  [G.wd, G.we].forEach(g => { g.avg = g.days ? Math.round(g.tot / g.days) : 0; g.s = median(g.st); g.e = median(g.en); g.ss = Object.values(g.sub).reduce((a, b) => a + b, 0); });
  return G.wd.days && G.we.days ? G : null;
}
function wkeHtml(d) {
  const G = wkeStats(d); if (!G) return '';
  const A = G.wd, B = G.we, subs = [...new Set([...Object.keys(A.sub), ...Object.keys(B.sub)])].sort((x, y) => (A.sub[y] || 0) + (B.sub[y] || 0) - (A.sub[x] || 0) - (B.sub[x] || 0));
  const stack = g => `<div class="wke-stack">${subs.map(s => g.sub[s] ? `<i style="width:${g.sub[s] / g.ss * 100}%;background:${subjectColor(s)}" title="${esc(s)} ${Math.round(g.sub[s] / g.ss * 100)}%"></i>` : '').join('')}</div>`;
  const tips = [];
  if (B.avg < A.avg * 0.7) tips.push(`주말엔 평일보다 하루 <b>${hm(A.avg - B.avg)}</b> 덜 해요.`);
  else if (B.avg > A.avg * 1.15) tips.push(`주말에 평일보다 <b>${hm(B.avg - A.avg)}</b> 더 해요. 주말이 큰 힘이에요 👍`);
  if (A.s != null && B.s != null && B.s - A.s >= 60) tips.push(`주말엔 <b>${hm(B.s - A.s)}</b> 늦게 시작해요. 주말 첫 칸을 ${tclock(Math.round((A.s + 60) / 10) * 10)}로 정해 두면 차이가 줄어요.`);
  const shift = subs.map(s => ({ s, d: Math.round(((B.sub[s] || 0) / (B.ss || 1) - (A.sub[s] || 0) / (A.ss || 1)) * 100) })).sort((x, y) => y.d - x.d);
  if (shift[0] && shift[0].d >= 10) tips.push(`주말엔 <b>${esc(shift[0].s)}</b> 비율이 ${shift[0].d}%p 커져요.`);
  if (!tips.length) tips.push('평일과 주말이 비슷하게 꾸준해요 👍');
  const row = (k, a, b) => `<tr><th>${k}</th><td>${a}</td><td>${b}</td></tr>`;
  return `<div class="wke"><div class="subhead" style="margin-top:14px">평일·주말 비교 <small>최근 4주 · 쉬는 날 빼고</small></div>
    <table class="mon-t"><thead><tr><th></th><th>평일 (${A.days}일)</th><th>주말 (${B.days}일)</th></tr></thead><tbody>
    ${row('하루 평균', `<b>${hm(A.avg)}</b>`, `<b>${hm(B.avg)}</b>`)}
    ${row('시작 시각', A.s != null ? tclock(A.s) : '-', B.s != null ? tclock(B.s) : '-')}
    ${row('끝 시각', A.e != null ? tclock(A.e) : '-', B.e != null ? tclock(B.e) : '-')}
    </tbody></table>
    <div class="wke-sub"><span>평일</span>${stack(A)}</div><div class="wke-sub"><span>주말</span>${stack(B)}</div>
    <div class="wke-leg">${subs.map(s => `<span><i class="dot" style="background:${subjectColor(s)}"></i>${esc(s)} ${Math.round((A.sub[s] || 0) / (A.ss || 1) * 100)}→${Math.round((B.sub[s] || 0) / (B.ss || 1) * 100)}%</span>`).join('')}</div>
    <p class="insight" style="margin:6px 0 0">${tips.join(' ')}</p></div>`;
}

function renderStats12(d) {
  try { const a = $('sitBody'); if (a) a.innerHTML = sitHtml(d); } catch (e) { console.error(e); }
  try { const b = $('wkeBody'); if (b) b.innerHTML = wkeHtml(d); } catch (e) { console.error(e); }
}
const _renderMore_s12 = renderMore;
renderMore = function (d) { _renderMore_s12(d); renderStats12(d); };
