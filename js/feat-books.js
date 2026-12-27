// 교재 5권 미리 넣기: Yoon이 앱에서 입력하지 않아도 교재 진도표·할 일 제안에 목차대로 바로 뜸
// - 김영편입 문법이론 · 30 CODE 구문독해 · MD 33000 · MD 수능 (booktoc.js 목차 사용)
// - 장황수학 THE 개념 시리즈 목차를 BOOK_TOC 에 더함 (Chapter = 김영편입 교재 소개 목차, 작은 단계 = 인강 순서, 2026-12 확인)
// - 한 번 넣은 책은 yp-books-seed 에 적어 둠 → 지우면 다시 안 생김
(() => {
  const L = (arr, unit) => arr.map((t, i) => [unit === '강' ? `${i + 1}강` : `${unit} ${i + 1}`, t]);

  // MD VOCA 수능: 앱 단어장(vocab/words.json 'MD 수능' 60챕터)과 같은 단위. 어휘 학습에서 한 챕터를 다 넘기면 같은 번호가 체크됨
  BOOK_TOC['md-suneung'] = Object.assign({}, BOOK_TOC['md-suneung'], {
    items: [...Array(60)].map((_, i) => [`Day ${i + 1}`, `${i + 1}챕터`]),
    note: '어휘 학습의 MD 수능 1~60챕터와 같은 번호예요.', guess: false,
  });

  // MD VOCA 33000 (문덕·지수, 2021 개정판 전2권): 본권 Part Ⅰ 주요 접두어편 1~42강 + Part Ⅱ 기타 접두어편 43~45강
  // 출처: 편입N(문덕 교수 학원) 교재 목차. 보카바이블(허민)과는 다른 책. Part Ⅲ 기본 어휘편·실력팩은 강 번호가 없어 뺌
  BOOK_TOC['md-33000'] = Object.assign({}, BOOK_TOC['md-33000'], {
    name: 'MD VOCA 33000',
    items: ['AB (abdicate~avert)', 'AD (abandon~acquit)', 'AD (addict~adverse)', 'AD (advert~amenable)', 'AD (annex~arbitrary)', 'AD (arraign~famish)',
      'AN·A·ANT (adamant~antiseptic)', 'BE·BENE (befall~bounteous)', 'CIRCUM·COM (circuit~commodious)', 'COM (commonplace~compunction)', 'COM (concede~conglomerate)',
      'COM (congregate~contemn)', 'COM (convert~convoy)', 'CONTRA·DE (contraband~defer)', 'DE (defile~depredate)', 'DE (depress~detrimental)', 'DE·DIS (deviate~disorient)',
      'DIS (disparage~divulge)', 'EN (embargo~enhance)', 'EN·EPI (enjoin~epoch)', 'EX (allege~evaporate)', 'EX (evoke~scourge)', 'IN 부정 (enmity~impudent)',
      'IN 부정 (impunity~infinitesimal)', 'IN 부정 (infirm~irrevocable)', 'IN 안 (ambush~incarnate)', 'IN 안 (incense~inhale)', 'IN 안 (inherent~irrigate)',
      'INTER·MAL·MIS (entertain~misuse)', 'OB (hostage~ostentatious)', 'OVER (overall~overwhelm)', 'OUT·PARA (outburst~paraphrase)', 'PER (peremptory~pervert)',
      'PRE (precept~prevail)', 'PRO (proclivity~prosecute)', 'PRO·RE (prospective~recompense)', 'RE (reconcile~remnant)', 'RE (remonstrate~revise)',
      'SE·SUB (seclude~susceptible)', 'SUPER·TRANS (superb~trespass)', 'UN (unarmed~unscrupulous)', 'UN·UNDER·UP (unseemly~uproot)',
      'AMBI·DIA (ambiguous~dialectic)', 'EU·MONO (eulogy, monotony)', 'MULTI·WITH (multiloquent~withstand)']
      .map((t, i) => [`${i + 1}강`, (i < 42 ? 'Part Ⅰ 주요 접두어 ' : 'Part Ⅱ 기타 접두어 ') + t]),
    note: '본권 Part Ⅰ 주요 접두어편(1~42강) · Part Ⅱ 기타 접두어편(43~45강). Part Ⅲ 기본 어휘편과 실력팩은 따로 넣어 주세요.',
  });

  // 수학: 출판사(김영편입) 교재 소개의 Chapter 이름은 확인, Chapter 안의 작은 단계는 장황 교수 인강 순서로 나눔(추정)
  const S = { by: '장황수학 · 김영편입', sub: '수학', unit: '개' };
  const add = (k, name, chs, note) => {
    const items = []; chs.forEach(([cn, subs], ci) => subs.forEach((t, j) => items.push([`Ch${ci + 1}-${j + 1}`, `Ch${ci + 1} ${cn} · ${t}`])));
    BOOK_TOC[k] = Object.assign({ name, items, note }, S);
  };
  add('jh-diff', 'THE 개념 미분학', [
    ['함수', ['함수 기초 정리 (1)', '함수 기초 정리 (2)', '극한과 입실론-델타', '역삼각함수', 'Ch1 문제풀이']],
    ['미분', ['연속과 미분가능성', '여러 가지 함수의 미분법', '여러 가지 곡선', '고계도함수']],
    ['여러 가지 정리', ['로피탈 정리', '로피탈 정리 문제', 'Ch3 문제풀이', '평균값 정리']],
    ['미분의 응용', ['그래프 개형', '최적화·속도와 가속도·점근선', 'Ch4 심화 문제']]], '4 Chapter: 함수 · 미분 · 여러 가지 정리 · 미분의 응용');
  add('jh-integ', 'THE 개념 적분학', [
    ['적분법', ['미적분학의 기본정리', '적분법 (1)', '적분법 (2)', '적분법 (3)·Ch1 심화']],
    ['정적분', ['정적분', '여러 가지 정리', 'Ch2 문제풀이']],
    ['이상적분', ['이상(특이)적분', '수렴·발산 판정 (1)', '수렴·발산 판정 (2)', 'Ch3 문제풀이']],
    ['극좌표', ['극좌표계', 'Ch4 문제풀이']],
    ['적분의 응용', ['넓이 (1)', '넓이 (2)', '곡선의 길이', '부피', '겉넓이', 'Ch5 심화 문제']]], '5 Chapter: 적분법 · 정적분 · 이상적분 · 극좌표 · 적분의 응용');
  add('jh-series', 'THE 개념 급수', [
    ['무한급수', ['수렴·발산 판정 (1)', '수렴·발산 판정 (2)', 'Ch1 문제풀이']],
    ['Taylor 급수 및 Maclaurin 급수', ['Taylor·Maclaurin 급수', 'Ch2 문제풀이 (1)', 'Ch2 문제풀이 (2)', 'Ch2 심화 문제']]], '2 Chapter: 무한급수 · Taylor 급수 및 Maclaurin 급수');
  add('jh-linear', 'THE 개념 선형대수', [
    ['벡터', ['벡터의 정의와 내적', '벡터의 외적', '외적의 성질, 직선과 평면', '공간에서의 거리', '정사면체·Ch1 유형 문제', 'Ch1 유형 문제 마무리']],
    ['행렬', ['행렬의 정의와 연산', '행렬의 정리·명제, 행렬의 종류', '행렬식의 정의와 성질', '스칼라 삼중적과 rank', '역행렬의 정의와 성질', '기본행렬과 해 구하기', 'LU분해·Ch2 유형 문제', 'Ch2 유형 문제 마무리']],
    ['벡터공간과 선형사상', ['벡터공간과 부분공간', '일차종속·독립과 기저', '기저와 좌표', '내적공간, 행공간·열공간·영공간', '직교여공간, 그램-슈미트 직교화', '직교기저 활용, 선형변환', '선형사상과 표준행렬', 'Ch3 유형 문제']],
    ['고유치, 고유벡터', ['고유치·고유벡터의 정의와 성질', '케일리-해밀턴 정리, 닮은행렬', '대각화, 조르단 표준형, 직교대각화', '스펙트럼분해, 회전행렬, 축회전', '주축정리와 최대·최소', '양정치 행렬·Ch4 유형 문제', 'Ch4 문제 마무리']],
    ['선형변환의 표현행렬과 추이행렬', ['표현행렬', '표현행렬과 기저변환(추이)행렬', '사영 행렬', '반사 행렬·Ch5 유형 문제']]], '5 Chapter: 벡터 · 행렬 · 벡터공간과 선형사상 · 고유치, 고유벡터 · 선형변환의 표현행렬과 추이행렬');
  add('jh-multi', 'THE 개념 다변수미적분', [
    ['다변수 함수의 극한, 연속, 미분', ['이변수함수의 극한과 연속', '편도함수의 정의', '고계편도함수', '전미분', '합성함수·음함수 미분법', '방향도함수와 최대·최소', 'Ch1 유형 문제']],
    ['공간도형의 방정식', ['벡터함수의 직선과 평면', '경도, 곡면의 접평면·법선', '곡률과 곡률원', 'T·N·B 벡터', 'Ch2 유형 문제']],
    ['이변수 함수의 극대와 극소 / 라그랑주 승수법', ['극대와 극소', '최대·최소, 라그랑주 승수법', '라그랑주 승수법 문제', 'Ch3 유형 문제']],
    ['이변수 함수의 적분', ['이차곡면', '이중적분의 정의와 계산', '변수변환 (1)', '변수변환 (2)', '극좌표계의 이중적분', 'Ch4 유형 문제 (1)', 'Ch4 유형 문제 (2)', 'Ch4 문제 마무리']],
    ['여러 가지 중적분', ['이중적분으로 부피', '부피와 곡면적', '곡면적, 삼중적분의 정의', '직교·원주좌표계 삼중적분', '구면좌표계 삼중적분', '구면좌표계와 중심좌표', 'Ch5 유형 문제 (1)', 'Ch5 유형 문제 (2)', '토러스·Ch5 마무리']],
    ['선적분 및 면적분', ['벡터함수와 보존적 벡터장', '스칼라·벡터함수의 선적분', '벡터함수의 선적분 (2)', '특이점을 포함한 선적분', '스칼라 함수의 면적분', '벡터함수의 면적분', '스톡스 정리', 'Ch6 유형 문제 (1)', 'Ch6 유형 문제 (2)']]],
    '6 Chapter: 극한·연속·미분 · 공간도형 · 극대극소/라그랑주 · 이변수 적분 · 중적분 · 선적분·면적분');
  add('jh-eng', 'THE 개념 공학수학', [
    ['미분방정식', ['1계 미분방정식 (1)', '1계 미분방정식 (2)', '직교궤적, 해의 존재와 유일성', '상수계수 미분방정식', '코시-오일러 방정식', '연산자법·미정계수법', 'RLC 회로', '론스키안', '급수해', '프로베니우스 방법', '연립 미분방정식', '베셀·르장드르 방정식']],
    ['Laplace 변환', ['Laplace 변환 (1)', 'Laplace 변환 (2) 추가 공식', '특수함수의 변환, 임펄스 함수', '합성곱, 이상적분 응용', '행렬지수함수']],
    ['Fourier 급수', ['Fourier 급수', 'Fourier 적분과 변환', '복소 Fourier 급수', '전체 심화 문제 (1)', '전체 심화 문제 (2)']]], '3 Chapter: 미분방정식 · Laplace 변환 · Fourier 급수');
  // 미리 넣을 책: [목차 키, 하루 분량] → 마감일 = 시작일 + 전체 ÷ 하루 분량 (나중에 '수정'에서 바꿀 수 있음)
  // 수학은 한 권씩: 앞 책을 다 끝내면(또는 지우면) 다음 책이 진도표·할 일 제안에 들어옴 (yp-books-queue)
  const SEED = [['kim-grammar', 2], ['kim-code30', 2], ['md-33000', 1], ['md-suneung', 1], ['jh-diff', 1]];
  const CHAIN = [['jh-integ', 1, 'jh-diff'], ['jh-series', 1, 'jh-integ'], ['jh-linear', 1, 'jh-series'], ['jh-multi', 1, 'jh-linear'], ['jh-eng', 1, 'jh-multi']];
  const norm = s => String(s || '').replace(/\s/g, '').toLowerCase();
  const has = (B, k) => B.find(b => b.toc === k || norm(b.name) === norm(BOOK_TOC[k].name));
  const mk = (k, per, start) => { const P = BOOK_TOC[k], total = P.items.length, due = addDays(start, Math.ceil(total / per));
    return { id: xUid(), name: P.name.slice(0, 30), sub: P.sub, unit: P.unit, total, done: 0, due, rev: P.sub === '단어', round: 1, rounds: [], start, log: [], plan: { from: start, done: 0, due }, toc: k, seeded: true }; };
  // 대기 중인 수학 책 꺼내기: 앞 책이 없거나 다 끝났으면 오늘부터 시작
  window.fbkAdvance = today => {
    let Q = xGet('yp-books-queue', []), B = xGet('yp-books', []), ch = false;
    while (Q.length) {
      const [k, per, after] = Q[0], A = has(B, after);
      if (A && A.done < A.total) break;
      Q.shift(); ch = true;
      if (!has(B, k)) B.push(mk(k, per, today));
    }
    if (ch) { xSet('yp-books', B); xSet('yp-books-queue', Q); }
    return ch;
  };
  try {
    const ymd = t => { const x = new Date(t - 5 * 3600e3); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };   // 하루는 새벽 5시 시작
    const today = ymd(Date.now()), seen = xGet('yp-books-seed', []), B = xGet('yp-books', []), Q = xGet('yp-books-queue', []);
    let changed = false;
    SEED.forEach(([k, per]) => {
      if (seen.includes(k)) return; seen.push(k); changed = true;
      if (!has(B, k)) B.push(mk(k, per, today));   // 이미 직접 넣은 책은 그대로
    });
    CHAIN.forEach(c => { if (seen.includes(c[0])) return; seen.push(c[0]); changed = true; Q.push(c); });
    B.forEach(b => { if (b.seeded && b.toc === 'md-33000' && b.name === 'MD Vocabulary 33000') { b.name = 'MD VOCA 33000'; changed = true; } });   // 이름만 책 표지대로
    // 처음에 추정(50)으로 넣은 MD 수능은 단어장에 맞춰 60으로 (한 기록은 그대로)
    B.forEach(b => { if (b.seeded && b.toc === 'md-suneung' && b.total === 50) { b.total = 60; changed = true; } });
    if (changed) { xSet('yp-books', B); xSet('yp-books-seed', seen); xSet('yp-books-queue', Q); }
    fbkAdvance(today);
  } catch (e) { console.warn(e); }
})();

