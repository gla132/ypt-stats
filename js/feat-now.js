// 기능: 열품타로 공부 중일 때, 그 과목 오늘 할 일을 홈 맨 위에 (바로 체크)
const nowNorm = s => String(s || '').replace(/\s+/g, '').toLowerCase();
function nowSubMatch(a, b) { a = nowNorm(a); b = nowNorm(b); return !!a && !!b && (a === b || a.includes(b) || b.includes(a)); }
function nowElapsed(t) {   // 지금 이어지는 공부가 몇 분째인지 (기록에 아직 안 들어간 시간)
  const rec = (t.blocks || []).reduce((x, b) => x + b.minutes, 0);
  return Math.max(0, t.minutes - rec);
}
function nowTodoCard() {
  let box = $('nowTodo');
  if (!box) {
    const hero = document.querySelector('section.hero'); if (!hero) return null;
    hero.insertAdjacentHTML('beforebegin', '<section class="card now-todo" id="nowTodo" data-hk="공부 중 할 일" hidden></section>');
    box = $('nowTodo');
  }
  return box;
}
function renderNowTodo(d) {
  const box = nowTodoCard(); if (!box) return;
  const t = d.today, cur = t.current_subject;
  if (!t.is_studying || !cur || t.date !== d.period.end) { box.hidden = true; box.innerHTML = ''; return; }
  const all = todayItems(d).filter(x => nowSubMatch(x.sub, cur)), left = all.filter(x => !x.done), done = all.length - left.length;
  const el = nowElapsed(t), col = subjectColor(cur);
  const head = `<div class="nt-head"><span class="live">${esc(cur)} 공부 중</span>${el ? `<small>${hm(el)}째</small>` : ''}<a class="nt-all" href="#todo">할 일 전체 ›</a></div>`;
  let body;
  if (left.length) {
    body = `<div class="nt-sub"><i class="dot" style="background:${col}"></i> 지금 할 ${esc(cur)} 할 일 <b>${left.length}개</b>${done ? ` <small>· ${done}개 끝</small>` : ''}</div>` +
      left.slice(0, 4).map(it => itemRow(it, false)).join('') +
      (left.length > 4 ? `<div class="nt-more">그리고 ${left.length - 4}개 더 · <a href="#todo">할 일에서 보기</a></div>` : '');
  } else if (done) {
    body = `<div class="nt-sub">✓ 오늘 ${esc(cur)} 할 일 ${done}개를 다 했어요. 지금 하는 공부도 기록되고 있어요.</div>`;
  } else {
    body = `<div class="nt-sub">오늘 ${esc(cur)} 할 일이 아직 없어요. 지금 하는 걸 적어 두면 바로 체크할 수 있어요.</div>`;
  }
  body += `<form class="nt-add" id="ntAdd"><input id="ntIn" placeholder="${esc(cur)} 할 일 빨리 넣기 (예: 기출 10문제)" maxlength="60" enterkeyhint="done"><button class="btn" type="submit">넣기</button></form>`;
  box.innerHTML = head + body;
  box.style.setProperty('--nt', col);
  box.hidden = false;
  bindItems(box, d, all);
  $('ntAdd').onsubmit = e => {
    e.preventDefault();
    const v = $('ntIn').value.trim(); if (!v) return;
    const p = myPlan(), end = d.period.end; p[end] = p[end] || [];
    if (!p[end].some(x => x.title === v)) p[end].push({ title: v, subject: cur, done: false });
    savePlan(p); if (data) render(data);
  };
}
// 오늘 할 일 그리는 renderMore 뒤에 붙여서 같이 다시 그림 (다른 파일은 건드리지 않음)
if (typeof renderMore === 'function') {
  const _renderMoreNow = renderMore;
  renderMore = function (d) { _renderMoreNow(d); try { renderNowTodo(d); } catch (e) { console.error(e); } if (typeof applyHidden === 'function') applyHidden(); };
}
