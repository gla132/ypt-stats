// 키 입력·불러오기·페이지·설정·시작
// ---- 키 입력 화면
function askKey(msg) {
  document.body.classList.remove('loading');
  $('keyMsg').textContent = msg || '';
  $('keyInput').value = '';
  $('keyBox').hidden = false;
}
$('keySave').onclick = () => {
  let v = $('keyInput').value.trim();
  const m = v.match(/user_key=([^&\s]+)/);   // 주소 전체를 붙여 넣어도 키만 꺼냄
  if (m) v = decodeURIComponent(m[1]);
  if (!v) return;
  localStorage.setItem('yp-key', v);
  $('keyBox').hidden = true;
  load(true);
};
$('changeKey').onclick = e => { e.preventDefault(); askKey(''); };

// ---- 불러오기
function show() {
  data = statsFor(days);
  const first = document.body.classList.contains('loading');
  if (first) { document.body.classList.remove('loading'); animate(); }
  render(data);
}
async function load(force) {
  if (loading) return;
  if (!force && raw && Date.now() - raw.at < 60e3) return show();
  loading = true;
  $('refresh').classList.add('spin');
  try {
    raw = await fetchRaw();
    groupCache = { at: 0, list: null };
    if (!DEMO) localStorage.setItem('yp-raw', JSON.stringify(raw));
    $('notice').hidden = true;
    show();
  } catch (e) {
    if (e.badKey) { askKey(getKey() ? e.message : ''); return; }
    $('notice').hidden = false;
    $('notice').textContent = (e.message.includes('열품타') ? e.message : '인터넷 연결을 확인해 주세요.') + (raw ? ' (마지막으로 받은 기록을 보여 주는 중)' : '');
    if (raw && !data) show();
  } finally {
    loading = false;
    $('refresh').classList.remove('spin');
  }
}

// ---- 바둑판 메뉴와 페이지 (주소 끝 #이름 으로 이동 → 아이폰 뒤로 가기 동작도 됨)
const PAGES = [
  { id: 'stats', icon: '📊', name: '통계·리포트', seg: true },
  { id: 'todo', icon: '📝', name: '할 일' },
  { id: 'timetable', icon: '🗓️', name: '시간표' },
  { id: 'goals', icon: '🎯', name: '목표·과목', seg: true },
  { id: 'pattern', icon: '⏰', name: '공부 패턴', seg: true },
  { id: 'calendar', icon: '📅', name: '달력' },
  { id: 'rank', icon: '🏆', name: '순위·그룹' },
  { id: 'cheer', icon: '💪', name: '응원' },
  { id: 'settings', icon: '⚙️', name: '설정', noTile: true },
];
(function setupPages() {
  const holder = $('pages');
  PAGES.forEach(pg => {
    const div = document.createElement('div');
    div.className = 'page'; div.id = 'page-' + pg.id; div.hidden = true;
    div.innerHTML = `<div class="page-head"><button aria-label="뒤로">‹</button><h1>${pg.icon} ${pg.name}</h1></div>`;
    if (!['stats', 'settings'].includes(pg.id)) div.innerHTML += `<div class="keys" id="keys-${pg.id}"></div>`;
    if (pg.id === 'todo') div.innerHTML += '<div class="chips" id="todoChips"></div>';
    div.querySelector('button').onclick = () => { if (history.length > 1 && location.hash) history.back(); else location.hash = ''; };
    [...document.querySelectorAll(`[data-page="${pg.id}"]`)].sort((a, b) => a.dataset.ord - b.dataset.ord).forEach(el => div.appendChild(el));
    holder.appendChild(div);
  });
  $('grid').innerHTML = PAGES.filter(pg => !pg.noTile).map(pg => `<button class="gtile" data-go="${pg.id}"><span class="gi">${pg.icon}</span><span><div class="gn">${pg.name}</div><div class="gv" id="gv-${pg.id}"></div></span></button>`).join('');
  $('grid').querySelectorAll('.gtile').forEach(b => b.onclick = () => { location.hash = b.dataset.go; });
  $('seg').hidden = true;
  applySet();
})();

