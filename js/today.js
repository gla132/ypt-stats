// 4차: 오늘 할 일 한 목록 · 홈 '오늘 한눈에' · 컨디션 · 시험 시간 적응 · 하루 목표 레벨업 · 백업 · 앱 아이콘 숫자 · 그룹 순위 추이
const nowMin5 = () => Math.floor(((Date.now() + 9 * 3600e3) % 86400e3) / 60e3 - DAY_START * 60 + 1440) % 1440;   // 오전 5시부터 몇 분
const clk5 = c => ((c - DAY_START * 60) % 1440 + 1440) % 1440;   // 시계 분(540 = 9:00) → 오전 5시 기준 분

function renderMore(d) {
  renderTodayList(d);
  renderHomeCard(d);
  renderMood(d);
  renderExam(d);
  renderGoalLevel(d);
  if (typeof renderMore6 === 'function') renderMore6(d);
  if (typeof renderMore7 === 'function') renderMore7(d);
  if (typeof renderMore8 === 'function') renderMore8(d);
  if (typeof renderMore9 === 'function') renderMore9(d);
  if (typeof applyHidden === 'function') applyHidden();
}

// ---- 2) 오늘 할 일: 내 계획 + 복습 + 교재 진도 + 열품타 할 일
const SRC = { plan: '내 계획', book: '진도', test: '테스트', rev: '복습', ypt: '열품타', rpt: '반복' };
function todayItems(d) {
  const end = d.period.end, out = [];
  (myPlan()[end] || []).forEach((x, i) => out.push({ src: 'plan', key: 'p:' + i, i, title: x.title, sub: x.subject || '', done: !!x.done, mv: x.mv || 0, mvOk: !!x.mvOk }));
  books().forEach(b => {
    const P = bookPace(d, b);
    if (!P.per || (b.done >= b.total && !P.todayN) || (isRest(end) && !P.todayN)) return;
    const done = P.todayN >= P.per || b.done >= b.total, n = Math.max(0, P.per - P.todayN);
    const title = done ? `${b.name} 오늘 ${unitN(b.unit, P.todayN)}` : `${b.name} ${bkSpan(b, b.done + 1, Math.min(b.total, b.done + n))}`;
    const late = !done && typeof bookBehind === 'function' ? bookBehind(d, b) : null;
    out.push({ src: 'book', key: 'b:' + b.id, id: b.id, n, title, sub: b.sub, done, note: late ? `${late.lag}일 밀림` : '' });
    const t = b.done < b.total || P.todayN ? bookTestToday(d, b) : null, TD = xGet('yp-test-done', {});
    const tItem = (key, tk, a, z, extra) => { const v = TD[tk], rng = bkRange(b, a, z); return Object.assign({ src: 'test', key, tk, bid: b.id, ta: a, tb: z, round: b.round || 1, rng, title: `${b.name} ${rng} 테스트`, sub: b.sub, done: !!v }, extra(v)); };
    if (t && !isRest(end)) out.push(tItem('t:' + b.id, `${b.id}|${end}`, t.a, t.b, v => ({ note: v > 1 ? `${v}%` : t.why.split(' · ')[1] })));
    const re = typeof retestFor === 'function' && !isRest(end) ? retestFor(d, b) : null;
    if (re) out.push(tItem('rt:' + b.id, `${b.id}|${end}|re`, re.a, re.b, v => ({ re: true, title: `${b.name} ${bkRange(b, re.a, re.b)} 다시 테스트`, note: v > 1 ? `${v}%` : `지난번 ${re.p}%` })));
  });
  if (typeof repeatItems === 'function') out.push(...repeatItems(d));
  reviewsDue(d, end, true).forEach(r => out.push({ src: 'rev', key: 'r:' + r.key, rk: r.key, title: `${r.label} 복습`, sub: r.sub, done: r.done, note: `${r.step}번째${r.late ? ` · ${r.late}일 밀림` : ''}` }));
  ((d.todos && d.todos.items) || []).filter(x => String(x.date || '').slice(0, 10) === end)
    .forEach((x, i) => out.push({ src: 'ypt', key: 'y:' + i, title: x.title || '', sub: x.subject || '', done: isDoneTodo(x), dur: x.duration || 0 }));
  if (typeof itemEst === 'function') out.forEach(x => { if (!x.done) x.est = typeof estOf === 'function' ? estOf(d, x) : typeof estAdj === 'function' ? estAdj(d, x, itemEst(d, x)) : itemEst(d, x); });   // estOf = merge9.js 한 계산
  const ord = { rev: 0, book: 1, test: 2, rpt: 3, plan: 4, ypt: 5 };
  const O = typeof tdOrder === 'function' ? tdOrder(end) : [], oi = k => { const i = O.indexOf(k); return i < 0 ? 1e3 : i; };   // 직접 바꾼 순서가 먼저
  return out.map((x, i) => [x, i]).sort(([a, ia], [b, ib]) => a.done - b.done || (O.length ? oi(a.key) - oi(b.key) : 0) || ord[a.src] - ord[b.src] || ia - ib).map(x => x[0]);
}
function toggleToday(d, it, on, p) {
  const end = d.period.end;
  if (it.src === 'plan') { const p = myPlan(); if (p[end] && p[end][it.i]) { p[end][it.i].done = on; savePlan(p); } }
  else if (it.src === 'book') { if (on) bookAdd(it.id, it.n, end); else bookUndo(it.id, end); }
  else if (it.src === 'test') { if (on) testSave(d, it, p); else testUndo(d, it); }
  else if (it.src === 'rpt') repeatToggle(d, it, on);
  else if (it.src === 'rev') {
    const D = xGet('yp-rev-done', {});
    it.rk.split(',').forEach(k => { if (on) D[k] = D[k] || end; else if (D[k] === end) delete D[k]; });
    xSet('yp-rev-done', D);
  }
  if (data) render(data);
}
function itemRow(it, del) {
  return `<label class="ti-row${it.done ? ' done' : ''}"><input type="checkbox" data-tk="${esc(it.key)}" ${it.done ? 'checked' : ''} ${it.src === 'ypt' ? 'disabled' : ''}>
    <span class="t"><i class="dot" style="background:${subjectColor(it.sub || '기타')}"></i> ${esc(it.title)}${it.est || (!it.done && it.mv >= 2) ? `<small class="est">${it.est ? `⏱ 약 ${hm(it.est)}` : ''}${!it.done && it.mv >= 2 ? `${it.est ? ' · ' : ''}<span class="mvn">⏭ ${it.mv}번 미룸</span>` : ''}</small>` : ''}</span>
    <span class="src s-${it.src}">${SRC[it.src]}${it.note ? ' · ' + it.note : ''}</span>${del && typeof movable === 'function' && movable(it) ? `<button class="q tmv" data-tmv="${esc(it.key)}" aria-label="내일로 미루기">내일로</button>` : ''}${del && it.src === 'plan' ? `<button class="q" data-tdel="${it.i}" aria-label="빼기">✕</button>` : ''}</label>${it.src === 'test' && !it.done && scoreAsk === it.key ? scoreAskHtml(it) : ''}`;
}
function bindItems(box, d, items) {
  box.querySelectorAll('[data-tk]').forEach(c => c.onchange = () => {
    const it = items.find(x => x.key === c.dataset.tk); if (!it) return;
    if (it.src === 'test' && c.checked) { scoreAsk = scoreAsk === it.key ? null : it.key; c.checked = false; if (data) render(data); return; }   // 테스트는 점수부터 물어봄
    toggleToday(d, it, c.checked);
  });
  bindScoreAsk(box, d, items);
  box.querySelectorAll('[data-tdel]').forEach(b => b.onclick = e => {
    e.preventDefault(); const p = myPlan(), end = d.period.end; if (!p[end]) return;
    p[end].splice(+b.dataset.tdel, 1); if (!p[end].length) delete p[end]; savePlan(p); if (data) render(data);
  });
}
let todayMoreOpen = false;
function renderTodayList(d) {
  const box = $('todayBody'), items = todayItems(d), end = d.period.end;
  const left = items.filter(x => !x.done).length, done = items.length - left;
  updateBadge(left);
  if (!box) return;
  const nx = [1, 2].map(i => reviewsDue(d, addDays(end, i)).length);
  let S = null; try { S = buildSuggestions(d); } catch {}
  const have = new Set(items.map(x => x.title));
  const sugg = S ? S.out[end].filter(x => x.kind !== 'rep' && x.why !== '진도표' && !have.has(x.title)) : [];
  box.innerHTML = (items.length ? `<div class="gb-text" style="margin-bottom:4px"><span>${done}/${items.length} 완료</span><span>${isRest(end) ? '🌿 쉬는 날' : ''}</span></div>
      <div class="gb-track" style="margin-bottom:6px"><i class="${!left ? 'done' : ''}" style="width:${items.length ? done / items.length * 100 : 0}%"></i></div>${typeof tdEstLine === 'function' ? tdEstLine(d, items) : ''}${typeof mvWarnHtml === 'function' ? mvWarnHtml(d, items) : ''}` + items.map(it => itemRow(it, true)).join('') + (typeof estCmpHtml === 'function' ? estCmpHtml(d) : '')
    : `<div class="empty">${isRest(end) ? '🌿 쉬는 날이에요. 오늘 할 일이 없어요.' : '오늘 할 일이 아직 없어요. 아래 "더 넣기"에서 골라 담아 보세요.'}</div>`) +
    `<div class="gb-text" style="margin-top:8px"><span>복습 예정: 내일 ${nx[0]}개 · 모레 ${nx[1]}개</span></div>
    <div class="td-btns">${typeof moveAllHtml === 'function' ? moveAllHtml(d, items) : ''}<button class="btn" id="tdCopy">📋 복사</button><button class="btn" id="tdRpt">${repeatOpen ? '닫기' : `🔁 반복 할 일${repeats().length ? ` ${repeats().length}개` : ''}`}</button><button class="btn" id="tdMore">${todayMoreOpen ? '닫기' : `＋ 더 넣기 (제안 ${sugg.length}개)`}</button></div>
    ${repeatPanelHtml(d)}
    <div id="tdSugg" ${todayMoreOpen ? '' : 'hidden'}>${sugg.map(sg => `<div class="sug"><span class="pri p${sg.pri}">${PRI[sg.pri]}</span><span><i class="dot" style="background:${subjectColor(sg.subject || '기타')};margin-right:5px"></i>${esc(sg.title)}</span>
      <span class="why ${sg.kind}">${esc(sg.why)}</span><button data-add="${esc(sg.title)}" data-s="${esc(sg.subject || '')}" aria-label="오늘 할 일에 담기">＋</button></div>`).join('') || '<div class="empty">더 제안할 게 없어요.</div>'}</div>`;
  bindItems(box, d, items);
  if (typeof bindTdDrag === 'function') bindTdDrag(box, d);
  if (typeof bindMove === 'function') bindMove(box, d, items);
  if (typeof bindMvWarn === 'function') bindMvWarn(box, d);
  if (typeof estLog === 'function') try { estLog(d, items); } catch (e) { console.error(e); }
  const ec = box.querySelector('.est-cmp'); if (ec) ec.ontoggle = () => { estOpen = ec.open; };
  $('tdCopy').onclick = () => tdCopy(d, $('tdCopy'));
  $('tdMore').onclick = () => { todayMoreOpen = !todayMoreOpen; renderTodayList(d); };
  $('tdRpt').onclick = () => { repeatOpen = !repeatOpen; renderTodayList(d); };
  bindRepeat(d);
  box.querySelectorAll('[data-add]').forEach(b => b.onclick = () => {
    const p = myPlan(); p[end] = p[end] || [];
    if (!p[end].some(x => x.title === b.dataset.add)) p[end].push({ title: b.dataset.add, subject: b.dataset.s, done: false });
    savePlan(p); if (data) render(data);
  });
  setTLDR('todayBody', items.length ? (left ? `오늘 할 일 ${left}개 남았어요.` : '오늘 할 일을 다 했어요 ✓') : '');
}

