// 모든 카드 접기 (2026-12-27 Yoon 고름: 12-13 시안 A안)
// - 카드마다 오른쪽 위 44px 접기 버튼, 접으면 제목 한 줄만. 탭마다 '모두 접기 · 모두 펼치기'. 상태는 yp-col-<카드> 에 저장.
const FD_NAMES = { hero: '⏱ 오늘 공부시간', homeCard: '오늘 한눈에', nightCard: '🌙 하루 마무리', slumpCard: '🌱 가벼운 계획', t5Cheer: '💬 오늘의 응원', nowTodo: '📌 지금 할 일', secMonth: '이번 달 결산', secCal: '📅 달력' };
// 이미 한 줄로 접히는 카드(목표)와 작은 순위 칸, 숨긴 카드는 빼기
const fdSkip = s => s.matches('.rank, .ux5-gc, .t5-learn, .t5-gone, .vc') || !!s.parentElement.closest('section.card');
const fdKey = s => s.dataset.col || s.id || (s.classList.contains('hero') ? 'hero' : '');
function fdTitle(s) {
  const k = fdKey(s); if (FD_NAMES[k]) return FD_NAMES[k];
  const h = s.querySelector('h2, h3, .subhead');
  if (h) {
    const c = h.cloneNode(true); c.querySelectorAll('small, button, a, select, input, .q').forEach(x => x.remove());
    const t = c.textContent.replace(/[‹›▾▴▼]/g, '').trim(); if (t) return t;
  }
  return s.getAttribute('aria-label') || '카드';
}
const fdShut = k => localStorage.getItem('yp-col-' + k) === '1';
function fdPaint(s) {
  const b = s.querySelector(':scope > .fold-btn'); if (!b) return;
  const shut = s.classList.contains('collapsed'), t = fdTitle(s), sig = (shut ? '1' : '0') + t;
  if (b.dataset.sig === sig) return;
  b.dataset.sig = sig;
  b.innerHTML = `<span>${shut ? esc(t) : ''}</span><i aria-hidden="true">${shut ? '▾' : '▴'}</i>`;
  b.setAttribute('aria-expanded', String(!shut));
  b.setAttribute('aria-label', `${t} ${shut ? '펼치기' : '접기'}`);
}
function fdSet(s, shut) {
  s.classList.toggle('collapsed', shut);
  localStorage.setItem('yp-col-' + fdKey(s), shut ? '1' : '0');
  fdPaint(s);
}
const fdCards = root => [...root.querySelectorAll('section.card')].filter(s => !fdSkip(s) && fdKey(s));
function fdApply() {
  fdCards(document).forEach(s => {
    if (!s.querySelector(':scope > .fold-btn')) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'fold-btn';
      b.onclick = e => {
        e.stopPropagation();
        const shut = !s.classList.contains('collapsed'); fdSet(s, shut);
        if (!shut && typeof data !== 'undefined' && data) render(data);   // 펼칠 때 그래프 크기 다시 계산
      };
      s.prepend(b); s.classList.add('foldable');
      if (fdShut(fdKey(s))) s.classList.add('collapsed');
    }
    fdPaint(s);
  });
  fdBar();
}
// '모두 접기 · 모두 펼치기': 지금 화면에 카드가 2개 이상일 때만 맨 아래에
function fdBar() {
  let bar = document.getElementById('fdBar');
  if (!bar) {
    const foot = document.querySelector('.foot'); if (!foot) return;
    bar = document.createElement('div'); bar.id = 'fdBar'; bar.className = 'fd-bar';
    bar.innerHTML = '<button type="button" data-fd="1">⤒ 모두 접기</button><button type="button" data-fd="0">⤓ 모두 펼치기</button>';
    bar.querySelectorAll('button').forEach(b => b.onclick = () => {
      const shut = b.dataset.fd === '1';
      fdCards(document).filter(s => s.offsetParent).forEach(s => fdSet(s, shut));
      if (!shut && typeof data !== 'undefined' && data) render(data);
      window.scrollTo(0, 0);
    });
    foot.before(bar);
  }
  const hide = location.hash === '#settings' || fdCards(document).filter(s => s.offsetParent).length < 2;
  if (bar.hidden !== hide) bar.hidden = hide;
}
let fdWait = 0;
const fdLater = () => { if (!fdWait) fdWait = requestAnimationFrame(() => { fdWait = 0; fdApply(); }); };
new MutationObserver(fdLater).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'hidden'] });
addEventListener('hashchange', fdLater);
fdApply();