// ---- 설정 화면
function renderSettings() {
  const g = goals();
  const pills = (key, opts) => `<div class="pills" data-k="${key}">${opts.map(([v, t]) => `<button data-v="${v}" class="${String(SET[key]) === String(v) ? 'on' : ''}">${t}</button>`).join('')}</div>`;
  const sel = (key, opts) => `<select data-k="${key}">${opts.map(([v, t]) => `<option value="${v}" ${String(SET[key]) === String(v) ? 'selected' : ''}>${t}</option>`).join('')}</select>`;
  const row = (t, d, ctl) => `<div class="set-row"><div><div>${t}</div>${d ? `<div class="d">${d}</div>` : ''}</div>${ctl}</div>`;
  const H = data && data.habits;
  const hrs = [5, 6, 7, 8, 9, 10, 11, 12].map(h => [h, ampm(h)]);
  $('setBody').innerHTML = `
  <div class="set-group"><h3>🎯 목표</h3>
    ${row('하루 목표', '홈 오늘 막대 · 목표·과목', `<span><input type="number" id="sDayH" min="0" max="20" value="${Math.floor(g.daily / 60)}"> 시간 <input type="number" id="sDayM" min="0" max="59" step="10" value="${g.daily % 60}"> 분</span>`)}
    ${row('주간 목표', '이번 주 리포트 · 통계 도전과제', `<span><input type="number" id="sWeekH" min="0" max="140" value="${Math.round(g.weekly / 60)}"> 시간</span>`)}
  </div>
  <div class="set-group"><h3>🏁 도전과제</h3>
    ${row('목표 집중 길이', H ? `자동 = 내 기록으로 추천 (지금 ${hm(H.autoFocus)})` : '자동 = 내 기록으로 추천', sel('focusGoal', [[0, '자동'], [30, '30분'], [40, '40분'], [50, '50분'], [60, '60분'], [70, '70분'], [80, '80분'], [90, '90분']]))}
    ${row('할 일 완료 목표', '최근 7일 할 일 중', sel('todoRate', [[50, '50%'], [60, '60%'], [70, '70%'], [80, '80%'], [90, '90%'], [100, '100%']]))}
    ${row('순위 목표', '분야 순위 기준', sel('rankTop', [[5, '상위 5%'], [10, '상위 10%'], [20, '상위 20%'], [30, '상위 30%'], [50, '상위 50%']]))}
  </div>
  <div class="set-group"><h3>🗓️ 시간표</h3>
    ${row('기상 시각', '일어나고 30분 뒤부터 공부를 넣어요', sel('wake', [5, 6, 7, 8, 9, 10, 11, 12].map(h => [h, ampm(h)])))}
    ${row('취침 시각', '자기 30분 전에는 공부를 끝내요', sel('sleep', [22, 23, 0, 1, 2, 3].map(h => [h, ampm(h)])))}
    <div class="set-row" style="display:block"><div>🌿 쉬는 날</div><div class="d">고른 요일은 목표 0분, 연속 공부일이 끊기지 않고, 남은 요일의 하루 목표가 조금 늘어요 (최대 3일)</div>
      <div class="pills rest-days" style="margin-top:8px">${['월', '화', '수', '목', '금', '토', '일'].map(w => `<button data-rest="${w}" class="${(SET.restDays || []).includes(w) ? 'on' : ''}">${w}</button>`).join('')}</div></div>
    ${row('쉬는 시간', H && H.bestBreak ? `자동 = 내 기록에서 효과 좋았던 ${H.bestBreak.k}` : '자동 = 내 기록으로 추천', sel('ttBreak', [[0, '자동'], [5, '5분'], [10, '10분'], [15, '15분'], [20, '20분'], [30, '30분']]))}
    ${[['b', '아침', [[360, '6:00'], [390, '6:30'], [420, '7:00'], [450, '7:30'], [480, '8:00'], [510, '8:30'], [540, '9:00'], [570, '9:30'], [600, '10:00']]],
      ['l', '점심', [[0, '자동(내 기록)'], [660, '11:00'], [690, '11:30'], [720, '12:00'], [750, '12:30'], [780, '1:00 PM'], [810, '1:30 PM'], [840, '2:00 PM']]],
      ['d', '저녁', [[0, '자동(내 기록)'], [1020, '5:00 PM'], [1050, '5:30 PM'], [1080, '6:00 PM'], [1110, '6:30 PM'], [1140, '7:00 PM'], [1170, '7:30 PM'], [1200, '8:00 PM']]]].map(([k, nm, times]) => {
        const c = (SET.meals || SET_DEFAULT.meals)[k];
        return `<div class="set-row"><div><div>🍚 ${nm}</div><div class="d">${c.on ? '시간표에서 이 시간은 비워요' : '시간표에 넣지 않아요'}</div></div>
          <span style="display:flex;gap:6px;align-items:center">${c.on ? `<select data-meal="${k}" data-f="at">${times.map(([v, t]) => `<option value="${v}" ${c.at === v ? 'selected' : ''}>${t}</option>`).join('')}</select><select data-meal="${k}" data-f="len">${[30, 45, 60, 90].map(v => `<option value="${v}" ${c.len === v ? 'selected' : ''}>${v}분</option>`).join('')}</select>` : ''}
          <input type="checkbox" class="sw" data-meal="${k}" data-f="on" ${c.on ? 'checked' : ''} aria-label="${nm} 넣기"></span></div>`;
      }).join('')}
  </div>
  <div class="set-group"><h3>🎨 과목 색</h3>
    ${(data ? subjList(data) : Object.keys(SUBJECT_FIXED)).map(sub => `<div class="set-row" style="display:block"><div style="display:flex;justify-content:space-between;align-items:center"><span><i class="dot" style="background:${subjectColor(sub)}"></i> ${esc(sub)}</span>${SET.colors[sub] ? `<button class="btn" data-creset="${esc(sub)}" style="padding:3px 10px;font-size:12px">기본색</button>` : ''}</div>
      <div class="swatches">${COLOR_CHOICES.map(c => `<button data-sub="${esc(sub)}" data-c="${c}" style="background:${c}" class="${subjectColor(sub) === c ? 'on' : ''}" aria-label="${esc(sub)} 색 ${c}"></button>`).join('')}</div></div>`).join('')}
    ${(() => { const L = data ? subjList(data) : Object.keys(SUBJECT_FIXED), dup = []; L.forEach((a, i) => L.slice(i + 1).forEach(b => { if (subjectColor(a) === subjectColor(b)) dup.push(`${a}·${b}`); })); return dup.length ? `<div class="set-row" style="color:var(--down);font-size:13px">⚠️ ${esc(dup.join(', '))} 색이 같아서 그래프에서 구분이 어려워요.</div>` : ''; })()}
  </div>
  <div class="set-group"><h3>🔤 화면</h3>
    ${row('화면 색', '자동 = 폰 설정(다크/라이트)을 따라감', pills('theme', [['auto', '자동'], ['dark', '어둡게'], ['light', '밝게']]))}
    ${row('글자 크기', '', pills('font', [['s', '작게'], ['m', '보통'], ['l', '크게'], ['xl', '더 크게']]))}
    ${row('시각 표기', '', pills('clock24', [[false, '2:30 PM'], [true, '14:30']]))}
    <div class="set-row" style="display:block"><div>홈 칸 순서·보이기</div><div class="d">☰를 잡고 위아래로 끌면 순서가 바뀌어요. 끄면 홈에서 숨겨요.</div>
      <div id="tileList">${tileOrder().map(id => PAGES.find(p => p.id === id)).map(p => `<div class="set-row" data-id="${p.id}"><span><span class="handle" aria-label="끌어서 순서 바꾸기">☰</span>${p.icon} ${p.name}</span><input type="checkbox" class="sw" data-tile="${p.id}" ${SET.hidden.includes(p.id) ? '' : 'checked'} aria-label="${p.name} 보이기"></div>`).join('')}</div></div>
  </div>
  <div class="set-group"><h3>🔄 데이터</h3>
    ${row('자동 새로고침', '앱을 보고 있을 때만', sel('refresh', [[60, '1분마다'], [300, '5분마다'], [0, '끄기']]))}
    ${row('열품타 키', '', '<button class="btn" id="sKey">키 바꾸기</button>')}
    ${row('저장된 기록', '폰에 저장된 기록을 지우고 처음부터 다시 받아요', '<button class="btn" id="sReset">다시 받기</button>')}
    ${row('설정 초기화', '목표·과목 목표·계획은 그대로', '<button class="btn" id="sDefault">기본값으로</button>')}
  </div>`;
  const redraw = () => { renderSettings(); if (raw) show(); };
  $('setBody').querySelectorAll('[data-rest]').forEach(b => b.onclick = () => {
    const R = (SET.restDays || []).filter(w => w !== b.dataset.rest); if (!b.classList.contains('on')) R.push(b.dataset.rest);
    saveSet({ restDays: R.slice(-3) }); redraw(); if (data) render(data);
  });
  $('setBody').querySelectorAll('.pills[data-k]').forEach(p => p.querySelectorAll('button').forEach(b => b.onclick = () => {
    const k = p.dataset.k, v = b.dataset.v; saveSet({ [k]: v === 'true' ? true : v === 'false' ? false : v }); redraw(); if (data) render(data);
  }));
  $('setBody').querySelectorAll('select[data-k]').forEach(x => x.onchange = () => { saveSet({ [x.dataset.k]: Number(x.value) }); redraw(); });
  $('setBody').querySelectorAll('[data-meal]').forEach(x => x.onchange = () => {
    const M = JSON.parse(JSON.stringify(SET.meals || SET_DEFAULT.meals)), k = x.dataset.meal, f = x.dataset.f;
    M[k][f] = f === 'on' ? x.checked : Number(x.value); saveSet({ meals: M }); redraw();
  });
  $('setBody').querySelectorAll('input[data-k]').forEach(x => x.onchange = () => { saveSet({ [x.dataset.k]: x.checked }); redraw(); });
  $('setBody').querySelectorAll('input[data-tile]').forEach(x => x.onchange = () => {
    const h = SET.hidden.filter(i => i !== x.dataset.tile); if (!x.checked) h.push(x.dataset.tile); saveSet({ hidden: h });
  });
  ['sDayH', 'sDayM', 'sWeekH'].forEach(id => $(id).onchange = () => {
    const n = i => Math.max(0, Number($(i).value) || 0);
    localStorage.setItem('yp-goals', JSON.stringify({ daily: n('sDayH') * 60 + n('sDayM'), weekly: n('sWeekH') * 60 }));
    if (raw) show();
  });
  $('setBody').querySelectorAll('.swatches button').forEach(b => b.onclick = () => { saveSet({ colors: Object.assign({}, SET.colors, { [b.dataset.sub]: b.dataset.c }) }); redraw(); });
  $('setBody').querySelectorAll('[data-creset]').forEach(b => b.onclick = () => { const c = Object.assign({}, SET.colors); delete c[b.dataset.creset]; saveSet({ colors: c }); redraw(); });
  // 홈 칸 순서: ☰ 잡고 끌기 (손가락·마우스 모두)
  $('tileList').querySelectorAll('.handle').forEach(hd => {
    hd.onpointerdown = e => {
      e.preventDefault();
      const row = hd.closest('.set-row'), list = $('tileList');
      row.classList.add('dragging'); hd.setPointerCapture(e.pointerId);
      hd.onpointermove = ev => {
        const others = [...list.children].filter(r => r !== row);
        const after = others.find(r => { const b = r.getBoundingClientRect(); return ev.clientY < b.top + b.height / 2; });
        after ? list.insertBefore(row, after) : list.appendChild(row);
      };
      hd.onpointerup = hd.onpointercancel = () => {
        hd.onpointermove = null; row.classList.remove('dragging');
        saveSet({ order: [...list.children].map(r => r.dataset.id) });
      };
    };
  });
  $('sKey').onclick = () => askKey('');
  $('sReset').onclick = () => { localStorage.removeItem('yp-raw'); raw = null; location.hash = ''; load(true); };
  $('sDefault').onclick = () => { SET = Object.assign({}, SET_DEFAULT, { hidden: [], order: [], chOff: [] }); localStorage.removeItem('yp-settings'); applySet(); redraw(); };
}
function route() {
  const id = location.hash.slice(1), pg = PAGES.find(p => p.id === id);
  document.body.classList.toggle('in-page', !!pg);
  PAGES.forEach(p => $('page-' + p.id).hidden = p !== pg);
  if (pg && pg.seg) { $('page-' + pg.id).querySelector('.page-head').after($('seg')); $('seg').hidden = false; }
  else $('seg').hidden = true;
  window.scrollTo(0, 0);
  animate();
  if (pg && pg.id === 'settings') renderSettings();
  else if (pg && data) render(data);   // 숨겨져 있던 그래프 크기를 다시 맞춤
}
window.addEventListener('hashchange', route);