// ---- 1) 홈 '오늘 한눈에': 다음 교시 · 할 일 · 도전과제 · 라이벌 · 컨디션 · 응원
function nextClass(d) {
  const end = d.period.end, now = nowMin5();
  const mine = (ttSaved()[end] || []).slice().sort((a, b) => a.s - b.s);
  let rows = mine.map(r => ({ s: r.s, e: r.e, sub: r.sub })), from = '내 시간표';
  if (!rows.length) { const T = (() => { try { return buildTimetable(d, 0); } catch { return null; } })(); rows = T ? T.rows.filter(r => !r.rest) : []; from = '추천 시간표'; }
  const r = rows.find(x => x.e > now), TD = r && typeof ttTodoMap === 'function' ? ttTodoMap(d, rows) : [];
  return r ? { r, now: r.s <= now, from, todo: TD[rows.indexOf(r)] } : null;
}
function renderHomeCard(d) {
  const box = $('homeBody'); if (!box) return;
  if (typeof nightMerge === 'function' && nightMerge(d)) return;   // 밤에는 '하루 마무리' 한 카드로
  const end = d.period.end, items = todayItems(d), left = items.filter(x => !x.done);
  $('homeNow').textContent = `${tclock(nowMin5())} 기준`;
  const N = nextClass(d);
  const nextTxt = isRest(end) ? '🌿 오늘은 쉬는 날이에요' : N ? `${N.now ? '지금' : tclock(N.r.s)} · <b>${esc(N.r.sub)}</b> ${hm(N.r.e - Math.max(N.r.s, N.now ? nowMin5() : N.r.s))}${N.now ? ` (${tclock(N.r.e)}까지)` : ''}${N.todo ? `<span class="hc-todo">→ ${esc(N.todo)}</span>` : ''}` : '오늘 남은 교시가 없어요';
  const chRow = c => { const r = Math.min(1, c.cur / c.goal); return `<div class="hc-ch"><div class="hc-ch-t"><span>${esc(c.k)}</span><span>${Math.round(r * 100)}%</span></div><div class="ch-track"><i style="width:${Math.max(r * 100, r > 0 ? 3 : 0)}%"></i></div></div>`; };
  const C = (() => { try { return challengesFor(d); } catch { return {}; } })();
  const ch = Object.values(C).filter(c => c.goal && c.cur < c.goal).sort((a, b) => b.cur / b.goal - a.cur / a.goal).slice(0, 2);
  const st = (() => { try { return streaksFor(d)[0]; } catch { return null; } })();
  const cheer = (() => { try { return cheerPick(d).text; } catch { return ''; } })();
  box.innerHTML = `<a class="hc-row" href="#timetable"><span class="hc-k">⏭ 다음 교시${N && !isRest(end) ? `<small>${N.from}</small>` : ''}</span><span>${nextTxt}</span><span class="hc-go">›</span></a>
    <div class="hc-sec"><a class="hc-row" href="#todo"><span class="hc-k">✅ 오늘 할 일</span><span>${items.length ? `<b>${left.length}개</b> 남음 · ${items.length - left.length}/${items.length}` : '아직 없어요'}</span><span class="hc-go">›</span></a>
      <div id="hcTodo">${left.slice(0, 3).map(it => itemRow(it, false)).join('')}</div></div>
    ${ch.length ? `<div class="hc-sec"><a class="hc-row" href="#goals"><span class="hc-k">🏁 도전과제</span><span>${Object.values(C).filter(c => c.cur >= c.goal).length}/${Object.keys(C).length} 달성</span><span class="hc-go">›</span></a>${ch.map(chRow).join('')}</div>` : ''}
    <a class="hc-row" href="#rank"><span class="hc-k">🔥 흐름</span><span><span id="hcRival" class="hc-rv">${rivalLine()}</span>${st && st.cur ? `<span class="hc-st">${esc(st.sub)} ${st.cur}일 연속</span>` : ''}</span><span class="hc-go">›</span></a>
    <div class="hc-row hc-mood"><span class="hc-k">오늘 컨디션</span>${moodButtons(end)}</div>
    ${cheer ? `<a class="hc-cheer" href="#cheer">“${esc(cheer)}”</a>` : ''}`;
  bindItems($('hcTodo'), d, items);
  bindMood(box, end);
}

