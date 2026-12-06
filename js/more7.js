// 7차: 할 일 걸릴 시간 · 교재 끝나는 날 예상 · 다음 주 과목 목표 추천 · 백업 알림 · 할 일 빠른 추가 · 시간표 막대 끌기
Object.assign(BK_NAMES, { 'yp-test-log': '교재', 'yp-repeat': '반복 할 일', 'yp-rpt-done': '반복 할 일', 'yp-td-order': '할 일 순서', 'yp-cheer-goal': '응원', 'yp-subj-goals-next': '목표', 'yp-backup-at': '설정' });

// ---- 4) 할 일마다 걸릴 시간: 교재는 내 기록(그날 과목 시간 ÷ 그날 한 단원 수)으로, 나머지는 제목 속 시간이나 기본값
const UNIT_MIN = { Day: 30, Unit: 35, '강': 40, '개': 25, '쪽': 4, '장': 20, '회': 60, '문제': 6 };
let estMemo = { key: '', m: {} };
function bookUnitMin(d, b) {
  const key = d.period.end + '|' + d.today.minutes; if (estMemo.key !== key) estMemo = { key, m: {} };
  if (estMemo.m[b.id] != null) return estMemo.m[b.id].v;
  const H = d.habits, end = d.period.end, B = books(), per = {};
  (b.log || []).filter(l => l.n > 0 && l.date < end && l.date >= addDays(end, -30)).forEach(l => per[l.date] = 1);
  const S = Object.keys(per).map(day => {
    const sub = ((H && H.byDay[day]) || {})[b.sub] || 0;
    const n = B.filter(x => x.sub === b.sub).reduce((a, x) => a + (x.log || []).filter(l => l.date === day).reduce((s, l) => s + l.n, 0), 0);
    return sub && n ? sub / n : null;
  }).filter(v => v != null).sort((x, y) => x - y);
  const def = UNIT_MIN[b.unit] || 30;   // 과목 시간엔 다른 공부도 섞여 있어서 기본값의 1/3~2배 안으로
  const v = S.length >= 2 ? Math.round(Math.min(def * 2, Math.max(def / 3, S[Math.floor(S.length / 2)]))) : def;
  return (estMemo.m[b.id] = { v, mine: S.length >= 2 }).v;
}
const minsIn = t => { const h = String(t).match(/(\d+(?:\.\d+)?)\s*시간/), m = String(t).match(/(\d+)\s*분/); return h || m ? Math.round((h ? +h[1] * 60 : 0) + (m ? +m[1] : 0)) : null; };
function itemEst(d, it) {
  if (it.src === 'book') { const b = books().find(x => x.id === it.id); return b && it.n ? Math.round(bookUnitMin(d, b) * it.n / 5) * 5 : null; }
  if (it.src === 'test') return Math.min(40, Math.max(10, Math.round(((it.tb || 0) - (it.ta || 0) + 1) * 2 / 5) * 5));
  if (it.src === 'rev') { const m = String(it.title).match(/Day\s*(\d+)(?:~(\d+))?/i); return m ? Math.min(30, Math.max(10, ((+m[2] || +m[1]) - +m[1] + 1) * 8)) : 15; }
  if (it.src === 'ypt' && it.dur > 0) return it.dur;
  return minsIn(it.title) || 30;
}
// 남은 할 일 합계 vs 오늘 남은 목표
function tdEstLine(d, items) {
  const left = items.filter(x => !x.done && x.est), sum = left.reduce((a, x) => a + x.est, 0); if (!sum) return '';
  const end = d.period.end, g = dayGoal(d, end), rest = Math.max(0, g - d.today.minutes), diff = sum - rest;
  const tail = !g ? '' : !rest ? ' · 오늘 목표는 채웠어요 ✓' : Math.abs(diff) < 15 ? ` · 남은 목표 ${hm(rest)}과 딱 맞아요` : diff > 0 ? ` · 남은 목표 ${hm(rest)}보다 <b class="down">${hm(diff)} 많아요</b>` : ` · 남은 목표 ${hm(rest)}보다 적어서 <b>${hm(-diff)}쯤 더 넣어도 돼요</b>`;
  return `<div class="td-est">⏱ 남은 할 일 약 <b>${hm(sum)}</b>${tail}</div>`;
}