function renderHome(d) {
  const p = d.period, w = d.week, g = goals();
  const set = (id, t) => { const e = $('gv-' + id); if (e) e.innerHTML = t; };
  const S = (() => { try { return buildSuggestions(d); } catch { return null; } })();
  set('todo', S ? `오늘 제안 ${S.out[S.days[0]].length}개 · 미완 ${S.counts.undone}개` : '');
  set('stats', `${p.days === 1 ? '오늘' : p.days + '일'} ${hm(p.total)} · 이번 주 ${hm(w.total)}`);
  const T = (() => { try { return buildTimetable(d, 1); } catch { return null; } })();
  const myT = ttSaved()[p.end];
  set('timetable', myT && myT.length ? `오늘 ${tclock(myT[0].s)} 시작 · ${myT.length}칸` : T && T.rows.length ? `추천: 내일 ${tclock(T.rows[0].s)} 시작 · ${T.rows.filter(r => !r.rest).length}교시` : '');
  const dg = dayGoal(d, p.end);
  set('goals', isRest(p.end) ? '오늘은 쉬는 날 🌿' : dg ? (p.days === 1 ? `오늘 ${hm(d.today.minutes)} / ${hm(dg)}` : `오늘 ${Math.round(d.today.minutes / dg * 100)}% · 이번 주 ${Math.round(w.total / g.weekly * 100)}%`) : '');
  set('pattern', d.focus && d.focus.sessions ? `평균 집중 ${hm(d.focus.avg_session)}` : '기록 없음');
  const ym = p.end.slice(0, 7), mt = Object.entries(d.wide).filter(([k]) => k.startsWith(ym)).reduce((a, [, v]) => a + v, 0);
  set('calendar', `${+ym.slice(5)}월 ${hm(mt)}`);
  set('cheer', esc(cheerToday(d).split('.')[0]) + '.');
  set('rank', d.ranking && d.ranking.category ? `${esc(d.ranking.category_name || '분야')} ${d.ranking.category.rank.toLocaleString()}위` : '');
  renderChallenges(d, S, T);
}