// ---- 9) 컨디션 한 줄
const MOODS = [[1, '😫', '힘듦'], [2, '😕', '별로'], [3, '😐', '보통'], [4, '🙂', '좋음'], [5, '😄', '최고']];
const moods = () => xGet('yp-mood', {});
function moodButtons(day) {
  const m = (moods()[day] || {}).m;
  return `<span class="mood" data-day="${day}">${MOODS.map(([v, e, t]) => `<button data-m="${v}" class="${m === v ? 'on' : ''}" aria-label="컨디션 ${t}">${e}</button>`).join('')}</span>`;
}
function bindMood(box, day) {
  box.querySelectorAll('.mood button').forEach(b => b.onclick = e => {
    e.preventDefault();
    const M = moods(), cur = M[day] || {}; cur.m = cur.m === +b.dataset.m ? undefined : +b.dataset.m;
    if (cur.m || cur.note) M[day] = cur; else delete M[day];
    xSet('yp-mood', M); if (data) render(data);
  });
}
function moodNight(d, box) {
  const day = d.period.end, cur = moods()[day] || {};
  box.insertAdjacentHTML('beforeend', `<h3 style="margin-top:12px">오늘 컨디션</h3><div class="hc-mood" style="display:flex;align-items:center;gap:8px">${moodButtons(day)}</div>
    <input type="text" class="mood-note" id="moodNote" maxlength="60" placeholder="한 줄 메모 (예: 잠을 못 자서 집중이 안 됨)" value="${esc(cur.note || '')}">`);
  bindMood(box, day);
  $('moodNote').onchange = e => { const M = moods(), c = M[day] || {}; c.note = e.target.value.trim().slice(0, 60); if (c.m || c.note) M[day] = c; else delete M[day]; xSet('yp-mood', M); };
}
function renderMood(d) {
  const box = $('moodBody'); if (!box) return;
  const M = moods(), end = d.period.end;
  const rec = Object.entries(M).filter(([day, v]) => v.m && day < end && (d.wide || {})[day] != null);
  const notes = Object.entries(M).filter(([, v]) => v.note).sort((a, b) => b[0].localeCompare(a[0])).slice(0, 5);
  if (rec.length < 3) {
    box.innerHTML = `<div class="empty">컨디션을 ${3 - rec.length}일 더 기록하면 공부량과 비교해 보여 줘요.<br>홈 '오늘 한눈에'나 밤 '하루 마무리'에서 고를 수 있어요.</div>`;
    setTLDR('moodBody', ''); return;
  }
  const by = {}; rec.forEach(([day, v]) => (by[v.m] = by[v.m] || []).push(d.wide[day] || 0));
  const avg = k => by[k] ? Math.round(by[k].reduce((a, b) => a + b, 0) / by[k].length) : 0;
  const grp = ks => { const L = ks.flatMap(k => by[k] || []); return L.length ? Math.round(L.reduce((a, b) => a + b, 0) / L.length) : null; };
  const good = grp([4, 5]), bad = grp([1, 2]);
  box.innerHTML = `<div class="chartwrap" id="moodWrap"><div class="tip" id="moodTip"></div></div>
    <p class="insight">${good != null && bad != null ? `컨디션 좋은 날(🙂😄)은 평균 <b>${hm(good)}</b>, 안 좋은 날(😫😕)은 <b>${hm(bad)}</b> 공부했어요.${good > bad ? ` 차이가 ${hm(good - bad)}이에요. 잠과 식사를 챙기는 것도 공부예요.` : ' 컨디션이 안 좋은 날에도 잘 버티고 있어요.'}` : `${rec.length}일 기록했어요. 좋은 날과 안 좋은 날이 모두 쌓이면 비교해 드려요.`}</p>
    ${notes.length ? `<div class="subhead">최근 메모</div>${notes.map(([day, v]) => `<div class="mood-n"><span>${xMd(day)} ${v.m ? MOODS[v.m - 1][1] : ''}</span><span>${esc(v.note)}</span></div>`).join('')}` : ''}`;
  barChart($('moodWrap'), $('moodTip'), MOODS.map(([k, e, t]) => ({ v: avg(k), tick: e, dim: !by[k], tip: `${e} ${t} (${(by[k] || []).length}일) 평균 <b>${hm(avg(k))}</b>` })), { h: 180, label: '컨디션별 평균 공부시간', thead: ['컨디션', '평균 공부시간'] });
  setTLDR('moodBody', good != null && bad != null ? `컨디션 좋은 날 ${hm(good)} · 안 좋은 날 ${hm(bad)}` : '');
}

