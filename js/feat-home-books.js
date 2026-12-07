// 홈 '오늘 한눈에'에 📚 오늘 진도 줄: 교재 진도표의 오늘 분량(+단어 테스트)을 홈에서 바로 체크
// - 교재 줄은 여기로 옮기고, '오늘 할 일' 3줄에는 교재 말고 다른 할 일을 보여 줌 (같은 줄이 두 번 안 나오게)
// - ✏️ 편집에서 순서·숨기기 가능 (ui-home.js HC_ROWS 에 'books' 추가)
(() => {
  if (typeof renderHomeCard !== 'function') return;
  const isBk = it => it.src === 'book' || it.src === 'test';
  if (typeof HC_ROWS !== 'undefined' && !HC_ROWS.some(r => r[0] === 'books')) {
    const i = HC_ROWS.findIndex(r => r[0] === 'todo');
    HC_ROWS.splice(i < 0 ? HC_ROWS.length : i + 1, 0, ['books', '📚 오늘 진도', b => b.querySelector(':scope > .hc-books')]);
  }
  const fhbHtml = bk => {
    const left = bk.filter(x => !x.done), main = bk.filter(x => x.src === 'book'), mainLeft = main.filter(x => !x.done);
    const sum = mainLeft.length ? `<b>${mainLeft.length}권</b> 남음 · ${main.length - mainLeft.length}/${main.length}` : main.length ? '오늘 분량 다 했어요 ✓' : '';
    return `<div class="hc-sec hc-books"><a class="hc-row" href="#todo"><span class="hc-k">📚 오늘 진도</span><span>${sum}</span><span class="hc-go">›</span></a>
      <div id="hcBooks">${left.map(it => itemRow(it, false)).join('')}</div></div>`;
  };
  // 밤(하루 마무리 카드)에도 '오늘 할 일' 줄 아래에
  if (typeof nightMerge === 'function') {
    const fhbNight0 = nightMerge;
    nightMerge = function (d) {
      const on = fhbNight0.apply(this, arguments);
      try {
        const nx = on && document.querySelector('#nightCard .night-x');
        if (nx && !nx.querySelector('.hc-books')) {
          const items = todayItems(d), bk = items.filter(isBk);
          if (bk.length) { const a = nx.querySelector('a[href="#todo"]'); (a || nx.firstElementChild).insertAdjacentHTML(a ? 'afterend' : 'beforebegin', fhbHtml(bk)); bindItems($('hcBooks'), d, items); }
        }
      } catch (e) { console.error(e); }
      return on;
    };
  }
  const fhbRender0 = renderHomeCard;
  renderHomeCard = function (d) {
    fhbRender0.apply(this, arguments);
    try {
      const box = $('homeBody'), hc = $('homeCard'); if (!box || !hc || hc.hidden || !d || !d.period) return;
      const items = todayItems(d), bk = items.filter(isBk); if (!bk.length) return;
      // '오늘 할 일' 미리 보기 3줄: 교재 말고 다른 것
      const td = $('hcTodo');
      if (td) { const other = items.filter(x => !x.done && !isBk(x)).slice(0, 3); td.innerHTML = other.map(it => itemRow(it, false)).join(''); bindItems(td, d, items); }
      const html = fhbHtml(bk), todoSec = td && td.closest('.hc-sec');
      if (todoSec) todoSec.insertAdjacentHTML('afterend', html); else box.insertAdjacentHTML('beforeend', html);
      bindItems($('hcBooks'), d, items);
      if (typeof hcArrange === 'function') hcArrange();
    } catch (e) { console.error(e); }
  };
})();