// ---- 도전과제: 칸마다 목표치를 정하고, 지금 얼마나 왔는지 가로 막대로
function challengesFor(d, S, T) {
  const p = d.period, w = d.week, g = goals(), H = d.habits, out = {};
  out.stats = p.days === 1 ? { k: '오늘 공부 목표', cur: d.today.minutes, goal: dayGoal(d, p.end), fmt: hm } : { k: '이번 주 공부 목표', cur: w.total, goal: g.weekly, fmt: hm };
  const items = (d.todos && d.todos.items) || [];
  const wkStart = addDays(p.end, -6), recent = items.filter(x => String(x.date || '').slice(0, 10) >= wkStart);
  if (recent.length) out.todo = { k: `최근 7일 할 일 완료 ${SET.todoRate}%`, cur: recent.filter(isDoneTodo).length, goal: Math.ceil(recent.length * SET.todoRate / 100), fmt: v => v + '개' };
  const ex = execFor(d, p.end);   // 시간표 = 오늘 내 시간표를 얼마나 했는지
  if (ex) out.timetable = { k: '오늘 내 시간표 실행', cur: ex.done, goal: ex.total, fmt: hm };
  if (dayGoal(d, p.end)) out.goals = { k: '오늘 공부 목표', cur: d.today.minutes, goal: dayGoal(d, p.end), fmt: hm };
  const FC = focusCountFor(d); if (FC) out.pattern = { k: `${hm(FC.L)} 이상 집중 ${p.days === 1 ? '오늘' : p.days + '일'} ${FC.goal}번`, cur: FC.cur, goal: FC.goal, fmt: v => v + '번' };
  const ym = p.end.slice(0, 7), mt = Object.entries(d.wide).filter(([k]) => k.startsWith(ym)).reduce((a, [, v]) => a + v, 0);
  const dim = new Date(+ym.slice(0, 4), +ym.slice(5), 0).getDate();
  if (SET.monthGoal) out.calendar = { k: `${+ym.slice(5)}월 목표`, cur: mt, goal: SET.monthGoal * 60, fmt: hm };
  else if (g.daily) out.calendar = { k: `${+ym.slice(5)}월 목표 (하루 ${hm(g.daily)} × ${dim}일)`, cur: mt, goal: g.daily * dim, fmt: hm };
  const rc = d.ranking && (d.ranking.category || d.ranking.overall);
  if (rc && rc.total) {
    const beat = Math.round((1 - rc.rank / rc.total) * 100);
    out.rank = { k: `목표: 상위 ${SET.rankTop}% 안에 들기`, cur: beat, goal: 100 - SET.rankTop, fmt: v => v + '%', cl: `상위 ${100 - beat}%`, gl: `상위 ${SET.rankTop}%` };
  }
  (SET.chOff || []).forEach(k => delete out[k]);
  return out;
}
function chBar(c, big) {
  const r = c.goal ? Math.min(1, c.cur / c.goal) : 0, ok = c.cur >= c.goal;
  const left = c.cl ? `${c.cl}` : c.fmt(c.cur);
  return `<div class="ch${ok ? ' done' : ''}">${big ? `<div class="ch-k">${big === 'row' ? '🏁 ' : '🏁 도전과제 · '}${esc(c.k)}</div>` : ''}
    <div class="ch-top"><span><b>${left}</b> / ${c.gl || c.fmt(c.goal)}</span><span>${ok ? '달성 ✓' : Math.round(r * 100) + '%'}</span></div>
    <div class="ch-track" role="progressbar" aria-valuenow="${Math.round(r * 100)}" aria-valuemin="0" aria-valuemax="100" aria-label="${esc(c.k)}"><i style="width:${Math.max(r * 100, r > 0 ? 3 : 0)}%"></i></div></div>`;
}
function renderChallenges(d, S, T) {
  const C = challengesFor(d, S, T);
  PAGES.forEach(pg => {
    const c = C[pg.id], tile = $('gv-' + pg.id), box = $('pch-' + pg.id);
    if (tile) { const old = tile.parentNode.querySelector('.ch'); if (old) old.remove(); if (c) tile.insertAdjacentHTML('afterend', chBar(c)); }
    if (box) box.hidden = true;   // 도전과제는 목표 카드 한곳에 모아 보여 줌
  });
}