// ---- 6) 시험 시간 적응
function examStartFor(d) {
  if (!SET.examMode || !d.habits || d.habits.startMed == null) return null;
  const es = clk5(SET.examAt || 540), weeks = Math.max(0, Math.floor((Date.parse(d.period.end) - Date.parse(SET.examModeAt || d.period.end)) / 604800e3));
  return Math.max(es - 30, Math.round((d.habits.startMed - 30 * (weeks + 1)) / 10) * 10);
}
function renderExam(d) {
  const box = $('examBody'); if (!box) return;
  const H = d.habits; if (!H) { box.innerHTML = '<div class="empty">기록이 더 쌓이면 보여 줘요.</div>'; return; }
  const es = clk5(SET.examAt || 540), len = SET.examLen || 120, ee = es + len;
  const days = Object.keys(H.blocksByDay).filter(x => x < d.period.end).sort().slice(-30);
  const ov = days.map(day => (H.blocksByDay[day] || []).reduce((a, b) => a + Math.max(0, Math.min(b.e, ee) - Math.max(b.s, es)), 0));
  const studied = days.filter(day => (H.blocksByDay[day] || []).length).length || 1;
  const hit = ov.filter(v => v >= 30).length, avg = Math.round(ov.reduce((a, b) => a + b, 0) / studied);
  const sm = H.startMed, gap = sm != null ? sm - (es - 30) : 0, weeks = Math.max(0, Math.ceil(gap / 30));
  const dd = (d.ddays || [])[0], wake = clk5(SET.wake * 60) + 30, target = examStartFor(d);
  let msg;
  if (sm == null) msg = '';
  else if (gap <= 0) msg = '이미 시험 30분 전부터 공부를 시작하고 있어요 👍 이 습관을 시험 날까지 지켜요.';
  else msg = `평소엔 <b>${tclock(sm)}</b>에 시작해요. 시험 30분 전(${tclock(es - 30)})까지 매주 30분씩 당기면 <b>${weeks}주</b> 걸려요.` +
    (dd ? (dd.left > weeks * 7 + 28 ? ` 시험이 ${dd.left}일 남아서, 늦어도 시험 ${weeks * 7 + 14}일 전에는 시작해요. 미리 켜 두면 더 여유 있어요.` : ` 시험이 ${dd.left}일 남았어요. 지금 켜는 걸 추천해요.`) : '');
  const tOpts = []; for (let m = 480; m <= 840; m += 30) tOpts.push(m);
  box.innerHTML = `<div class="mini-tiles">
      <div><div class="k">시험 시간 공부 (하루 평균)</div><div class="v">${hm(avg)}</div><div class="s">${tclock(es)}~${tclock(ee)}</div></div>
      <div><div class="k">그 시간에 30분 넘게 한 날</div><div class="v">${hit}일</div><div class="s">최근 ${days.length}일 중</div></div></div>
    <p class="insight">${msg}</p>
    ${SET.examMode && target != null ? `<div class="step"><span>이번 주 추천 시간표는 <b>${tclock(Math.max(wake, target))}</b>에 시작해요.${target < wake ? ` 기상 시각(${ampm(SET.wake)}) 때문에 더 일찍은 못 넣어요. <a href="#settings">설정</a>에서 바꿀 수 있어요.` : ''}</span></div>` : ''}
    <div class="set-row"><span>시험 시작</span><span style="display:flex;gap:6px"><select id="exAt">${tOpts.map(m => `<option value="${m}" ${m === (SET.examAt || 540) ? 'selected' : ''}>${tclock(clk5(m))}</option>`).join('')}</select>
      <select id="exLen">${[60, 90, 120, 150, 180].map(v => `<option value="${v}" ${v === len ? 'selected' : ''}>${hm(v)}</option>`).join('')}</select></span></div>
    <label class="set-row" style="border:0;padding-bottom:0"><span>추천 시간표를 시험 시간에 맞춰 당기기<div class="d">켜면 매주 30분씩 일찍 시작하는 시간표를 추천해요</div></span>
      <input type="checkbox" class="sw" id="exMode" ${SET.examMode ? 'checked' : ''} aria-label="시험 시간 적응 켜기"></label>`;
  $('exAt').onchange = e => { saveSet({ examAt: +e.target.value }); if (data) render(data); };
  $('exLen').onchange = e => { saveSet({ examLen: +e.target.value }); if (data) render(data); };
  $('exMode').onchange = e => { saveSet({ examMode: e.target.checked, examModeAt: e.target.checked ? d.period.end : '' }); if (data) render(data); };
  setTLDR('examBody', gap <= 0 ? '시험 시간에 맞춰 공부하고 있어요.' : `시험 시간(${tclock(es)})에 30분 넘게 공부한 날은 ${days.length}일 중 ${hit}일이에요.`);
}