// ---- 5) 교재 끝나는 날 예상: 최근 7일 속도로
function bookForecast(d, b) {
  const end = d.period.end; if (b.done >= b.total) return null;
  const lastR = (b.rounds || []).slice(-1)[0];
  const from = [addDays(end, -6), b.start || '', lastR ? lastR.at : ''].sort().pop();
  const sd = studyDays(from, end); if (sd < 3) return null;   // 시작한 지 3일은 지나야 예상
  const n = (b.log || []).filter(l => l.date >= from && l.date <= end).reduce((a, l) => a + l.n, 0);
  if (!n) return { none: true };
  const rate = n / sd, need = Math.ceil((b.total - b.done) / rate);
  let x = end, c = isRest(end) || bkTodayN(b, end) ? 0 : 1; while (c < need && c < 800) { x = addDays(x, 1); if (!isRest(x)) c++; }
  const gap = b.due ? Math.round((Date.parse(x) - Date.parse(b.due)) / 86400e3) : 0;
  return { rate, at: x, gap, far: need >= 800 };
}
function bookForecastHtml(d, b) {
  const F = bookForecast(d, b); if (!F) return '';
  if (F.none) return '<div class="bk-sub bk-fc">📈 최근 7일 진도 기록이 없어요</div>';
  const r = F.rate >= 10 ? Math.round(F.rate) : Math.round(F.rate * 10) / 10;
  const vs = !b.due ? '' : F.gap > 0 ? ` <b class="down">(마감보다 ${F.gap}일 늦어요)</b>` : F.gap < 0 ? ` <b class="up">(마감보다 ${-F.gap}일 빨라요)</b>` : ' (마감일에 딱 맞아요)';
  return `<div class="bk-sub bk-fc">📈 최근 하루 ${r}${(UNITS[b.unit] || ['', b.unit])[1] || '개'} · 이 속도면 <b>${F.far ? '한참 뒤' : xMd(F.at)}</b>에 끝나요${F.far ? '' : vs}</div>`;
}

// ---- 6) 다음 주 과목 목표 추천: 일요일 오후 6시부터 이번 주 계획판에 (적용하면 월요일부터)
const r30 = (v, up) => Math.max(60, Math[up ? 'ceil' : 'round'](v / 30) * 30);
function nextWeekRec(d) {
  const sg = subjGoals(), w = d.week.subjects || {}, set = Object.keys(sg).filter(k => sg[k] > 0);
  if (set.length) return set.map(k => {
    const g = sg[k], a = w[k] || 0, r = a / g;
    const [nx, why] = r >= 1.1 ? [r30(g * 1.1, true), '넉넉히 채움 → 10% 올림'] : r >= 0.8 ? [g, '거의 채움 → 그대로'] : [r30(Math.max(a * 1.15, g * 0.85)), '많이 모자람 → 지킬 수 있게 조금 낮춤'];
    return { k, g, a, nx, why };
  });
  const G = goals().weekly, tot = Object.values(w).reduce((x, y) => x + y, 0);
  if (!G || !tot) return null;
  return Object.entries(w).filter(([, v]) => v >= 30).sort((x, y) => y[1] - x[1]).map(([k, a]) => ({ k, g: 0, a, nx: r30(G * a / tot), why: '이번 주 비율대로 주간 목표를 나눔' }));
}
function nextWeekApply(d) {
  const P = xGet('yp-subj-goals-next', null); if (!P || P.from > d.period.end) return;
  localStorage.setItem('yp-subj-goals', JSON.stringify(P.goals)); localStorage.removeItem('yp-subj-goals-next');
}
function nextWeekHtml(d) {
  const end = d.period.end; if (wdOf(end) !== '일' || nowMin5() < 13 * 60) return '';
  const R = nextWeekRec(d); if (!R || !R.length) return '';
  const P = xGet('yp-subj-goals-next', null), sum = R.reduce((a, x) => a + x.nx, 0);
  return `<div class="nw"><div class="nw-h">📅 다음 주 과목 목표 추천 <small>이번 주 결과 기준</small></div>
    ${R.map(x => `<div class="nw-r"><span><i class="dot" style="background:${subjectColor(x.k)}"></i>${esc(x.k)}</span><span class="nw-a">${x.g ? `${hm(x.a)} / ${hm(x.g)}` : hm(x.a)}</span><span class="nw-n">→ <b>${hm(x.nx)}</b></span><small>${x.why}</small></div>`).join('')}
    <div class="gb-text" style="margin-top:6px"><span>합계 ${hm(sum)}${goals().weekly ? ` · 주간 목표 ${hm(goals().weekly)}` : ''}</span></div>
    ${P ? `<div class="nw-ok">✓ 월요일부터 이 목표로 바뀌어요 <button class="btn ghost" id="nwCancel">취소</button></div>` : '<button class="btn primary" id="nwApply" style="margin-top:8px">다음 주에 적용</button>'}</div>`;
}
function bindNextWeek(d) {
  const a = $('nwApply'), c = $('nwCancel');
  if (a) a.onclick = () => { const R = nextWeekRec(d), G = {}; R.forEach(x => G[x.k] = x.nx); xSet('yp-subj-goals-next', { from: addDays(d.period.end, 1), goals: G }); renderWeekPlan(d); };
  if (c) c.onclick = () => { localStorage.removeItem('yp-subj-goals-next'); renderWeekPlan(d); };
}

