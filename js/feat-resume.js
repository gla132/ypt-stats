// 홈 '▶ 이어 하기' (2026-12-27 제안 92): 마지막으로 푼 학습기 단원을 한 번에 다시 엽니다.
// - 저장 키 새로 만들지 않음: 학습기가 쓴 gq2-att(맨 위가 가장 최근)만 읽음. 14일 넘으면 숨김.
// - 열기는 feat-p21.js quizOpenUnit(책, 단원) → 학습기 '이어 풀기'(GQ.flow)
const RS_DAYS = 14;
function rsLast() {
  let att = []; try { att = JSON.parse(localStorage.getItem('gq2-att')) || []; } catch (e) {}
  let a = null; att.forEach(x => { if (x && x.unit && x.ts && (!a || x.ts > a.ts)) a = x; });
  return a && Date.now() - a.ts < RS_DAYS * 864e5 ? a : null;
}
function rsAgo(ts) {
  const m = Math.max(1, Math.round((Date.now() - ts) / 6e4));
  if (m < 60) return m + '분 전';
  if (m < 1440) return Math.round(m / 60) + '시간 전';
  const d = Math.floor(m / 1440); return d === 1 ? '어제' : d + '일 전';
}
function rsDraw() {
  const box = document.querySelector('#homeBody .hp-parts'); if (!box) return;
  let b = box.querySelector('.rs-btn'); const a = rsLast();
  if (!a || typeof quizOpenUnit !== 'function') { if (b) b.remove(); return; }
  if (!b) { b = document.createElement('button'); b.type = 'button'; b.className = 'rs-btn'; const k = box.querySelector('.hp-k'); box.insertBefore(b, k || null); }
  const nm = String(a.unitName || a.unit).replace(/\s+/g, ' ').slice(0, 24);
  b.innerHTML = `<span>▶ 이어 하기 <b>${esc(nm)}</b></span><small>${rsAgo(a.ts)}${a.total ? ` · ${a.score}/${a.total}` : ''}${a.passed ? '' : ' · 아직 통과 전'}</small>`;
  b.onclick = () => quizOpenUnit(a.book || 'kimyoung', a.unit);
}
if (typeof renderHomeCard === 'function') {
  const rs0 = renderHomeCard;
  renderHomeCard = function () { const r = rs0.apply(this, arguments); try { rsDraw(); } catch (e) { console.error(e); } return r; };
}
window.addEventListener('storage', e => { if (e.key === 'gq2-att') { try { rsDraw(); } catch (x) {} } });