// ---- 7) 하루 목표 레벨업: 3주 연속 주 5일 이상 채우면 +30분, 2주 연속 거의 못 채우면 -30분
function goalLevelFor(d) {
  const g = goals().daily, weeks = [3, 2, 1].map(k => {
    const ws = addDays(d.week.start, -7 * k), L = [...Array(7)].map((_, i) => addDays(ws, i)).filter(x => !isRest(x));
    const need = Math.min(5, L.length), hit = L.filter(x => (d.wide[x] || 0) >= dayGoal(d, x) && dayGoal(d, x)).length;
    return { ws, hit, n: L.length, need };
  });
  const up = weeks.every(w => w.hit >= w.need), down = weeks.slice(1).every(w => w.hit <= 1);
  const cool = SET.goalAskAt && Date.parse(d.period.end) - Date.parse(SET.goalAskAt) < 7 * 86400e3;
  let run = 0; for (let i = weeks.length - 1; i >= 0 && weeks[i].hit >= weeks[i].need; i--) run++;
  return { g, weeks, up: up && !cool, down: !up && down && g > 60 && !cool, run };
}
function renderGoalLevel(d) {
  const box = $('goalBody'); if (!box) return;
  const G = goalLevelFor(d), log = (SET.goalLog || []).slice(-1)[0];
  const to = G.up ? G.g + 30 : G.down ? Math.max(60, G.g - 30) : null;
  const html = `<div class="gl"><div class="subhead">하루 목표 레벨업</div>
    <div class="gl-weeks">${G.weeks.map(w => `<span class="${w.hit >= w.need ? 'ok' : ''}"><small>${xMd(w.ws).replace(/ \(.\)/, '')}주</small><b>${w.hit}/${w.n}일</b></span>`).join('')}</div>
    ${to != null ? `<div class="step" id="glStep"><span>${G.up ? `💪 3주 연속 주 5일 넘게 채웠어요. 하루 목표를 <b>${hm(to)}</b>으로 올려 볼까요?` : `🤔 2주째 하루 목표가 버거워 보여요. <b>${hm(to)}</b>으로 낮춰서 다시 쌓아 볼까요?`}</span>
      <span style="display:flex;gap:4px;flex-shrink:0"><button class="btn" data-gl="yes">${G.up ? '올리기' : '낮추기'}</button><button class="btn" data-gl="no">그대로</button></span></div>`
      : `<div class="gb-text"><span>주 5일 넘게 채운 주가 3주 이어지면 30분 올리자고 할게요. 지금 ${G.run}주째예요.</span></div>`}
    ${log ? `<div class="gb-text" style="margin-top:4px"><span>${xMd(log.at)}에 ${hm(log.from)} → ${hm(log.to)}으로 바꿨어요</span></div>` : ''}</div>`;
  box.insertAdjacentHTML('beforeend', html);
  const G0 = G.g;
  box.querySelectorAll('[data-gl]').forEach(b => b.onclick = () => {
    if (b.dataset.gl === 'yes') {
      const gs = goals(); localStorage.setItem('yp-goals', JSON.stringify(Object.assign({}, gs, { daily: to })));
      if (SET.dayGoals) { const G = {}; Object.entries(SET.dayGoals).forEach(([k, v]) => G[k] = Math.max(0, v + to - G0)); saveSet({ dayGoals: G }); }   // 요일별 목표도 같이
      saveSet({ goalAskAt: d.period.end, goalLog: (SET.goalLog || []).concat({ at: d.period.end, from: G.g, to }).slice(-20) });
    } else saveSet({ goalAskAt: d.period.end });
    if (data) render(data);
  });
}