// ---- 8) 백업 잊지 않게: 마지막 백업 7일 뒤(또는 한 번도 안 했으면) 홈·설정에 한 줄
const daysBetween = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86400e3);
function backupState(d) {
  const end = d.period.end, at = localStorage.getItem('yp-backup-at');
  const has = books().length || Object.keys(myPlan()).length || Object.keys(ttSaved()).length || repeats().length || testLog().length;
  return { at, ago: at ? daysBetween(at, end) : null, due: !!has && (!at || daysBetween(at, end) >= 7) && (localStorage.getItem('yp-backup-snooze') || '') <= end };
}
function backupNag(d) {
  document.querySelectorAll('.hc-bk').forEach(x => x.remove());
  const S = backupState(d); if (!S.due) return;
  const html = `<div class="hc-row hc-bk"><span class="hc-k">💾 백업</span><a href="#settings">${S.at ? `마지막 백업 ${S.ago}일 전` : '아직 백업한 적이 없어요'} · <b>지금 하기</b></a><button class="btn ghost" data-bksnooze>나중에</button></div>`;
  const home = $('homeCard'), box = home && !home.hidden ? $('homeBody') : document.querySelector('#nightCard .night-x');
  if (!box) return;
  box.insertAdjacentHTML('beforeend', html);
  box.querySelector('[data-bksnooze]').onclick = () => { localStorage.setItem('yp-backup-snooze', addDays(d.period.end, 3)); backupNag(d); };
}
function markBackup() { if (data) localStorage.setItem('yp-backup-at', data.period.end); localStorage.removeItem('yp-backup-snooze'); }
function settingsMore7() {
  const out = $('bkOut'); if (!out || !data) return;
  const S = backupState(data), row = out.closest('.set-row'), dd = row && row.querySelector('.d'); if (!dd) return;
  dd.insertAdjacentHTML('beforeend', `<div class="bk-last${S.due ? ' warn' : ''}">${S.at ? `마지막 백업 ${xMd(S.at)} (${S.ago ? S.ago + '일 전' : '오늘'})` : '아직 백업한 적이 없어요'}${S.due ? ' · 홈 화면 앱을 지우면 기록이 사라지니 저장해 두세요' : ''}</div>`);
}

