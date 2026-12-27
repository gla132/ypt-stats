// ✏️ 타이머 기록 고치기 (Yoon 2026-12-27: 지난날 기록도 추가·수정·삭제)
// - 📊 기록 › 통계 카드. 앱 타이머 기록(yp-auto 의 src 'tm')만 다룸. 열품타 서버 기록은 읽기 전용이라 그대로
// - 하루는 새벽 5시 기준: 5시 전 시각은 고른 날의 다음 날 새벽으로 봄
// - atList/atSave(feat-autotime)를 그대로 써서, 120일 지난 날은 저장이 안 되므로 날짜도 120일까지만 고름
const TE_MAX = 16 * 3600e3;   // 한 덩어리가 이보다 길면 시각을 잘못 넣은 것으로 봄
let teDate = '', teSig = '';

const teToday = () => atDayOf(Date.now());
const teTime = ms => new Date(ms + KST).toISOString().slice(11, 16);   // 한국 시각 HH:MM
const teMs = (date, hhmm) => Date.parse(`${date}T${hhmm}:00+09:00`) + (Number(hhmm.slice(0, 2)) < DAY_START ? 86400e3 : 0);
// 고른 날 + 시작·끝 글자 → {s, e} 또는 {err}. old 가 있으면 안 바꾼 칸은 초까지 그대로 둠
function teRange(date, a, b, old) {
  if (!a || !b) return { err: '시작과 끝 시각을 넣어 주세요' };
  const s = old && a === teTime(old.s) ? old.s : teMs(date, a);
  let e = old && b === teTime(old.e) ? old.e : teMs(date, b);
  if (e <= s && e + 86400e3 - s <= TE_MAX) e += 86400e3;   // 새벽 5시를 넘긴 덩어리
  if (e - s < 60e3 || e - s > TE_MAX) return { err: '끝이 시작보다 늦어야 해요' };
  if (e > Date.now()) return { err: '아직 안 지난 시각이에요' };
  return { s, e };
}
const teList = date => atList().filter(x => x.src === 'tm' && atDayOf(x.s) === date).sort((a, b) => a.s - b.s);

function teRow(x) {
  const subs = tmSubjects(), sub = x ? x.sub : subs[0];
  if (!subs.includes(sub)) subs.push(sub);
  return `<div class="te-row"${x ? ` data-te-s="${x.s}" data-te-e="${x.e}"` : ' data-te-new'}>
    <select aria-label="과목">${subs.map(n => `<option${n === sub ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select>
    <div class="te-times"><input type="time" aria-label="시작 시각" value="${x ? teTime(x.s) : ''}"><span>~</span><input type="time" aria-label="끝 시각" value="${x ? teTime(x.e) : ''}"></div>
    <div class="te-act"><span class="te-len">${x ? hm(Math.round((x.e - x.s) / 60e3)) : '새 기록'}</span>
      ${x ? '<button type="button" class="linkbtn te-del" data-te-del>삭제</button>' : ''}<button type="button" class="btn" data-te-save>${x ? '저장' : '더하기'}</button></div>
  </div>`;
}
// 그날 기록이 달라졌을 때만 다시 그림 (통계가 다시 그려져도 넣던 시각이 안 지워지게)
function teDraw(force) {
  const body = document.getElementById('teBody'); if (!body) return;
  if (!teDate) teDate = addDays(teToday(), -1);   // 처음엔 어제
  const L = teList(teDate), sig = teDate + JSON.stringify(L) + tmSubjects().join();
  if (!force && sig === teSig) return;
  teSig = sig;
  const d = document.getElementById('teDate');
  d.value = teDate; d.max = teToday(); d.min = addDays(teToday(), -(AT_KEEP_DAYS - 2));
  body.innerHTML = (L.length ? L.map(teRow).join('') : '<p class="mute">이 날은 타이머 기록이 없어요</p>') + '<div class="te-h">＋ 빠진 시간 더하기</div>' + teRow(null);
}
function teSay(t) { const el = document.getElementById('teMsg'); if (el) el.textContent = t; }
function teDone(list, msg) {
  atSave(list);
  teDraw(true); teSay(msg);
  atLine(); atRedraw();
  if (typeof tmDraw === 'function') tmDraw();
  if (typeof pushDay === 'function') pushDay(true);
}
const teIndex = (list, row) => list.findIndex(x => x.src === 'tm' && x.s === Number(row.dataset.teS) && x.e === Number(row.dataset.teE));
function teSave(row) {
  const list = atList(), isNew = row.hasAttribute('data-te-new'), i = isNew ? -1 : teIndex(list, row);
  if (!isNew && i < 0) { teDraw(true); return teSay('기록이 바뀌었어요. 다시 골라 주세요'); }
  const [a, b] = [...row.querySelectorAll('input[type="time"]')].map(x => x.value);
  const r = teRange(teDate, a, b, isNew ? null : list[i]);
  if (r.err) return teSay(r.err);
  const item = { s: r.s, e: r.e, sub: row.querySelector('select').value, src: 'tm' };
  // 새 기록은 맨 앞에: 맨 뒤 칸은 지금 이어지는 퀴즈 덩어리(atTouch)가 씀
  if (isNew) list.unshift(item); else list[i] = item;
  teDone(list, isNew ? '✓ 더했어요' : '✓ 고쳤어요');
}
function teDel(btn) {
  if (!btn.dataset.sure) { btn.dataset.sure = '1'; btn.textContent = '한 번 더 누르면 삭제'; setTimeout(() => { delete btn.dataset.sure; btn.textContent = '삭제'; }, 3000); return; }
  const list = atList(), i = teIndex(list, btn.closest('.te-row'));
  if (i >= 0) list.splice(i, 1);
  teDone(list, '✓ 지웠어요');
}

(function teCard() {
  if (document.getElementById('secTmEdit')) return;
  document.body.insertAdjacentHTML('beforeend', `<section data-page="stats" data-ord="0.75" class="card" id="secTmEdit" data-hk="타이머 기록 고치기"><h2>✏️ 타이머 기록 고치기</h2>
    <details id="teBox"><summary>지난날 기록 추가·수정·삭제</summary>
      <label class="te-date">날짜 <input type="date" id="teDate"></label>
      <div id="teBody"></div>
      <p id="teMsg" class="te-msg" role="status"></p>
      <p class="mute te-note">앱 타이머 기록만 고쳐요(열품타 기록은 그대로). 하루는 새벽 5시부터라, 5시 전 시각은 그날 밤으로 봐요.</p>
    </details></section>`);
  const sec = document.getElementById('secTmEdit');
  document.getElementById('teBox').addEventListener('toggle', () => teDraw());
  document.getElementById('teDate').addEventListener('change', e => { teDate = e.target.value || ''; teSay(''); teDraw(true); });
  sec.addEventListener('click', e => {
    const s = e.target.closest('[data-te-save]'); if (s) return teSave(s.closest('.te-row'));
    const d = e.target.closest('[data-te-del]'); if (d) teDel(d);
  });
  if (typeof render === 'function') {
    const _teRender = render;
    render = function () { const r = _teRender.apply(this, arguments); try { if (document.getElementById('teBox').open) teDraw(); } catch (e) { console.warn(e); } return r; };
  }
})();