// ---- 8) 백업 · 11) 앱 아이콘 숫자 (설정 화면 아래에 붙음)
const BACKUP_SKIP = ['yp-key', 'yp-raw'];   // 열품타 키와 다시 받을 수 있는 기록은 빼고
const BACKUP_PRE = ['yp-', 'gq2-', 'mq-', 'tfq-', 'tfx-'];   // 앱 기록 + 문법 퀴즈(gq2-) + 수학 공식 카드(mq-) + 수학 공식 노트(tfq-) + 공식 노트 개념·유형·오답(tfx-)
const bkKey = k => BACKUP_PRE.some(p => k.startsWith(p)) && !BACKUP_SKIP.includes(k);
function backupData() {
  const out = {};
  Object.keys(localStorage).filter(bkKey).sort().forEach(k => out[k] = localStorage.getItem(k));
  return { app: 'ypt-stats', v: 1, at: new Date().toISOString(), data: out };
}
const BK_NAMES = { 'yp-books': '교재', 'yp-test-done': '교재', 'yp-scores': '모의고사', 'yp-tt': '내 시간표', 'yp-tt-tpl': '내 시간표', 'yp-plan': '내 계획', 'yp-goals': '목표', 'yp-subj-goals': '목표', 'yp-dday-target': '목표', 'yp-settings': '설정', 'yp-mood': '컨디션', 'yp-learn': '복습', 'yp-rev-done': '복습', 'yp-grp-hist': '그룹 순위 기록', 'yp-cheer-seen': '응원', 'yp-cheer-pick': '응원', 'gq2-state': '문법 퀴즈', 'gq2-att': '문법 퀴즈', 'gq2-banks': '문법 퀴즈', 'gq2-extra': '문법 퀴즈', 'mq-state': '수학 공식 카드', 'mq-att': '수학 공식 카드', 'tfq-v1': '수학 공식 노트', 'tfx-v1': '수학 오답·유형' };
Object.assign(BK_NAMES, { 'yp-books-queue': '교재', 'yp-books-seed': '교재', 'yp-lec': '강의', 'yp-lec-seed': '강의', 'yp-lec-seed2': '강의',
  'yp-subject-colors2': '설정', 'yp-range': '설정', 'yp-home-view': '설정', 'yp-t5': '설정', 'yp-todo-subj': '설정', 'yp-learn-subj': '설정', 'yp-cl-seen': '설정', 'yp-backup-snooze': '설정' });