// 렌더 때마다 다음 수학 책 차례인지 확인 + 교재 진도표 아래에 '다음 차례' 줄
if (typeof renderBooks === 'function') {
  const fbkRenderBooks0 = renderBooks;
  renderBooks = function (d) {
    if (d && d.period) fbkAdvance(d.period.end);
    fbkRenderBooks0.apply(this, arguments);
    const box = $('bookBody'), Q = xGet('yp-books-queue', []); if (!box || !Q.length) return;
    const nm = k => esc(BOOK_TOC[k].name.replace('THE 개념 ', ''));
    const add = box.querySelector('#bkAdd'), row = add && add.parentElement;
    const html = `<div class="bk-sub" style="margin-top:10px">🔒 다음 수학 교재: <b>${nm(Q[0][0])}</b>${Q.length > 1 ? ' → ' + Q.slice(1).map(q => nm(q[0])).join(' → ') : ''}<br><small style="color:var(--mute)">${nm(Q[0][2])}을 다 끝내면 진도표와 할 일 제안에 들어와요.</small></div>`;
    if (row) row.insertAdjacentHTML('beforebegin', html); else box.insertAdjacentHTML('beforeend', html);
  };
}
// 화면 그리기 전에 먼저 확인 (할 일 제안이 같은 화면에서 바로 바뀌게)
if (typeof render === 'function') {
  const fbkRender0 = render;
  render = function (d) { try { if (d && d.period) fbkAdvance(d.period.end); } catch (e) { console.warn(e); } return fbkRender0.apply(this, arguments); };
}