// ---- 9) 할 일 빠른 추가: "문법 Unit 3"처럼 쓰면 과목을 골라 그날 계획에 담기
function guessSub(d, t) {
  const subs = subjList(d); if (!t) return null;
  const direct = subs.find(k => t.includes(k)); if (direct) return direct;
  const words = b => b.name.split(/\s+/).filter(w => w.length >= 2 && !/^\d+$/.test(w));
  const sc = books().map(b => [b, words(b).filter(w => t.toLowerCase().includes(w.toLowerCase())).length]).filter(x => x[1]).sort((x, y) => y[1] - x[1]);
  if (sc.length && (sc.length === 1 || sc[0][1] > sc[1][1] || sc[0][0].sub === sc[1][0].sub)) return sc[0][0].sub;
  const KW = [[/day\s*\d|voca|보카|어휘|숙어|동의어/i, '단어'], [/unit|grammar|가정법|부정사|관계사|분사|시제|도치/i, '문법'], [/code|구문|지문|reading|장문|빈칸|순서/i, '독해'], [/미분|적분|행렬|급수|극한|선형|확률|벡터/i, '수학']];
  const m = KW.find(([re]) => re.test(t)); return m && subs.includes(m[1]) ? m[1] : null;
}
let qaSub = null, qaPick = false;
function renderQuickAdd(d) {
  const box = $('qaRow'); if (!box) return;
  if (planRange === 7) { box.innerHTML = ''; box.dataset.r = ''; return; }
  const day = addDays(d.period.end, planRange), cur = $('qaIn') ? $('qaIn').value : '';
  if (document.activeElement && document.activeElement.id === 'qaIn' && box.dataset.r === String(planRange)) return;   // 쓰는 중엔 다시 그리지 않음
  box.dataset.r = String(planRange);
  box.innerHTML = `<input id="qaIn" type="text" enterkeyhint="done" placeholder="${['오늘', '내일', '모레'][planRange]} 할 일 추가 (예: 문법 Unit 3)" aria-label="할 일 빠른 추가">
    <button class="qa-sub" id="qaSub" aria-label="과목 바꾸기"></button><button class="btn" id="qaAdd">담기</button>`;
  const inp = $('qaIn'), sb = $('qaSub'); inp.value = cur;
  const paint = () => { const s = qaPick ? qaSub : guessSub(d, inp.value.trim()); if (!qaPick) qaSub = s; sb.innerHTML = s ? `<i class="dot" style="background:${subjectColor(s)}"></i>${esc(s)}` : '과목'; sb.classList.toggle('none', !s); };
  paint();
  inp.oninput = () => { if (!inp.value.trim()) qaPick = false; paint(); };
  sb.onclick = () => { const L = subjList(d), i = L.indexOf(qaSub); qaSub = L[(i + 1) % L.length]; qaPick = true; paint(); };
  const add = () => {
    const t = inp.value.trim(); if (!t) { inp.focus(); return; }
    const p = myPlan(); p[day] = p[day] || [];
    if (!p[day].some(x => x.title === t)) p[day].push({ title: t.slice(0, 60), subject: qaSub || '', done: false });
    savePlan(p); inp.value = ''; qaPick = false; qaSub = null;
    inp.blur(); if (data) render(data);
  };
  $('qaAdd').onclick = add;
  inp.onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); add(); } };
}

// ---- 10) 내 시간표 막대 끌기: 가운데를 끌면 옮기고, 양 끝을 끌면 늘이고 줄임 (10분 단위)
function bindTtDrag(d, day, rows, lo, hi) {
  const strip = document.querySelector('#myTtStrip .tt-strip.plan > div'); if (!strip) return;
  strip.querySelectorAll('i[data-i]').forEach(el => el.addEventListener('pointerdown', e => {
    e.preventDefault();
    const i = +el.dataset.i, r = rows[i], W = strip.getBoundingClientRect().width, per = (hi - lo) / W;
    const rc = el.getBoundingClientRect(), edge = Math.min(14, rc.width / 3), x0 = e.clientX;
    const mode = e.clientX - rc.left < edge ? 's' : rc.right - e.clientX < edge ? 'e' : 'm';
    let s = r.s, en = r.e;
    el.setPointerCapture(e.pointerId); el.classList.add('drag');
    const tip = document.createElement('div'); tip.className = 'tt-tip'; strip.appendChild(tip);
    const show = () => { el.style.left = ((s - lo) / (hi - lo) * 100) + '%'; el.style.width = ((en - s) / (hi - lo) * 100) + '%'; tip.textContent = `${tclock(s)}~${tclock(en)}`; tip.style.left = ((s + en) / 2 - lo) / (hi - lo) * 100 + '%'; };
    show();
    const mv = ev => {
      const dm = Math.round((ev.clientX - x0) * per / 10) * 10;
      if (mode === 'm') { const L = r.e - r.s; s = Math.min(1440 - L, Math.max(0, r.s + dm)); en = s + L; }
      else if (mode === 's') s = Math.min(en - 20, Math.max(0, r.s + dm));
      else en = Math.max(s + 20, Math.min(1440, r.e + dm));
      show();
    };
    const up = () => {
      el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up);
      tip.remove(); el.classList.remove('drag');
      if (s !== r.s || en !== r.e) { const L = rows.map(x => Object.assign({}, x)); L[i].s = s; L[i].e = en; saveTt(day, L); }
      renderMyTt(d); renderExec(d);
    };
    el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  }));
}

function renderMore7(d) {
  try { backupNag(d); } catch (e) { console.error(e); }
}