const BK_PRE_NAMES = [['yp-col-', '설정'], ['gq2-', '문법 퀴즈'], ['mq-', '수학 공식 카드'], ['tfq-', '수학 공식 노트'], ['tfx-', '수학 오답·유형']];   // 이름 뒤에 번호·과목이 붙거나 퀴즈가 새로 만드는 기록
const bkName = k => BK_NAMES[k] || (BK_PRE_NAMES.find(([p]) => k.startsWith(p)) || [])[1] || '기타';
const bkNames = keys => [...new Set(keys.map(bkName))].join('·');
function settingsExtra() {
  const sb = $('setBody'); if (!sb) return;
  const B = backupData(), names = bkNames(Object.keys(B.data));
  const canBadge = 'setAppBadge' in navigator;
  sb.insertAdjacentHTML('beforeend', `<div class="set-group"><h3>💾 백업</h3>
      <div class="set-row"><div><div>파일로 저장</div><div class="d">${names ? '앱에서 직접 넣은 기록 전부 (열품타 키는 빼고)' : '저장할 기록이 아직 없어요'}</div></div><button class="btn" id="bkOut">저장</button></div>
      <div class="set-row last"><div><div>파일에서 불러오기</div><div class="d">다른 폰이나 예전에 저장한 백업 파일</div></div><button class="btn" id="bkIn">불러오기</button></div>
      <input type="file" id="bkFile" accept=".json,application/json" hidden><div id="bkMsg"></div></div>
    <div class="set-group"><h3>🔔 앱 아이콘 숫자</h3>
      <div class="set-row last"><div><div>오늘 남은 할 일 개수</div><div class="d">${canBadge ? '홈 화면 앱 아이콘에 빨간 숫자로 보여요. 처음 켤 때 알림 허용을 물어봐요' : '이 브라우저에선 안 돼요. 아이폰은 홈 화면에 추가한 앱(iOS 16.4 이상)에서 돼요'}</div></div>
      <input type="checkbox" class="sw" id="sBadge" ${SET.badge ? 'checked' : ''} ${canBadge ? '' : 'disabled'} aria-label="앱 아이콘 숫자"></div><div id="badgeMsg"></div></div>`);
  $('bkOut').onclick = async () => {
    const json = JSON.stringify(backupData(), null, 1), name = `공부통계-백업-${(data && data.period.end) || new Date().toISOString().slice(0, 10)}.json`;
    const file = new File([json], name, { type: 'application/json' });
    try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: name }); if (typeof markBackup === 'function') markBackup(); $('bkMsg').innerHTML = '<div class="step"><span>✓ 저장했어요. "파일에 저장"을 고르면 아이폰 파일 앱에 남아요.</span></div>'; return; } } catch (e) { if (e && e.name === 'AbortError') return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    $('bkMsg').innerHTML = `<div class="step"><span>✓ ${esc(name)} 파일을 내려받았어요.</span></div>`;
    if (typeof markBackup === 'function') markBackup();
  };
  $('bkIn').onclick = () => $('bkFile').click();
  $('bkFile').onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    let B2; try { B2 = JSON.parse(await f.text()); } catch { B2 = null; }
    if (!B2 || B2.app !== 'ypt-stats' || typeof B2.data !== 'object') { $('bkMsg').innerHTML = '<div class="step"><span>이 앱의 백업 파일이 아니에요.</span></div>'; return; }
    const keys = Object.keys(B2.data).filter(bkKey);
    $('bkMsg').innerHTML = `<div class="bk-ask"><div><b>${esc(String(B2.at || '').slice(0, 10))} 백업</b> · ${esc(bkNames(keys))}</div><div class="d">불러오면 지금 폰의 같은 기록이 백업 내용으로 바뀌어요.</div>
      <div class="bk-btns"><button class="btn" id="bkYes">불러오기</button><button class="btn" id="bkNo">취소</button></div></div>`;
    $('bkNo').onclick = () => { $('bkMsg').innerHTML = ''; e.target.value = ''; };
    $('bkYes').onclick = () => { keys.forEach(k => localStorage.setItem(k, String(B2.data[k]))); location.reload(); };
  };
  $('sBadge').onchange = async e => {
    const on = e.target.checked;
    if (!on) { saveSet({ badge: false }); try { await navigator.clearAppBadge(); } catch {} return; }
    let perm = 'granted';
    if ('Notification' in window && Notification.permission !== 'granted') { try { perm = await Notification.requestPermission(); } catch { perm = 'denied'; } }
    if (perm !== 'granted') { e.target.checked = false; $('badgeMsg').innerHTML = '<div class="step"><span>알림 허용이 꺼져 있어서 숫자를 띄울 수 없어요. 아이폰 설정 › 알림 › 공부통계에서 켜 주세요.</span></div>'; return; }
    saveSet({ badge: true }); if (data) renderTodayList(data);
    $('badgeMsg').innerHTML = '<div class="step"><span>✓ 켰어요. 앱을 열 때마다 숫자가 바뀌어요.</span></div>';
  };
  if (typeof settingsMore === 'function') settingsMore();   // 숨긴 카드
  if (typeof settingsMore7 === 'function') settingsMore7();   // 마지막 백업
}
function updateBadge(n) {
  if (!SET.badge || !('setAppBadge' in navigator)) return;
  try { (n ? navigator.setAppBadge(n) : navigator.clearAppBadge()).catch(() => {}); } catch {}
}

