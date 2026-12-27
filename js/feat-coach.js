// 기능: 주간 코치와 주고받기 · 늦은 밤 알림 · '오늘 한눈에' 자동 정렬
//  6) 교재 진도표 '📋 진도 한 줄 복사' → 코치에게 붙여 넣으면 정확한 진도로 계산
//  7) 코치가 짠 다음 주 계획을 붙여 넣으면 요일별 내 계획(yp-plan)으로
//  9) 새벽 2시 넘어 공부 중이면 '내일 시작이 늦어질 수 있어요' (지난 기록으로 얼마나 늦어지는지)
// 15) '오늘 한눈에' 줄을 자주 누르는 순서로 자동 정렬 (SET.hcAuto, 누름 기록은 yp-card-use 'hc:줄')

// ---- 6) 진도 한 줄
function progressLine(d) {
  const end = d.period.end, B = books(); if (!B.length) return '';
  const parts = B.map(b => {
    const pct = b.total ? Math.round(b.done / b.total * 100) : 0, r = b.round || 1;
    if (b.done >= b.total) return `${b.name} ${r}회독 끝`;
    const at = b.done ? bkRange(b, b.done, b.done) + '까지' : '시작 전', F = typeof bookForecast === 'function' ? bookForecast(d, b) : null;
    const ex = [`${b.done}/${b.total}${(UNITS[b.unit] || ['', b.unit])[1] || ''} ${pct}%`];
    if (r > 1) ex.push(`${r}회독`);
    if (b.due) ex.push(`마감 ${+b.due.slice(5, 7)}/${+b.due.slice(8)}`);
    if (F && F.at && !F.far) ex.push(`이 속도면 ${+F.at.slice(5, 7)}/${+F.at.slice(8)} 끝`);
    return `${b.name} ${at} (${ex.join(', ')})`;
  });
  const g = goals(), wk = d.week && d.week.total != null ? ` | 이번 주 ${hm(d.week.total)}${g.weekly ? `/목표 ${hm(g.weekly)}` : ''}` : '';
  return `[진도 ${+end.slice(5, 7)}/${+end.slice(8)}] ` + parts.join(' · ') + wk + appTimeText(d);
}
// 이번 주 앱에서만 잰 시간(타이머·퀴즈·단어 테스트). 열품타에는 없어서 코치가 따로 알아야 함. 위 '이번 주' 합계에 이미 들어 있음
function appTimeText(d) {
  if (!d.week || !d.week.start) return '';
  let min = 0; const by = {};
  Object.entries(d.autoQuiz || {}).forEach(([day, o]) => {
    if (day < d.week.start || day > d.period.end) return;
    min += o.minutes;
    Object.entries(o.sub).forEach(([k, v]) => by[k] = (by[k] || 0) + v);
  });
  const subs = Object.entries(by).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${hm(v)}`).join(', ');
  return ` | 이번 주 앱에서만 잰 시간 ${hm(min)}${subs ? ` (${subs})` : ''}, 열품타에는 없음`;
}
async function copyProgress(btn) {
  const t = data ? progressLine(data) : ''; if (!t) { btn.textContent = '교재가 없어요'; return; }
  try { await navigator.clipboard.writeText(t); btn.textContent = '복사됨 ✓'; } catch { prompt('아래 내용을 복사하세요', t); }
  setTimeout(() => { if (btn.isConnected) btn.textContent = '📋 진도 한 줄 복사'; }, 1600);
}
function addProgressBtn() {
  const h = document.querySelector('#secBook h2'); if (!h || h.querySelector('.pl-copy')) return;
  h.insertAdjacentHTML('beforeend', '<button class="btn pl-copy" type="button">📋 진도 한 줄 복사</button>');
  h.querySelector('.pl-copy').onclick = e => { e.stopPropagation(); copyProgress(e.currentTarget); };
}

// ---- 7) 코치 계획 붙여 넣기
const WD_KO = ['일', '월', '화', '수', '목', '금', '토'];
function pasteWeekStart(end) {   // 다음 주 월요일 (오늘이 월요일 새벽~일요일이면 다가오는 월요일)
  const wd = new Date(end + 'T00:00:00').getDay(); return addDays(end, ((8 - wd) % 7) || 7);
}
function parsePlan(text, d, mon) {
  const subs = [...new Set([...(d ? subjList(d) : []), ...books().map(b => b.sub)].filter(Boolean))].sort((a, b) => b.length - a.length);
  const out = []; let day = null;
  const dayOf = s => {
    let m = s.match(/^\s*(\d{1,2})\s*[\/.월]\s*(\d{1,2})/);
    if (m) { const y = +mon.slice(0, 4), cand = [y, y + 1].map(Y => `${Y}-${String(+m[1]).padStart(2, '0')}-${String(+m[2]).padStart(2, '0')}`); return { day: cand.find(x => x >= addDays(mon, -7)) || cand[0], rest: s.replace(/^\s*\d{1,2}\s*[\/.월]\s*\d{1,2}\s*일?\s*(\([월화수목금토일]\))?/, '') }; }
    m = s.match(/^\s*[\[(]?\s*([월화수목금토일])(요일)?\s*[\])]?\s*(?=[:：\-–|]|\s|$)/);
    if (m) return { day: addDays(mon, (WD_KO.indexOf(m[1]) + 6) % 7), rest: s.slice(m[0].length) };
    return null;
  };
  const push = (raw) => {
    let t = raw.replace(/^[\s\-–•·*▶✅☐□\d.)]+/, '').trim(); if (!t || !day) return;
    let sub = '';
    const m = t.match(/^[\[(]?([^:：\])]{1,8})[\])]?\s*[:：]\s*(.+)$/) || t.match(/^[\[(]([^\])]{1,8})[\])]\s*(.+)$/);
    if (m && subs.some(s => nowSubMatch(s, m[1]))) { sub = subs.find(s => nowSubMatch(s, m[1])); t = m[2].trim(); }
    else { const s = subs.find(s => t.includes(s)); if (s) sub = s; }
    t = t.replace(/\s*\(?\s*\d+\s*(시간|분)(\s*\d+\s*분)?\s*\)?\s*$/, m2 => /시간|분/.test(m2) ? ` ${m2.trim().replace(/[()]/g, '')}` : '').trim();   // 시간은 제목에 남겨서 예상 시간으로
    if (t.length > 60) t = t.slice(0, 60);
    if (t) out.push({ day, title: t, subject: sub });
  };
  text.split(/\r?\n/).forEach(line => {
    if (!line.trim()) return;
    const D = dayOf(line);
    if (D) { day = D.day; D.rest.replace(/^\s*[:：\-–|]\s*/, '').split(/\s*[,，·;/]\s*|\s+\+\s+/).forEach(push); return; }
    push(line);
  });
  return out.filter((x, i, a) => a.findIndex(y => y.day === x.day && y.title === x.title) === i);
}
let pasteRows = null, pasteMsg = '';
function pasteCardHtml() {
  const mon = data ? pasteWeekStart(data.period.end) : '';
  const by = {}; (pasteRows || []).forEach(x => (by[x.day] = by[x.day] || []).push(x));
  return `<h2>📥 코치 계획 붙여 넣기 <small>다음 주 ${mon ? xMd(mon).replace(/ \(.\)/, '') : ''}부터</small></h2>
    <div class="pp-help">코치가 짠 다음 주 계획을 그대로 붙여 넣으면 요일별 할 일로 들어가요. 예) <code>월: 문법 Ch4, 단어 Day 13~14</code> · <code>12/9(화)</code> 다음 줄에 <code>- 수학 미분 2강</code></div>
    <textarea id="ppText" rows="5" placeholder="월: 문법 Ch4, 단어 Day 13~14&#10;화: 독해 지문 5개 · 수학 미분 2강&#10;…"></textarea>
    <div class="td-btns"><button class="btn" id="ppRead">읽어 보기</button>${pasteRows && pasteRows.length ? `<button class="btn pri-b" id="ppAdd">${pasteRows.length}개 넣기</button>` : ''}</div>
    ${pasteRows ? (pasteRows.length ? `<div class="pp-prev">${Object.keys(by).sort().map(day => `<div class="pp-day"><b>${xMd(day)}</b>${by[day].map(x => `<div class="pp-it"><i class="dot" style="background:${subjectColor(x.subject || '기타')}"></i> ${esc(x.title)}${x.subject ? ` <small>${esc(x.subject)}</small>` : ''}</div>`).join('')}</div>`).join('')}</div>`
      : '<div class="empty">요일을 못 찾았어요. 줄 앞에 "월:"이나 "12/9" 같은 날짜를 붙여 주세요.</div>') : ''}
    <div id="ppMsg">${pasteMsg}</div>`;
}
function renderPasteCard() {
  const sec = $('secPaste'); if (!sec) return;
  const keep = $('ppText') ? $('ppText').value : '';
  sec.innerHTML = pasteCardHtml(); if (keep) $('ppText').value = keep;
  $('ppRead').onclick = () => { pasteMsg = ''; pasteRows = parsePlan($('ppText').value, data, pasteWeekStart(data.period.end)); renderPasteCard(); };
  const add = $('ppAdd'); if (add) add.onclick = () => {
    const P = myPlan(); let n = 0;
    pasteRows.forEach(x => { P[x.day] = P[x.day] || []; if (!P[x.day].some(y => y.title === x.title)) { P[x.day].push({ title: x.title, subject: x.subject, done: false, coach: true }); n++; } });
    savePlan(P); pasteRows = null; $('ppText').value = '';
    pasteMsg = `<div class="step"><span>✓ ${n}개를 넣었어요. 그날이 되면 오늘 할 일에 나와요.</span></div>`;
    if (data) render(data); else renderPasteCard();
    setTimeout(() => { pasteMsg = ''; }, 100);
  };
}
(function pasteCardInit() {   // app.js가 페이지를 만들기 전에 할 일 페이지 맨 아래 카드로 넣어 둠
  const ref = $('secBook'); if (!ref || $('secPaste')) return;
  ref.insertAdjacentHTML('afterend', '<section data-page="todo" data-ord="9" class="card" id="secPaste" data-hk="코치 계획 붙여 넣기"></section>');
})();

// ---- 9) 새벽 2시 넘어 공부 중
function lateImpact(d) {
  const H = d.habits; if (!H || !H.blocksByDay) return null;
  const late = [], norm = [], end = d.period.end;
  for (let k = 1; k <= 60; k++) {
    const x = addDays(end, -k - 1), y = addDays(end, -k), A = H.blocksByDay[x] || [], B = H.blocksByDay[y] || [];
    if (!A.length || !B.length) continue;
    const last = Math.max(...A.map(b => b.e)), first = Math.min(...B.map(b => b.s));
    (last >= 21 * 60 ? late : norm).push(first);
  }
  if (late.length < 2 || norm.length < 3) return null;
  const avg = a => Math.round(a.reduce((s, v) => s + v, 0) / a.length);
  return { late: avg(late), norm: avg(norm), n: late.length };
}
function nightLateHtml(d) {
  const t = d.today, now = nowMin5();
  if (!t.is_studying || t.date !== d.period.end || now < 21 * 60) return '';
  const I = lateImpact(d), diff = I ? I.late - I.norm : 0;
  const why = I && diff >= 15 ? `새벽 2시 넘어 공부한 다음 날엔 평균 <b>${tclock(I.late)}</b>에 시작했어요 (평소 ${tclock(I.norm)}보다 ${hm(diff)} 늦게).` : '너무 늦게 자면 내일 첫 공부가 밀리기 쉬워요.';
  return `<div class="nt-late">🌙 새벽 2시가 넘었어요 (${tclock(now)}). 내일 시작이 늦어질 수 있어요. <small>${why}</small></div>`;
}
if (typeof renderNowTodo === 'function') {
  const _renderNowLate = renderNowTodo;
  renderNowTodo = function (d) {
    _renderNowLate(d);
    const box = $('nowTodo'); if (!box || box.hidden) return;
    const L = nightLateHtml(d), head = box.querySelector('.nt-head');
    if (L && head) head.insertAdjacentHTML('afterend', L);
  };
}

// ---- 15) '오늘 한눈에' 줄 자동 정렬
const HC_KEYS = () => (typeof HC_ROWS !== 'undefined' ? HC_ROWS.map(r => r[0]) : []);
function hcTapCounts(days) {
  const U = xGet('yp-card-use', {}), C = {}, from = Object.keys(U).sort().slice(-days);
  from.forEach(x => Object.entries((U[x] && U[x].c) || {}).forEach(([k, v]) => { if (k.startsWith('hc:')) C[k.slice(3)] = (C[k.slice(3)] || 0) + (v[1] || 0); }));
  return C;
}
function hcAutoOrder() {
  const C = hcTapCounts(14), K = HC_KEYS(), sum = Object.values(C).reduce((a, v) => a + v, 0);
  if (sum < 5 || typeof hcOrder !== 'function') return null;
  const base = hcOrder();
  return K.slice().sort((a, b) => (C[b] || 0) - (C[a] || 0) || base.indexOf(a) - base.indexOf(b));
}
function hcAutoApply() {
  if (SET.hcAuto === false) return;
  if (SET.hcAutoSet && JSON.stringify(SET.hcOrder || []) !== JSON.stringify(SET.hcAutoSet)) { saveSet({ hcAuto: false }); return; }   // 직접 순서를 바꾸면 자동 끔
  const O = hcAutoOrder(); if (!O) return;
  if (JSON.stringify(O) !== JSON.stringify(SET.hcOrder || [])) saveSet({ hcOrder: O, hcAutoSet: O });
  else if (!SET.hcAutoSet) saveSet({ hcAutoSet: O });
}
document.addEventListener('click', e => {   // 어느 줄을 눌렀는지
  const box = $('homeBody'); if (!box || !e.target.closest || !box.contains(e.target) || e.target.closest('.hc-editor')) return;
  if (typeof HC_ROWS === 'undefined') return;
  const r = HC_ROWS.find(r => { const el = r[2](box); return el && el.contains(e.target); });
  if (r && typeof cuBump === 'function') cuBump('c', 'hc:' + r[0], 1);
}, true);
if (typeof hcEditor === 'function') {
  const _hcEditorAuto = hcEditor;
  hcEditor = function () {
    _hcEditorAuto();
    const ed = document.querySelector('#homeBody .hc-editor'); if (!ed) return;
    const on = SET.hcAuto !== false, C = hcTapCounts(14), sum = Object.values(C).reduce((a, v) => a + v, 0);
    ed.querySelector('.hce-t').insertAdjacentHTML('afterend', `<label class="hce-auto"><span>🔀 자주 누르는 순서로 자동 정렬<small>${sum < 5 ? `누른 기록 ${sum}번 · 5번 넘으면 시작해요` : `최근 2주 ${sum}번 누른 기록으로`} · ▲▼로 직접 바꾸면 꺼져요</small></span><input type="checkbox" class="sw" id="hceAuto" ${on ? 'checked' : ''}></label>`);
    $('hceAuto').onchange = e => { saveSet({ hcAuto: e.target.checked, hcAutoSet: null }); if (data) render(data); };
  };
}
if (typeof renderHomeCard === 'function') {
  const _renderHomeAuto = renderHomeCard;
  renderHomeCard = function (d) { try { hcAutoApply(); } catch (e) { console.error(e); } _renderHomeAuto(d); };
}

if (typeof renderMore === 'function') {
  const _renderMoreCoach = renderMore;
  renderMore = function (d) { _renderMoreCoach(d); try { addProgressBtn(); renderPasteCard(); } catch (e) { console.error(e); } };
}
