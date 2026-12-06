// 전역 상태와 설정
const NS = 'http://www.w3.org/2000/svg';
const SLOTS = ['--s1','--s2','--s3','--s4','--s5','--s6'];
let days = Number(localStorage.getItem('yp-range') || 7);
let data = null, loading = false, openSubject = null;

// ---- 설정 (기기에 저장)
const SET_DEFAULT = { font: 'm', clock24: false, refresh: 60, hidden: [], focusGoal: 0, todoRate: 80, rankTop: 30, ttEarliest: 9, ttBreak: 0, ttMeal: true, focusCount: 3, wake: 8, sleep: 1, meals: { b: { on: false, at: 480, len: 30 }, l: { on: true, at: 0, len: 60 }, d: { on: true, at: 0, len: 60 } }, monthGoal: 0, chOff: [], theme: 'auto', compact: false, order: [], colors: {}, tplAuto: true, lightDay: '', lightGoal: 0, slumpHide: '', focusStepAt: '', focusLog: [], restDays: [], rival: '' };
let SET = Object.assign({}, SET_DEFAULT, JSON.parse(localStorage.getItem('yp-settings') || '{}'));
function saveSet(patch) { Object.assign(SET, patch); localStorage.setItem('yp-settings', JSON.stringify(SET)); applySet(); }
const darkMQ = window.matchMedia('(prefers-color-scheme: dark)');
darkMQ.addEventListener && darkMQ.addEventListener('change', () => { if (SET.theme === 'auto') { applySet(); if (typeof data !== 'undefined' && data) render(data); } });
function applySet() {
  const theme = SET.theme === 'auto' ? (darkMQ.matches ? 'dark' : 'light') : SET.theme;
  document.documentElement.dataset.theme = theme;
  const tc = document.querySelector('meta[name=theme-color]'); if (tc) tc.content = theme === 'light' ? '#f3f5fa' : '#0e1420';
  const grid = $('grid');
  if (grid) tileOrder().forEach(id => { const t = grid.querySelector(`[data-go="${id}"]`); if (t) grid.appendChild(t); });
  document.body.style.zoom = { s: 0.9, m: 1, l: 1.12, xl: 1.25 }[SET.font] || 1;
  document.body.classList.toggle('compact', !!SET.compact);
  document.querySelectorAll('#grid .gtile').forEach(t => { t.hidden = SET.hidden.includes(t.dataset.go); t.classList.remove('wide'); });
  const vis = [...document.querySelectorAll('#grid .gtile:not([hidden])')]; if (vis.length % 2) vis[vis.length - 1].classList.add('wide');
  document.querySelectorAll('.axis24').forEach(a => a.innerHTML = [5, 11, 17, 23, 5].map(h => `<span>${ampm(h)}</span>`).join(''));
  const f = document.querySelector('.foot span'); if (f) f.textContent = SET.refresh ? `${SET.refresh / 60}분마다 자동 갱신` : '자동 갱신 끔';
}

function tileOrder() {
  const ids = PAGES.filter(p => !p.noTile).map(p => p.id), o = (SET.order || []).filter(i => ids.includes(i));
  return [...o, ...ids.filter(i => !o.includes(i))];
}