// ---- 10) 그룹 순위 4주 추이 (지난 주 그룹 기록은 한 번 받으면 폰에 저장)
let histBusy = false;
function renderGroupHist(groups, R, d) {
  const box = $('histBody'); if (!box) return;
  const g = groups.find(x => (x.members || []).some(m => m.name === R.name)) || groups[0];
  const gid = g.group_id || g.group_name, cur = d.week.start, weeks = [3, 2, 1].map(k => addDays(cur, -7 * k));
  const draw = () => {
    const H = xGet('yp-grp-hist', {});
    const pts = weeks.map(ws => ({ ws, mem: H[gid + ':' + ws] })).concat({ ws: cur, mem: g.members.map(m => [m.is_me ? 1 : 0, m.name, m.total_study_minutes || 0]), now: true })
      .filter(p => p.mem).map(p => {
        const we = p.now ? d.period.end : addDays(p.ws, 6);
        let mine = 0; for (let x = p.ws; x <= we; x = addDays(x, 1)) mine += x === d.period.end ? actOf(d, x) : ((d.wide || {})[x] || 0);
        const others = p.mem.filter(m => !m[0]), rv = others.find(m => m[1] === R.name);
        return { ws: p.ws, now: !!p.now, mine, rank: others.filter(m => m[2] > mine).length + 1, n: p.mem.length, rv: rv ? rv[2] : null };
      });
    const first = pts[0], last = pts[pts.length - 1], dr = first && last && first !== last ? first.rank - last.rank : 0;
    box.innerHTML = `${histBusy ? '<div class="gb-text" style="margin-bottom:6px"><span>지난 주 기록 받는 중…</span></div>' : ''}
      ${pts.length >= 2 ? '<div class="chartwrap" id="histWrap"><div class="tip" id="histTip"></div></div>' : ''}
      <table class="hist-t"><tr><th>주</th><th>순위 (${last ? last.n : ''}명)</th><th>나</th><th>라이벌과 차이</th></tr>${pts.slice().reverse().map(p => `<tr><td>${xMd(p.ws).replace(/ \(.\)/, '')}${p.now ? '<small class="wk">이번 주</small>' : ''}</td><td><b>${p.rank}위</b></td><td>${hm(p.mine)}</td><td>${p.rv == null ? '-' : `<small class="${p.mine >= p.rv ? 'up' : 'down'}">${p.mine >= p.rv ? '▲' : '▼'}${hm(Math.abs(p.mine - p.rv))}</small>`}</td></tr>`).join('')}</table>
      ${pts.length < 2 ? `<p class="insight" style="color:var(--mute)">${DEMO ? '데모 데이터엔 이번 주 기록만 있어요.' : '지난 주 그룹 기록을 아직 못 받았어요.'}</p>` : ''}`;
    if (pts.length >= 2) lineChart($('histWrap'), $('histTip'), pts.map(p => ({ lbl: xMd(p.ws).replace(/ \(.\)/, ''), v: p.rank, tip: `${xMd(p.ws).replace(/ \(.\)/, '')}주 <b>${p.rank}위</b> / ${p.n}명 · 나 ${hm(p.mine)}`, end: `${p.rank}위` })),
      { lo: Math.max(1, Math.min(...pts.map(p => p.rank)) - 5), hi: Math.min(Math.max(...pts.map(p => p.n)), Math.max(...pts.map(p => p.rank)) + 5), invert: true, yfmt: v => v + '위', label: '주별 그룹 순위 선 그래프 (위로 갈수록 높은 순위)' });
    const tl = pts.length >= 2 ? (dr > 0 ? `${pts.length}주 사이 <b>${dr}계단 올랐어요</b> (${first.rank}위 → ${last.rank}위).` : dr < 0 ? `${pts.length}주 사이 <b>${-dr}계단 내려갔어요</b> (${first.rank}위 → ${last.rank}위).` : `${pts.length}주째 <b>${last.rank}위</b> 근처예요.`) : '';
    if (tl) box.insertAdjacentHTML('afterbegin', `<p class="insight" style="margin:0 0 6px">${tl}</p>`);
  };
  draw();
  const H = xGet('yp-grp-hist', {}), need = weeks.filter(ws => !H[gid + ':' + ws]);
  if (!need.length || DEMO || histBusy || !g.group_id || !getKey()) return;
  histBusy = true; draw();
  Promise.all(need.map(ws => tool(getKey(), 'groups_all', { group_id: g.group_id, start_date: ws, end_date: addDays(ws, 6) }).catch(() => null))).then(res => {
    const H2 = xGet('yp-grp-hist', {});
    res.forEach((r, i) => { if (r && r.members) H2[gid + ':' + need[i]] = r.members.map(m => [m.is_me ? 1 : 0, m.name, m.total_study_minutes || 0]); });
    const keep = addDays(cur, -56); Object.keys(H2).forEach(k => { if (k.split(':').pop() < keep) delete H2[k]; });
    xSet('yp-grp-hist', H2);
  }).finally(() => { histBusy = false; draw(); });
}
// 작은 선 그래프 (한 줄): invert=true 면 작은 값이 위 (순위)
function lineChart(wrap, tip, pts, opt) {
  wrap.querySelectorAll('svg').forEach(s => s.remove());
  const W = 600, H = cz(200), padL = 48, padR = 44, padT = 24, padB = 32;
  const lo = opt.lo, hi = Math.max(opt.hi, lo + 1);
  const y = v => padT + (H - padT - padB) * (opt.invert ? (v - lo) / (hi - lo) : 1 - (v - lo) / (hi - lo));
  const x = i => padL + 16 + (W - padL - padR - 32) * (pts.length === 1 ? 0.5 : i / (pts.length - 1));
  const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': opt.label || '' });
  const ticks = [lo, Math.round((lo + hi) / 2), hi];
  ticks.forEach(t => { el('line', { x1: padL, x2: W - padR, y1: y(t), y2: y(t), class: 'gridline' }, svg); el('text', { x: padL - 8, y: y(t) + 6, 'text-anchor': 'end' }, svg).textContent = opt.yfmt ? opt.yfmt(t) : t; });
  if (opt.ref != null) { el('line', { x1: padL, x2: W - padR, y1: y(opt.ref), y2: y(opt.ref), class: 'avgline' }, svg); el('text', { x: padL - 8, y: y(opt.ref) + 6, 'text-anchor': 'end', class: 'ref-l' }, svg).textContent = opt.yfmt ? opt.yfmt(opt.ref) : opt.ref; }
  el('path', { d: pts.map((p, i) => `${i ? 'L' : 'M'}${x(i)},${y(p.v)}`).join(' '), class: 'sc-line' }, svg);
  pts.forEach((p, i) => {
    el('circle', { cx: x(i), cy: y(p.v), r: 7, class: 'sc-dot' }, svg);
    if (pts.length <= 7 || i % 2 === (pts.length - 1) % 2) el('text', { x: x(i), y: H - 8, 'text-anchor': 'middle' }, svg).textContent = p.lbl;
    if (i === pts.length - 1) el('text', { x: x(i), y: y(p.v) - 13, 'text-anchor': 'middle', class: 'sc-lbl' }, svg).textContent = p.end;
    const slot = (W - padL - padR) / pts.length, hit = el('rect', { x: x(i) - slot / 2, y: 0, width: slot, height: H, class: 'hit' }, svg);
    const show = () => { tip.innerHTML = p.tip; tip.style.left = `${x(i) / W * 100}%`; tip.style.top = `${y(p.v) / H * 100}%`; tip.classList.add('show'); fitTip(tip); };
    hit.addEventListener('pointerenter', show); hit.addEventListener('click', show); hit.addEventListener('pointerleave', () => tip.classList.remove('show'));
  });
  wrap.appendChild(svg);
}