$('refresh').onclick = () => load(true);
document.querySelectorAll('#seg button').forEach(b => {
  b.classList.toggle('on', Number(b.dataset.d) === days);
  b.onclick = () => {
    days = Number(b.dataset.d);
    localStorage.setItem('yp-range', days);
    document.querySelectorAll('#seg button').forEach(x => x.classList.toggle('on', x === b));
    if (raw) show(); else load(false);
  };
});
document.addEventListener('visibilitychange', () => { if (!document.hidden) load(false); });
document.addEventListener('click', e => { if (!e.target.classList.contains('hit')) document.querySelectorAll('.tip').forEach(t => t.classList.remove('show')); });
let lastAuto = Date.now();
setInterval(() => { if (SET.refresh && !document.hidden && Date.now() - lastAuto >= SET.refresh * 1000 - 500) { lastAuto = Date.now(); load(true); } }, 15e3);

// 앱을 열면 마지막으로 받은 기록을 바로 보여 주고, 새 기록을 받아 오면 바꿔 그림
try { const saved = JSON.parse(localStorage.getItem('yp-raw') || 'null'); if (saved && !DEMO) { raw = saved; show(); raw.at = 0; } } catch {}
route();
load(false);

// 오프라인: 한 번 연 뒤에는 인터넷이 없어도 화면이 열림 (새 버전이 깔리면 한 번 새로 고침)
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  const had = !!navigator.serviceWorker.controller;
  let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !reloaded) { reloaded = true; location.reload(); } });
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
