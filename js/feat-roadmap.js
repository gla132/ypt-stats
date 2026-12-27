// 편입 로드맵 기능 (2026-12-08, Yoon이 고른 9개)
//  1 편입 단계 카드 · 2 영어 다음 책 잠금 순서 · 3 단어책 회독 목표 + 숙어 카드(Quizlet 복사/가져오기)
//  4 THE 개념 + THE 단단 짝꿍 · 5 목표 학교(시험 비율 → 과목 목표 추천, 학교별 시험 안내)
//  6·7 편입 일정·모의고사 달력, 기출 체크표 · 8 토익 칸 · 9 학교 시험 기간
// 저장 키: yp-rm(설정), yp-rm-queue·yp-rm-seed(책 순서), yp-rm-done(할 일 체크), yp-rm-pair(짝꿍), yp-rm-past(기출),
//          yp-idiom·yp-idiom-custom·yp-idiom-day(숙어)
Object.assign(BK_NAMES, { 'yp-rm': '편입 로드맵', 'yp-rm-queue': '교재', 'yp-rm-seed': '교재', 'yp-rm-done': '편입 로드맵', 'yp-rm-pair': '교재', 'yp-rm-past': '기출', 'yp-idiom': '숙어', 'yp-idiom-custom': '숙어', 'yp-idiom-day': '숙어' });

// ---------- 자료 (출처는 맨 아래 RM_SRC)
// 학교: e·m = 자연계 필기 영어·수학 비율(모르면 null), d = 2027학년도 일정(올해 시험), ok = 날짜 확인 여부
const RM_SCHOOLS = [
  { id: 'konkuk', name: '건국대', e: 40, m: 60, type: '영어 20문항(40점) + 수학 20문항(60점)', time: '자연계 오후 2시 시작', range: '수학: 미적분학 / 영어: 독해 중심(수능·토익 독해 형식)', sel: '1단계 필기로 7배수 → 2단계 필기 70 + 서류 30',
    d: { apply: ['2026-12-01', '2026-12-03'], exam: '2026-12-24', result: '2027-01-05' }, ok: true, src: 'konkuk' },
  { id: 'yonsei', name: '연세대(서울)', e: 0, m: 100, type: '학과별 과목 조합(수학·물리·화학·생명과학 등), 2~3시간', time: '오전 10시 ~ 오후 1시 안', range: '수학과: 미적분학·벡터해석·선형대수 전 범위', sel: '1단계 필기 100 → 2단계 필기 60 + 서류 40',
    d: { apply: ['2026-12-01', '2026-12-03'], exam: '2026-12-19', result: '2027-02-05' }, ok: true, src: 'yonsei' },
  { id: 'inha', name: '인하대', e: 30, m: 40, type: '영어 + 수학 (문항 수·시간은 고사장 안내 때 공지)', time: '오후 3시 시작', range: '요강에 범위 없음', sel: '영어 30 + 수학 40 + 전적대 학점 30',
    d: { apply: ['2026-12-07', '2026-12-11'], exam: '2027-01-08', result: '2027-02-05' }, ok: true, src: 'inha' },
  { id: 'dongguk', name: '동국대', e: 40, m: 60, type: '영어 20문항 + 수학 20문항, 90분, 5지선다', time: '2027년 1월 (날짜는 요강에서 확인)', range: '수학: 극한·미분·적분·다변수·선형대수·미분방정식(2027 새로 추가) / 영어: 독해·빈칸·어휘숙어·문법', sel: '1단계 필답 100 → 2단계 1단계 70 + 전적대 학점 30',
    d: { applyMonth: '2026-12', examMonth: '2027-01' }, ok: false, src: 'dongguk' },
  { id: 'hanyang', name: '한양대(서울)', e: 40, m: 60, type: '영어 + 수학', time: '요강(2026-12-04 게시)에서 확인', range: '-', sel: '1단계 영어 40 + 수학 60 → 2단계 영어 20 + 수학 50 + 서류 30', d: {}, ok: false, src: 'kimyoung' },
  { id: 'cau', name: '중앙대', e: 0, m: 100, type: '공대: 수학 100 / 경제·통계 등: 수학 가(미적분·통계) 100', time: '요강에서 확인', range: '공학수학2까지 나올 수 있음(학원 멘토 답변)', sel: '수학 100', d: {}, ok: false, src: 'kimyoung' },
  { id: 'sejong', name: '세종대', e: 0, m: 100, type: '수학 100', time: '요강에서 확인', range: '-', sel: '2027부터 1단계 필기 100(5~10배수) → 2단계 1단계 80 + 서류 20', d: {}, ok: false, src: 'veritas' },
  { id: 'khu', name: '경희대', e: 0, m: 80, toeic: true, type: '1단계 공인영어 100 → 2단계 공인영어 20 + 수학 80', time: '요강에서 확인', range: '전자·반도체·생체의공은 2027부터 필기 없음(서류 40 + 공인영어 30 + 학점 30)', sel: '공인영어(토익 등) 점수가 꼭 필요', d: {}, ok: false, src: 'kimyoung' },
  { id: 'mju', name: '명지대', e: null, m: 60, type: '자연공학: 수학 15문항 60분(2027 변경)', time: '요강(2026-12-07 게시)에서 확인', range: '-', sel: '수학 반영 60%', d: {}, ok: false, src: 'veritas' },
  { id: 'gachon', name: '가천대', e: 0, m: 100, type: '자연 일부 학과 수학 100', time: '요강에서 확인', range: '-', sel: '수학 100', d: {}, ok: false, src: 'kimyoung' },
  { id: 'seoultech', name: '서울과기대', e: null, m: null, toeic: true, type: '공인영어 + 수학 + 면접', time: '요강에서 확인', range: '-', sel: '공인영어(토익 등) 점수가 꼭 필요', d: {}, ok: false, src: 'kimyoung' },
  { id: 'smu', name: '상명대(서울)', e: null, m: null, toeic: true, type: '대부분 계열 공인영어 100 (필기 없음)', time: '-', range: '-', sel: '토익 점수로만 뽑음', d: {}, ok: false, src: 'campusout' },
];
// 학원 모의고사·설명회: 2026년(2027 대비) 날짜를 보고 2027년(2028 대비) 같은 때로 짐작 → guess
const RM_MOCKS = [
  { date: '2026-12-21', title: '편입N 2028 대비 편입 설명회', ok: true, src: 'trn' },
  // 김영편입 2026년 모의고사 일정(공식 모의평가 안내, 전부 끝난 날짜)을 같은 주 토요일(하루 앞)로 옮긴 2027 예상일. 2025년 자료는 없어 1년치 근거라 틀릴 수 있어요. 2027 일정이 올라오면 바꿔야 함
  { date: '2027-01-23', title: '김영편입 1월 모의고사', ok: false, note: '2026년엔 1/24', src: 'kimmock' },
  { date: '2027-02-20', title: '김영편입 예비 전국 모의고사', ok: false, note: '2026년엔 2/21', src: 'kimmock' },
  { date: '2027-03-13', title: '김영편입 상위권 모의고사', ok: false, note: '2026년엔 3/14', src: 'kimmock' },
  { date: '2027-03-20', title: '김영편입 3월 모의고사', ok: false, note: '2026년엔 3/21', src: 'kimmock' },
  { date: '2027-04-24', title: '김영편입 4월 모의고사', ok: false, note: '2026년엔 4/25', src: 'kimmock' },
  { date: '2027-05-15', title: '김영편입 상위권 모의고사', ok: false, note: '2026년엔 5/16', src: 'kimmock' },
  { date: '2027-05-22', title: '김영편입 5월 모의고사', ok: false, note: '2026년엔 5/23', src: 'kimmock' },
  { date: '2027-06-20', title: '김영편입 예비 배치고사', ok: false, note: '2026년엔 6/21', src: 'kimmock' },
  { date: '2027-07-17', title: '김영편입 상위권 모의고사', ok: false, note: '2026년엔 7/18', src: 'kimmock' },
  { date: '2027-07-24', title: '김영편입 7월 모의고사', ok: false, note: '2026년엔 7/25', src: 'kimmock' },
  { date: '2027-08-21', title: '김영편입 8월 모의고사', ok: false, note: '2026년엔 8/22', src: 'kimmock' },
  { date: '2027-09-11', title: '김영편입 상위권 모의고사', ok: false, note: '2026년엔 9/12', src: 'kimmock' },
  { date: '2027-09-18', title: '김영편입 9월 전국 모의고사', ok: false, note: '2026년엔 9/19', src: 'kimmock' },
  { date: '2027-10-23', title: '김영편입 최종 배치고사 Ⅰ', ok: false, note: '2026년엔 10/24', src: 'kimmock' },
  { date: '2027-10-24', title: '학교별 실전 모의고사 · 경희·한국외대', ok: false, note: '2026년엔 10/25', src: 'kimmock' },
  { date: '2027-10-31', title: '학교별 실전 모의고사 · 건국·서울시립', ok: false, note: '2026년엔 11/1', src: 'kimmock' },
  { date: '2027-11-07', title: '학교별 실전 모의고사 · 서강·성균관', ok: false, note: '2026년엔 11/8', src: 'kimmock' },
  { date: '2027-11-13', title: '김영편입 최종 배치고사 Ⅱ', ok: false, note: '2026년엔 11/14', src: 'kimmock' },
  { date: '2027-11-14', title: '학교별 실전 모의고사 · 한양·중앙', ok: false, note: '2026년엔 11/15', src: 'kimmock' },
  { month: '2027-10', title: '편입N 대학별 모의고사·배치고사', ok: false, src: 'trn' },
];
// 토익 2027 정기시험 [시험일, 정기접수 마감, 특별추가 마감, 성적 발표] (YBM 발표, 확인)
const RM_TOEIC = [['2027-01-16', '2027-01-04', '2027-01-13', '2027-01-26'], ['2027-01-31', '2027-01-18', '2027-01-28', '2027-02-09'], ['2027-02-14', '2027-02-01', '2027-02-11', '2027-02-25'],
  ['2027-02-21', '2027-02-08', '2027-02-18', '2027-03-02'], ['2027-02-28', '2027-02-15', '2027-02-25', '2027-03-09'], ['2027-03-14', '2027-03-01', '2027-03-11', '2027-03-23'],
  ['2027-03-28', '2027-03-15', '2027-03-25', '2027-04-06'], ['2027-04-11', '2027-03-29', '2027-04-08', '2027-04-20'], ['2027-04-25', '2027-04-12', '2027-04-22', '2027-05-04'],
  ['2027-05-09', '2027-04-26', '2027-05-06', '2027-05-18'], ['2027-05-30', '2027-05-17', '2027-05-27', '2027-06-08'], ['2027-06-12', '2027-05-31', '2027-06-09', '2027-06-22'],
  ['2027-06-27', '2027-06-14', '2027-06-24', '2027-07-06'], ['2027-07-11', '2027-06-28', '2027-07-08', '2027-07-20'], ['2027-07-25', '2027-07-12', '2027-07-22', '2027-08-03'],
  ['2027-08-08', '2027-07-26', '2027-08-05', '2027-08-17'], ['2027-08-22', '2027-08-09', '2027-08-19', '2027-09-02'], ['2027-08-29', '2027-08-16', '2027-08-26', '2027-09-07'],
  ['2027-09-12', '2027-08-30', '2027-09-09', '2027-09-21'], ['2027-09-26', '2027-09-13', '2027-09-23', '2027-10-05'], ['2027-10-17', '2027-10-04', '2027-10-14', '2027-10-26'],
  ['2027-10-31', '2027-10-18', '2027-10-28', '2027-11-09'], ['2027-11-14', '2027-11-01', '2027-11-11', '2027-11-23'], ['2027-11-28', '2027-11-15', '2027-11-25', '2027-12-07'],
  ['2027-12-12', '2027-11-29', '2027-12-09', '2027-12-21'], ['2027-12-25', '2027-12-13', '2027-12-22', '2028-01-04']];
const RM_SRC = {
  konkuk: ['건국대 2027 편입 일정 기사', 'https://dhnews.co.kr/news/view/1065581644122635'],
  yonsei: ['연세대 2027 편입학 기본계획', 'https://www2.yonsei.ac.kr/entrance/2027/transfer/docu/0.2027_transfer_plan.pdf'],
  inha: ['인하대 2027 편입학 모집요강', 'https://admission.inha.ac.kr/'],
  dongguk: ['동국대 2027 편입학 기본계획', 'https://ipsi.dongguk.edu/upload/file/20260506090912RMWLM9.PDF'],
  kimyoung: ['김영편입 주요대학 전형 요약', 'https://www.kimyoung.co.kr/acad/acad_guide_tab01_pop.asp?tab=2'],
  veritas: ['2027 편입 전형 변화 기사', 'https://www.veritas-a.com/news/articleView.html?idxno=638952'],
  campusout: ['계열별 편입 시험 과목 칼럼', 'https://www.campusout.co.kr/lifelong/column/135848'],
  kimmock: ['김영편입 모의평가 일정(2026년 날짜 기준 예상)', 'https://www.kimyoung.co.kr/mocktest/index_mock_sch.asp'],
  trn: ['편입N 공지', 'https://trn.co.kr/page.php?menuSeq=580'],
  kim1: ['김영편입 1월 모의고사 기사(2026)', 'https://www.veritas-a.com/news/articleView.html?idxno=594615'],
  kim5: ['김영편입 5월 모의고사 기사(2026)', 'https://www.veritas-a.com/news/articleView.html?idxno=610616'],
  kim6: ['김영편입 예비 배치고사 기사(2026)', 'https://www.veritas-a.com/news/articleView.html?idxno=613442'],
  kim9: ['김영편입 9~11월 모의고사 기사(2026)', 'https://www.veritas-a.com/news/articleView.html?idxno=627175'],
  toeic: ['2027 토익 정기시험 일정', 'https://www.toeicstory.co.kr/2623'],
};

// ---------- 2·4: 다음 책 목차 (책 차례가 공개 안 돼서 문제 수·세트로 나눔 = 추정)
(() => {
  const sets = (n, per, lab) => [...Array(Math.ceil(n / per))].map((_, i) => [`Set ${i + 1}`, `${lab} ${i * per + 1}~${Math.min(n, (i + 1) * per)}번`]);
  const E = (k, name, sub, items, note) => { if (!BOOK_TOC[k]) BOOK_TOC[k] = { name, by: '김영편입 · 김앤북', sub, unit: '개', items, note, guess: true }; };
  E('kim-gram-g1', '김영편입 문법 기출 1단계', '문법', sets(1000, 50, '기출 문법'), '초중급 기출 문법 1,000제(2026 개정판). 50문제씩 20세트로 나눔(추정)');
  E('kim-gram-g2', '김영편입 문법 기출 2단계', '문법', sets(1000, 50, '심화 기출 문법'), '심화 문풀. 문제 수를 몰라 1,000문제·50문제씩으로 넣음(추정) → 책과 다르면 수정');
  E('kim-read-g1', '김영편입 독해 기출 1단계', '독해', [...Array(30)].map((_, i) => [`회 ${i + 1}`, `기출 독해 ${i + 1}회`]), '회차 수를 몰라 30회로 넣음(추정) → 책과 다르면 수정');
  E('kim-read-g2', '김영편입 독해 기출 2단계', '독해', [...Array(30)].map((_, i) => [`회 ${i + 1}`, `심화 기출 독해 ${i + 1}회`]), '회차 수를 몰라 30회로 넣음(추정) → 책과 다르면 수정');
  const ss = [['미분', 130], ['적분', 150], ['급수', 80], ['선형대수', 150], ['다변수미적분', 150], ['공학수학', 120]], items = [];
  ss.forEach(([t, n]) => { for (let a = 1; a <= n; a += 30) items.push([`${t} ${a}`, `THE 쎄다 ${t} ${a}~${Math.min(n, a + 29)}번`]); });
  if (!BOOK_TOC['jh-ssda']) BOOK_TOC['jh-ssda'] = { name: 'THE 쎄다', by: '장황수학 · 김영편입', sub: '수학', unit: '개', items, note: '6단원 780문제(기출 약 80%). 단원별 문제 수는 추정, 30문제씩', guess: true };
})();

// ---------- 공통
const rmGet = () => Object.assign({ target: 2028, schools: [], idiomN: 10, vgoal: {}, toeic: null, term: null }, xGet('yp-rm', {}));
const rmSet = patch => { const R = Object.assign(rmGet(), patch); xSet('yp-rm', R); return R; };
const rmNorm = s => String(s || '').replace(/\s/g, '').toLowerCase();
const rmBook = (B, k) => B.find(b => b.toc === k || (BOOK_TOC[k] && rmNorm(b.name) === rmNorm(BOOK_TOC[k].name)));
const rmMd = x => `${+x.slice(5, 7)}/${+x.slice(8, 10)}`;
const rmDays = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86400e3);
const rmSrcLink = k => RM_SRC[k] ? `<a href="${RM_SRC[k][1]}" target="_blank" rel="noopener">${esc(RM_SRC[k][0])}</a>` : '';
const rmSchool = id => RM_SCHOOLS.find(s => s.id === id);
const RM_ENG = /문법|단어|독해|영어|숙어|논리|어휘|구문/;
function rmSection(id, page, ord, hk, title, sub) {
  if ($(id)) return $(id);
  document.body.insertAdjacentHTML('beforeend', `<section data-page="${page}" data-ord="${ord}" class="card rm-card" id="${id}" data-hk="${hk}"><h2>${title}${sub ? ` <small>${sub}</small>` : ''}</h2><div class="rm-body"></div></section>`);
  return $(id);
}
const rmBody = id => $(id) && $(id).querySelector('.rm-body');

// ---------- 1) 편입 단계
function rmStages(T) {
  const y = T - 1;   // 2028학년도 → 2027년 12월 시험
  return [
    { k: 'theory', name: '이론', from: `${y - 1}-12-01`, to: `${y}-02-28`, todo: '문법이론·30 CODE 1번 끝내기, THE 개념 시작, 단어책은 매일' },
    { k: 'type', name: '유형', from: `${y}-03-01`, to: `${y}-06-30`, todo: '문법·독해 기출 1단계, 수학은 THE 개념·단단, 숙어 매일' },
    { k: 'deep', name: '심화', from: `${y}-07-01`, to: `${y}-08-31`, todo: '기출 2단계, THE 쎄다, 토익 시험(8월 추천)' },
    { k: 'past', name: '기출', from: `${y}-09-01`, to: `${y}-10-31`, todo: '목표 학교 5개년 기출, 학원 모의고사, 원서 준비' },
    { k: 'final', name: '실전', from: `${y}-11-01`, to: `${T}-01-31`, todo: '대학별 실전 모의고사, 시간 재고 풀기, 원서 접수' },
  ];
}
// 달별 목표: 위 단계표를 달마다 나눈 것(김영편입 교재 순서: 문법이론·30 CODE → 기출 1단계 → 2단계 → 대학별 5개년,
// 수학 THE 개념 → 단단 → 쎄다, 미분학→적분학→급수→선형대수→다변수→공학수학). 김영편입이 공개한 월별 표는 아니고, 그 순서에 맞춘 앱 계획.
// 수학 THE 개념 달 나눔: 2026-12-28부터 하루 1시간 강의(복습 빼고). 장황 White 강의 길이로 미분학 37·적분학 36·급수 12·선형대수 52·다변수 60·공학수학 33시간
//   → 미분학 2월 초, 적분학 3월 중순, 급수 3/23, 선형대수 5/14, 다변수 7/13, 공학수학 8/15. 단단은 끝낸 Chapter만 따라감, 쎄다는 6권 뒤 9월부터.
// 키 = 시험 해(y=T-1) 기준 달 차이: -1 = y-1년 12월 … 12 = y년 12월, 13 = T년 1월
const RM_MONTHS = {
  '-1': ['문법이론·30 CODE 1회독 시작', 'THE 개념 미분학 시작(12/28, 하루 1시간)', '단어책 매일'],
  0: ['문법이론·30 CODE 계속', 'THE 개념 미분학', '단어책 매일'],
  1: ['문법이론·30 CODE 1회독 끝내기', 'THE 개념 미분학 끝(2월 초)·적분학', '숙어 하루 분량 시작'],
  2: ['문법·독해 기출 1단계 시작', 'THE 개념 적분학·급수(3/23까지)', '단어·숙어 매일'],
  3: ['기출 1단계 계속', 'THE 개념 선형대수', '틀린 문법 단원 다시 보기'],
  4: ['기출 1단계 끝내기', 'THE 개념 선형대수(5/14까지)·다변수', '토익 한 번 보기(점수 확인)'],
  5: ['기출 1단계 오답 다시 풀기', 'THE 개념 다변수', '학원 모의고사 보기'],
  6: ['기출 2단계 시작', 'THE 개념 다변수(7/13까지)·공학수학', '토익 정기 접수(8월 시험)'],
  7: ['기출 2단계 계속', 'THE 개념 공학수학', '토익 시험'],
  8: ['목표 학교 5개년 기출 시작', 'THE 개념 끝(8/15)·THE 쎄다 미분학', '학원 모의고사 보기'],
  9: ['목표 학교 5개년 기출 끝내기', 'THE 쎄다·틀린 유형 공식 노트로 다시', '원서 날짜·서류 챙기기'],
  10: ['대학별 실전 모의고사', '시험 시간에 맞춰 시간 재고 풀기', '원서 접수'],
  11: ['시험 보는 학교 기출 한 번 더', '시험 시간 적응(아침 시작)', '시험 날짜·장소 확인'],
  12: ['남은 학교 실전 연습', '오답·공식 노트만 다시', '1월 시험 준비'],
};
function rmMonthPlan(T, ym) {
  const y = T - 1, k = (+ym.slice(0, 4) - y) * 12 + (+ym.slice(5, 7)) - 1;   // y년 1월 = 0
  const L = RM_MONTHS[k]; if (!L) return null;
  const st = rmStageNow(T, `${ym}-15`);
  return { list: L, stage: st };
}
function rmStageNow(T, day) { const S = rmStages(T); return S.find(s => day >= s.from && day <= s.to) || (day < S[0].from ? S[0] : S[S.length - 1]); }
function renderRmStage(d) {
  const box = rmBody('rmStage'); if (!box) return;
  const R = rmGet(), T = R.target, end = d.period.end, S = rmStages(T), cur = rmStageNow(T, end);
  const a = S[0].from, z = S[S.length - 1].to, span = rmDays(a, z), pos = Math.max(0, Math.min(100, rmDays(a, end) / span * 100));
  const bar = S.map(s => `<i class="${s.k === cur.k ? 'on' : end > s.to ? 'past' : ''}" style="width:${(rmDays(s.from, s.to) + 1) / (span + 1) * 100}%"><span>${s.name}</span></i>`).join('');
  const left = rmDays(end, cur.to), next = S[S.findIndex(s => s.k === cur.k) + 1];
  const B = books(), theory = ['kim-grammar', 'kim-code30'].map(k => rmBook(B, k)).filter(Boolean);
  const pct = b => Math.round(b.done / b.total * 100);
  let warn = '';
  if (cur.k !== 'theory' && theory.some(b => b.done < b.total && (b.round || 1) === 1)) warn = `<div class="rm-warn">⚠️ 이론 책이 아직 남았어요: ${theory.filter(b => b.done < b.total).map(b => `${esc(b.name)} ${pct(b)}%`).join(', ')}</div>`;
  box.innerHTML = `<div class="rm-stage"><div class="rm-bar">${bar}<b class="rm-now" style="left:${pos}%"></b></div>
    <div class="rm-line">지금은 <b>${cur.name}</b> 단계${end <= cur.to ? ` · ${next ? `'${next.name}'까지` : '끝까지'} <b>${Math.max(0, left)}일</b>` : ''}</div>
    <div class="rm-line">이번 달에 할 것: ${esc((rmMonthPlan(T, end.slice(0, 7)) || { list: [cur.todo] }).list.join(', '))}</div>
    ${cur.k === 'theory' && theory.length ? `<div class="rm-line rm-mute">이론 책 진도: ${theory.map(b => `${esc(b.name)} ${pct(b)}%`).join(' · ')}</div>` : ''}${warn}
    <div class="rm-line rm-mute">${T}학년도 시험 기준(${T - 1}년 12월~${T}년 1월) · 단계 나눔은 김영편입·편입N 과정 순서를 보고 정한 것 <button class="btn rm-sm" id="rmTgt">${T}학년도 ▾</button></div></div>`;
  $('rmTgt').onclick = () => { const n = T === 2028 ? 2029 : T === 2029 ? 2027 : 2028; rmSet({ target: n, seenStage: '' }); render(d); };
}
function renderRmBanner(d) {
  let el = $('rmBanner');
  const R = rmGet(), cur = rmStageNow(R.target, d.period.end), key = `${R.target}:${cur.k}`;
  if (!R.seenStage) { rmSet({ seenStage: key }); return; }   // 처음엔 조용히
  if (R.seenStage === key) { if (el) el.hidden = true; return; }
  if (!el) { const h = $('homeCard'); if (!h) return; h.insertAdjacentHTML('beforebegin', '<section class="card rm-banner" id="rmBanner" data-hk="편입 단계 알림"></section>'); el = $('rmBanner'); }
  el.hidden = false;
  el.innerHTML = `<div>📍 오늘부터 <b>'${cur.name}'</b> 단계예요</div><div class="rm-mute">${esc(cur.todo)}</div><button class="btn" id="rmBanOk">알겠어요</button>`;
  $('rmBanOk').onclick = () => { rmSet({ seenStage: key }); el.hidden = true; };
}

// ---------- 2) 영어 다음 책 + THE 쎄다: 앞 책(여러 권)을 다 끝내야 열림
const RM_QUEUE = [['kim-gram-g1', 1, ['kim-grammar', 'kim-code30']], ['kim-read-g1', 1, ['kim-grammar', 'kim-code30']],
  ['kim-gram-g2', 1, ['kim-gram-g1']], ['kim-read-g2', 1, ['kim-read-g1']], ['jh-ssda', 1, ['jh-eng']]];
function rmAdvance(today) {
  let Q = xGet('yp-rm-queue', []), B = xGet('yp-books', []), ch = false;
  const pending = new Set(xGet('yp-books-queue', []).map(q => q[0]).concat(Q.map(q => q[0])));   // 아직 안 열린 책이 앞 책이면 기다림
  Q = Q.filter(([k, per, after]) => {
    const ready = after.every(a => { if (pending.has(a)) return false; const A = rmBook(B, a); return !A || A.done >= A.total; });
    if (!ready) return true;
    ch = true;
    if (!rmBook(B, k)) { const P = BOOK_TOC[k], total = P.items.length, due = addDays(today, Math.ceil(total / per));
      B.push({ id: xUid(), name: P.name.slice(0, 30), sub: P.sub, unit: P.unit, total, done: 0, due, rev: false, round: 1, rounds: [], start: today, log: [], plan: { from: today, done: 0, due }, toc: k, seeded: true }); }
    return false;
  });
  if (ch) { xSet('yp-books', B); xSet('yp-rm-queue', Q); }
}
(() => {
  try {
    const seen = xGet('yp-rm-seed', []), Q = xGet('yp-rm-queue', []); let ch = false;
    RM_QUEUE.forEach(q => { if (seen.includes(q[0])) return; seen.push(q[0]); Q.push(q); ch = true; });
    if (ch) { xSet('yp-rm-seed', seen); xSet('yp-rm-queue', Q); }
  } catch (e) { console.warn(e); }
})();
function rmQueueLine() {
  const Q = xGet('yp-rm-queue', []); if (!Q.length) return '';
  const nm = k => esc((BOOK_TOC[k] || {}).name || k);
  const eng = Q.filter(q => q[0] !== 'jh-ssda'), ss = Q.find(q => q[0] === 'jh-ssda');
  const groups = {}; eng.forEach(q => { const g = q[2].join('+'); (groups[g] = groups[g] || []).push(q); });
  return Object.values(groups).map(G => `<div class="bk-sub" style="margin-top:8px">🔒 다음 영어 교재: <b>${G.map(q => nm(q[0])).join(' · ')}</b><br><small style="color:var(--mute)">${G[0][2].map(nm).join(' · ')}${jo(nm(G[0][2][G[0][2].length - 1]), '을/를')} 다 끝내면 진도표와 할 일 제안에 들어와요.</small></div>`).join('') +
    (ss ? `<div class="bk-sub" style="margin-top:8px">🔒 수학 마지막: <b>THE 쎄다</b><br><small style="color:var(--mute)">THE 개념 공학수학까지 끝내면 열려요.</small></div>` : '');
}

// ---------- 3) 단어책 회독 목표 (12-27 겹침 합치기 4: 따로 카드 없이 교재 줄 ▾ 안에 '회독 목표 −3＋')
function renderRmVocab(d) {
  const box = $('bookBody'); if (!box) return;
  const R = rmGet(), V = books().filter(b => b.sub === '단어');
  box.querySelectorAll('.bk-vg').forEach(x => x.remove());
  V.forEach(b => {
    const el = box.querySelector(`:scope > .book[data-id="${b.id}"]`); if (!el) return;
    const g = R.vgoal[b.id] || 3, r = b.round || 1, p = Math.min(100, ((r - 1) + b.done / b.total) / g * 100);
    const row = document.createElement('div'); row.className = 'bk-sub bk-vg';
    row.innerHTML = `회독 목표 <button class="btn rm-sm" data-vg="${b.id}" data-dv="-1" aria-label="목표 회독 줄이기">−</button> <b>${g}회독</b> <button class="btn rm-sm" data-vg="${b.id}" data-dv="1" aria-label="목표 회독 늘리기">＋</button> · ${r > g ? '목표 회독을 다 했어요 🎉' : `전체 ${Math.round(p)}%`}`;
    (el.querySelector('.bk-btns') || el.lastElementChild).before(row);
    row.querySelectorAll('[data-vg]').forEach(x => x.onclick = e => { e.stopPropagation(); const R2 = rmGet(), id = x.dataset.vg; R2.vgoal[id] = Math.max(1, Math.min(10, (R2.vgoal[id] || 3) + +x.dataset.dv)); rmSet({ vgoal: R2.vgoal }); renderRmVocab(d); });
  });
}
if (typeof renderBooks === 'function') {   // 교재 줄이 다시 그려질 때마다 회독 목표 줄도 다시 붙임
  const rmBk0 = renderBooks;
  renderBooks = function (d) { const r = rmBk0.apply(this, arguments); try { renderRmVocab(d); } catch (e) { console.error(e); } return r; };
}

// ---------- 3+) 숙어·어휘 카드 (영어 학습기 어휘·숙어 칸과 한 목록, 2026-12-21)
// 2026-12-27: 따로 있던 카드를 없애고 📚 어휘 학습의 목차 '숙어·어휘'로 합침(화면은 feat-vocab.js). 여기는 목록·복습 일정만
// 한 목록: 기본 120개(id 'i'+순번, 기록 그대로) + 내가 넣은 것 + 영어 학습기 숙어 3권(quiz/idiomlist.json) + 학습기 어휘 칸 V1~V7 요약표
// 학습기에만 있는 숙어는 id 'q:'+이름, 어휘는 'v:'+이름. 영어가 같으면(괄호·one's·~ 빼고) 한 장으로 합침
// 학습기에서 그 단원을 통과했으면 새 카드로는 안 띄우고 '아는 것'으로 셈. c.t = 'i'(숙어)|'v'(어휘)
// 어휘 단원·책 이름·어휘 칸 요약은 동기화 때 tools/make_lists.py가 quiz/idiomlist.json에 미리 적어 둠(앱이 큰 v5data.js를 받지 않게, 12-21 속도 점검)
//   새 모양(books·vitems)이 없으면 예전처럼 학습기 파일(quiz/idioms.js·v5data.js)을 가짜 window에 돌려 읽음(quiz/는 고치지 않음). 못 읽으면 숙어만
let rmIdiomLearn = [], rmIdiomBooks = {}, rmIdiomD = null, rmIdiomReady = false, rmIdiomCache = null;
function rmIdiomOld(o) {
  return Promise.all(['quiz/idioms.js', 'quiz/v5data.js'].map(f => fetch(f).then(r => r.ok ? r.text() : '').catch(() => ''))).then(T => {
    const W = { BOOKS: [], PREUNITS: [], DIFF: {} };
    T.forEach(t => { try { if (t) new Function('window', t)(W); } catch (e) {} });
    const U = {}, items = [], bk = {}, isV = b => b.subject !== '숙어' && b.cat === '어휘·숙어';
    (W.PREUNITS || []).forEach(u => { U[u.id] = u; });
    (W.BOOKS || []).filter(b => b.subject === '숙어' || isV(b)).forEach(b => { bk[b.id] = { t: b.title || b.id, units: b.units || [], v: isV(b) }; });
    ((o && o.items) || []).forEach(x => items.push(Object.assign({}, x, { un: (U[x.u] || {}).name || '' })));
    Object.entries(bk).filter(([, b]) => b.v).forEach(([id, b]) => b.units.forEach(u => {
      const n = U[u]; if (!n || /문맥/.test(n.name || '')) return;   // V8 문맥 빈칸(신호어)은 외울 카드가 아니라 뺌
      (n.sum || []).forEach(([e, k]) => items.push({ e, k, u, un: n.name || '', b: id, t: 'v' }));
    }));
    return { items, bk };
  });
}
fetch('quiz/idiomlist.json').then(r => r.ok ? r.json() : null).catch(() => null).then(o => {
  if (o && o.books && o.vitems) {
    const bk = {}; Object.entries(o.books).forEach(([id, b]) => { bk[id] = Object.assign({}, b, { v: !!b.v }); });
    return { items: (o.items || []).concat(o.vitems), bk };
  }
  return rmIdiomOld(o);
}).then(({ items, bk }) => {
  rmIdiomLearn = items; rmIdiomBooks = bk; rmIdiomReady = true;
  rmIdiomChanged();
});
const rmIdiomKey = s => String(s || '').toLowerCase().replace(/\(.*?\)|one's|oneself|~/g, '').replace(/[^a-z]/g, '');
// (12-21 제안 27) 앱 기본 숙어 중 학습기에 없는 65개: 공개 편입 문제지(중앙 2025·2023, 한국외대 2023, 건국 2023, 가톨릭 2022·2023, 서강 2016·2017, 아주·홍익 2023 등)에서
//   찾은 8개만 출처와 함께 남기고, 못 찾은 57개는 카드에서 뺌(외운 기록 yp-idiom은 지우지 않음, id 'i'+순번도 그대로).
const RM_IDIOM_SRC = { breakdown: '서강대 2017 39번 지문', callfor: '서강대 2017 30번 보기', infavorof: '서강대 2016 20번 지문', intermsof: '중앙대 2023 39~40번 지문',
  passout: '한국외대 2023 19~20번 지문(나누어 주다)', setout: '가톨릭대 2023 39번 지문(set out to)', takeintoaccount: '건국대 2023 39~40번 지문', turnout: '2023 편입학전형 필기고사 인문 14번 지문(학교 표기 없는 호랭 자료)' };
function rmIdiomAll() {
  const all = RM_IDIOMS.map(([e, k], i) => ({ id: 'i' + i, e, k, t: 'i', base: 1 })).concat(xGet('yp-idiom-custom', []).map(c => Object.assign({ mine: 1 }, c)));
  const seen = new Map(all.map(c => [rmIdiomKey(c.e), c]));
  let dup = 0;
  rmIdiomLearn.forEach(x => {
    const key = rmIdiomKey(x.e), c = seen.get(key), t = x.t === 'v' ? 'v' : 'i';
    if (c) { dup++; if (!c.u) Object.assign(c, { u: x.u, un: x.un, b: x.b, t: c.t || t }); return; }
    const n = { id: (t === 'v' ? 'v:' : 'q:') + key, e: x.e, k: x.k, u: x.u, un: x.un, b: x.b, t }; seen.set(key, n); all.push(n);
  });
  const out = all.filter(c => !(c.base && !c.u && !RM_IDIOM_SRC[rmIdiomKey(c.e)]));
  out.dup = dup; out.cut = all.length - out.length;
  return out;
}
function rmIdiomPassed() {
  const P = new Set();
  new Set(rmIdiomLearn.map(x => x.b)).forEach(b => {
    try { Object.entries((JSON.parse(localStorage.getItem('gq2-state-' + b)) || {}).progress || {}).forEach(([u, p]) => { if (p && p.passed) P.add(u); }); } catch (e) {}
  });
  return P;
}
const RM_GAPS = [1, 3, 7, 14, 30];
function rmIdiomQueue(end) {
  const S = xGet('yp-idiom', {}), N = rmGet().idiomN, D = xGet('yp-idiom-day', {}), today = D.date === end ? D : { date: end, done: [] };
  const ALL = rmIdiomAll(), all = ALL;
  const due = all.filter(c => S[c.id] && S[c.id].due <= end && !today.done.includes(c.id)), P = rmIdiomPassed();
  const quizKnown = all.filter(c => !S[c.id] && c.u && P.has(c.u));
  const fresh = all.filter(c => !S[c.id] && !today.done.includes(c.id) && !(c.u && P.has(c.u))).slice(0, Math.max(0, N - today.done.filter(id => S[id] && S[id].first === end).length));
  return { due, fresh, today, all, ALL, S, quizKnown };
}
const rmBookName = b => String((rmIdiomBooks[b] || {}).t || b || '').replace(/\s*\(.*\)$/, '').replace(/ 퀴즈$/, '');
// 학습기 어휘·숙어 칸 진행: 책마다 통과한 단원 수
function rmLearnLine() {
  const B = Object.entries(rmIdiomBooks); if (!B.length) return '';
  return `<div class="rm-learn"><span class="rm-mute">학습기 단원 통과</span>${B.map(([id, b]) => {
    let p = {}; try { p = (JSON.parse(localStorage.getItem('gq2-state-' + id)) || {}).progress || {}; } catch (e) {}
    const n = b.units.filter(u => p[u] && p[u].passed).length, tot = b.units.length;
    return `<span class="rm-lb${tot && n >= tot ? ' ok' : ''}">${esc(rmBookName(id))} <b>${n}/${tot}</b></span>`;
  }).join('')}</div>`;
}

// ---- 어휘 학습에 넘기는 단어장. 낱말: [영어, 뜻, 카드 id]. 챕터 1 = 오늘(복습+새 카드), 2~ = 학습기 책, 90 = 앱 기본, 91 = 내가 넣은 것
const rmIdiomToday = () => (rmIdiomD && rmIdiomD.period.end) || studyToday();
addEventListener('storage', e => { if (e.key && /^(yp-idiom|yp-rm$|gq2-state-)/.test(e.key)) rmIdiomCache = null; });
function rmIdiomDeck() {
  if (!rmIdiomReady) return null;
  const end = rmIdiomToday();
  if (rmIdiomCache && rmIdiomCache.end === end) return rmIdiomCache;
  const Q = rmIdiomQueue(end), list = Q.due.concat(Q.fresh), words = L => L.map(c => [c.e, c.k, c.id]);
  const ch = [{ n: 1, t: `오늘 카드 ${list.length}`, w: words(list) }];
  Object.keys(rmIdiomBooks).forEach((b, i) => { const L = Q.ALL.filter(c => !c.mine && c.u && c.b === b); if (L.length) ch.push({ n: i + 2, t: rmBookName(b), w: words(L) }); });
  const inBook = new Set(ch.slice(1).flatMap(c => c.w.map(w => w[2])));
  const base = Q.ALL.filter(c => !c.mine && !inBook.has(c.id)), mine = Q.ALL.filter(c => c.mine);
  if (base.length) ch.push({ n: 90, t: '앱 기본 숙어', w: words(base) });
  if (mine.length) ch.push({ n: 91, t: '내가 넣은 것', w: words(mine) });
  const P = rmIdiomPassed(), passed = new Set(Q.ALL.filter(c => c.u && P.has(c.u)).map(c => c.id));
  return (rmIdiomCache = { end, Q, list, passed, ch, total: Q.ALL.length });
}
// 아는 단어 = 복습 단계 1 이상(또는 학습기 단원 통과), 모르는 단어 = 틀려서 단계 0
function rmIdiomStatus(id) {
  const D = rmIdiomDeck(); if (!D) return undefined;
  const s = D.Q.S[id]; return s ? (s.lv > 0 ? 'k' : 'l') : D.passed.has(id) ? 'k' : undefined;
}
// 밀기 한 번 = 복습 기록. 맞히면 1·3·7·14·30일. 같은 날 다시 맞히거나 아직 날이 안 된 카드를 맞혀도 단계는 안 올림
function rmIdiomMark(id, ok) {
  const end = rmIdiomToday(), S = xGet('yp-idiom', {}), T = xGet('yp-idiom-day', {}), today = T.date === end ? T : { date: end, done: [] };
  const seen = today.done.includes(id), s = S[id] || { lv: 0, first: end };
  if (!ok) { if (!(seen && s.lv === 0)) s.miss = (s.miss || 0) + 1; s.lv = 0; s.due = addDays(end, 1); }
  else if (!s.due || (!seen && s.due <= end)) { s.lv = Math.min(RM_GAPS.length, s.lv + 1); s.due = addDays(end, RM_GAPS[s.lv - 1]); }
  S[id] = s; xSet('yp-idiom', S);
  if (!seen) today.done.push(id);
  xSet('yp-idiom-day', today); rmIdiomCache = null;
}
// ↩ 되돌리기: 밀기 전 기록 그대로
function rmIdiomSnap(id) { const end = rmIdiomToday(), T = xGet('yp-idiom-day', {}); return { s: xGet('yp-idiom', {})[id] || null, done: T.date === end && T.done.includes(id) }; }
function rmIdiomRestore(id, snap) {
  const S = xGet('yp-idiom', {}), T = xGet('yp-idiom-day', {});
  if (snap.s) S[id] = snap.s; else delete S[id];
  xSet('yp-idiom', S);
  if (!snap.done && T.done) { T.done = T.done.filter(x => x !== id); xSet('yp-idiom-day', T); }
  rmIdiomCache = null;
}

// ---- 목차 고르기 안 '숙어·어휘' 아래 도구: 하루 새 카드 · 학습기 단원 통과 · 퀴즈 · Quizlet
let rmIdiomMsg = '', rmIdiomForm = false, rmIdiomDraft = '';
function rmIdiomTools() {
  const D = rmIdiomDeck(); if (!D) return '';
  const Q = D.Q, known = Object.values(Q.S).filter(x => x.lv >= 3).length + Q.quizKnown.length;
  return `<div class="vp-idiom">
    <div class="rm-line rm-mute">오늘 남은 카드 <b>${D.list.length}</b>개(복습 ${Q.due.length} · 새 카드 ${Q.fresh.length}) · 오늘 본 것 ${Q.today.done.length}개</div>
    <div class="rm-line rm-mute">하루 새 카드 <button class="btn rm-sm" data-v="idn" data-in="-5" aria-label="하루 새 카드 줄이기">−</button> <b>${rmGet().idiomN}</b> <button class="btn rm-sm" data-v="idn" data-in="5" aria-label="하루 새 카드 늘리기">＋</button></div>
    ${rmLearnLine()}
    <div class="rm-mute">전체 ${D.total}장 · 잘 외운 것 ${known}개 · 맞히면 1·3·7·14·30일 뒤 다시</div>
    <button class="btn primary rm-go" data-v="idquiz">📘 학습기에서 어휘·숙어 퀴즈 풀기</button>
    <div class="rm-btns"><button class="btn" data-v="idout">Quizlet으로 보내기</button><button class="btn" data-v="idin">Quizlet에서 가져오기</button></div>
    ${rmIdiomForm ? `<textarea id="rmQzText" rows="5" placeholder="한 줄에 하나씩: 영어 [탭 또는 , 또는 -] 뜻">${esc(rmIdiomDraft)}</textarea><button class="btn primary" data-v="idadd">넣기</button>` : ''}
    ${rmIdiomMsg ? `<div class="rm-mute rm-msg" role="status">${rmIdiomMsg}</div>` : ''}
  </div>`;
}
addEventListener('input', e => { if (e.target.id === 'rmQzText') rmIdiomDraft = e.target.value; });
function rmIdiomChanged() {
  rmIdiomCache = null;
  if (typeof vcRender === 'function') vcRender();
}
function rmIdiomRedraw() { if (rmIdiomD && raw && typeof show === 'function') show(); else rmIdiomChanged(); }
function rmIdiomTool(v, b) {
  if (v === 'idn') { rmSet({ idiomN: Math.max(5, Math.min(40, rmGet().idiomN + +b.dataset.in)) }); rmIdiomCache = null; rmIdiomRedraw(); }
  if (v === 'idquiz') {
    const open = () => { if (typeof quizOpenCat === 'function') quizOpenCat('어휘·숙어'); else location.hash = 'quiz'; };
    if (history.state && history.state.vcp) { addEventListener('popstate', () => setTimeout(open, 0), { once: true }); history.back(); } else open();
    return;
  }
  if (v === 'idout') {
    const L = rmIdiomAll(), txt = L.map(x => `${x.e}\t${x.k}`).join('\n');
    const done = () => { rmIdiomMsg = `${L.length}개를 복사했어요. Quizlet 웹 → 만들기 → '가져오기'에 붙여 넣으세요(단어와 뜻 사이: 탭).`; vcRender(); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, () => { rmIdiomMsg = '복사가 막혔어요. 다시 눌러 주세요.'; vcRender(); });
    else { const t = document.createElement('textarea'); t.value = txt; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); } catch (e) {} t.remove(); done(); }
  }
  if (v === 'idin') { rmIdiomForm = !rmIdiomForm; rmIdiomMsg = rmIdiomForm ? 'Quizlet 세트 → ⋯ → 내보내기에서 복사한 글을 붙여 넣으세요.' : ''; }
  if (v === 'idadd') {
    const C = xGet('yp-idiom-custom', []), have = new Set(rmIdiomAll().map(x => rmNorm(x.e))); let n = 0;
    rmIdiomDraft.split(/\n|;/).forEach(line => {
      const m = line.match(/^\s*(.+?)\s*(?:\t|,| - | – )\s*(.+?)\s*$/); if (!m || have.has(rmNorm(m[1]))) return;
      C.push({ id: 'c' + xUid(), e: m[1].slice(0, 80), k: m[2].slice(0, 120) }); have.add(rmNorm(m[1])); n++;
    });
    xSet('yp-idiom-custom', C); rmIdiomForm = !n; if (n) rmIdiomDraft = ''; rmIdiomCache = null;
    rmIdiomMsg = n ? `${n}개 넣었어요. 새 카드로 하루 ${rmGet().idiomN}개씩 나와요.` : '넣을 줄을 못 찾았어요. "영어[탭]뜻" 모양인지 봐 주세요.';
  }
  vcRender();
}
// 통계를 다시 그릴 때(날짜가 바뀔 수 있음) 어휘 학습 카드도 새로
function renderRmIdiom(d) { rmIdiomD = d; rmIdiomChanged(); }

// ---------- 4) THE 개념 Chapter 끝 → 다음 날 THE 단단 같은 Chapter
function rmPairScan(end) {
  const P = xGet('yp-rm-pair', {}), first = !Object.keys(P).length; let ch = false;
  books().filter(b => /^jh-/.test(b.toc || '') && b.toc !== 'jh-ssda').forEach(b => {
    const T = tocOf(b); if (!T) return;
    const last = {}; T.forEach(([s], i) => { const m = s.match(/^Ch(\d+)-/); if (m) last[m[1]] = i + 1; });
    Object.entries(last).forEach(([ch2, idx]) => {
      const k = `${b.toc}|${ch2}`; if (P[k] || b.done < idx) return;
      P[k] = first ? 'old' : end; ch = true;
    });
  });
  if (first) P._ = 1;
  if (ch || first) xSet('yp-rm-pair', P);
  return P;
}
function rmPairItems(end) {
  const P = rmPairScan(end), out = [];
  Object.entries(P).forEach(([k, at]) => {
    if (k === '_' || at === 'old' || at >= end || rmDays(at, end) > 7) return;
    const [toc, ch] = k.split('|'), B = BOOK_TOC[toc]; if (!B) return;
    const it = B.items.find(([s]) => s.startsWith(`Ch${ch}-`)), cn = it ? it[1].split(' · ')[0].replace(/^Ch\d+ /, '') : '';
    out.push({ rid: `rm-pair-${toc}-${ch}`, title: `THE 단단 ${B.name.replace('THE 개념 ', '')} Ch${ch} ${cn} 문제`, sub: '수학', note: '개념 Chapter 끝낸 다음 날' });
  });
  return out;
}

// ---------- 5) 목표 학교
let rmSplit = [];
function rmRatio(R) {
  const L = R.schools.map(rmSchool).filter(s => s && s.e != null && s.m != null && s.e + s.m > 0);
  if (!L.length) return null;
  const e = L.reduce((a, s) => a + s.e / (s.e + s.m), 0) / L.length;
  return { e: Math.round(e * 100), m: 100 - Math.round(e * 100), n: L.length };
}
function renderRmSchools(d) {
  const box = rmBody('rmSchools'); if (!box) return;
  const R = rmGet(), mine = R.schools.map(rmSchool).filter(Boolean), rt = rmRatio(R);
  const wk = goals().weekly, sg = subjGoals(), subs = subjList(d), eng = subs.filter(s => RM_ENG.test(s)), math = subs.filter(s => /수학/.test(s));
  const engL = eng.length ? eng : ['문법', '단어', '독해'], mathL = math.length ? math : ['수학'];
  let rec = '';
  if (rt) {
    const eM = Math.round(wk * rt.e / 100 / 60) * 60, mM = wk - eM, eSum = engL.reduce((a, s) => a + (sg[s] || 0), 0);
    const split = engL.map(s => [s, Math.round((eSum ? (sg[s] || 0) / eSum : 1 / engL.length) * eM / 30) * 30]);
    rec = `<div class="rm-rec">목표 학교 ${rt.n}곳 평균 <b>영어 ${rt.e} : 수학 ${rt.m}</b><br>이번 주 목표 ${hm(wk)} 중 → 영어 <b>${hm(eM)}</b>(${split.map(([s, v]) => `${esc(s)} ${hm(v)}`).join(' · ')}) · 수학 <b>${hm(mM)}</b>
      <button class="btn rm-sm" id="rmApply">과목 목표에 넣기</button></div>`;
    rmSplit = [...split, ...mathL.map((s, i) => [s, i ? 0 : mM])];
  }
  box.innerHTML = `${mine.length ? mine.map(s => `<div class="rm-sch"><button class="rm-sname" data-info="${s.id}">${esc(s.name)} ⓘ</button><span class="rm-mute">${esc(s.sel)}</span>${s.toeic ? '<span class="rm-tag">토익 필요</span>' : ''}<button class="btn rm-sm" data-rm="${s.id}">빼기</button></div>`).join('') : '<div class="empty">아래에서 목표 학교를 3~6곳 골라 주세요.</div>'}
    ${rec}
    <div class="rm-mute" style="margin:8px 0 4px">학교 고르기 (ⓘ 시험 시간·유형·일정)</div>
    <div class="rm-chips">${RM_SCHOOLS.map(s => `<button class="rm-chip${R.schools.includes(s.id) ? ' on' : ''}" data-pick="${s.id}">${esc(s.name)}</button>`).join('')}</div>`;
  box.querySelectorAll('[data-pick]').forEach(x => x.onclick = () => {
    const L = rmGet().schools, id = x.dataset.pick;
    if (L.includes(id)) rmSet({ schools: L.filter(y => y !== id) }); else if (L.length < 6) rmSet({ schools: L.concat(id) }); else return;
    render(d);
  });
  box.querySelectorAll('[data-rm]').forEach(x => x.onclick = () => { rmSet({ schools: rmGet().schools.filter(y => y !== x.dataset.rm) }); render(d); });
  box.querySelectorAll('[data-info]').forEach(x => x.onclick = () => rmSchoolSheet(x.dataset.info));
  if ($('rmApply')) $('rmApply').onclick = () => {
    const out = subjGoals(); rmSplit.forEach(([s, v]) => { if (v) out[s] = v; });
    localStorage.setItem('yp-subj-goals', JSON.stringify(out)); $('rmApply').textContent = '넣었어요 ✓'; setTimeout(() => render(d), 600);
  };
}
// 9+) 학교별 시험 시간·유형 안내
function rmSchoolSheet(id) {
  const s = rmSchool(id); if (!s) return;
  const D = s.d || {}, dt = x => `${+x.slice(0, 4)}.${rmMd(x)}(${wdOf(x)})`;
  const sch = D.exam ? `원서 ${dt(D.apply[0])}~${rmMd(D.apply[1])} · 시험 <b>${dt(D.exam)}</b> · 발표 ${dt(D.result)}` : D.examMonth ? `원서 ${+D.applyMonth.slice(5)}월 · 시험 ${D.examMonth.slice(0, 4)}년 ${+D.examMonth.slice(5)}월(날짜 미정)` : '아직 못 찾았어요 (요강 확인)';
  openSheet(`${s.name} 편입 시험`, `<div class="rm-info">
    <div><span>시험 유형</span><b>${esc(s.type)}</b></div><div><span>시험 시간</span><b>${esc(s.time)}</b></div><div><span>범위</span><b>${esc(s.range)}</b></div>
    <div><span>뽑는 방법</span><b>${esc(s.sel)}</b></div><div><span>2027학년도 일정</span><b>${sch}</b></div>
    <div class="rm-mute">${s.ok ? '✓ 학교·기사에서 확인' : '일부는 2027 요강이 막 나와 아직 확인 못 함'} · 출처: ${rmSrcLink(s.src)}<br>2028학년도 일정은 2027년 11~12월 요강에서 다시 확인해야 해요.</div></div>`);
}

// ---------- 6·7) 편입 일정·모의고사 (달력)
function rmEvents() {
  const R = rmGet(), out = [], mine = R.schools.length ? R.schools : RM_SCHOOLS.filter(s => s.ok).map(s => s.id);
  const plus1 = x => `${+x.slice(0, 4) + 1}${x.slice(4)}`;
  mine.map(rmSchool).filter(Boolean).forEach(s => {
    const D = s.d || {}; if (!D.exam) return;
    [[D.apply[0], `${s.name} 원서 접수(~${rmMd(D.apply[1])})`, 'ap'], [D.exam, `${s.name} 필기시험`, 'ex'], [D.result, `${s.name} 발표`, 'rs']].forEach(([day, t, c]) => {
      out.push({ day, title: t, c, ok: true, sid: s.id });
      if (R.target >= 2028) out.push({ day: plus1(day), title: t + ' (작년 날짜로 짐작)', c, ok: false, sid: s.id });
    });
  });
  RM_MOCKS.forEach(m => out.push({ day: m.date || m.month + '-01', month: !m.date, title: m.title + (m.note ? ` · ${m.note}` : ''), c: 'mk', ok: m.ok, src: m.src }));
  const t = R.toeic && RM_TOEIC.find(x => x[0] === R.toeic.pick);
  if (t) out.push({ day: t[1], title: '토익 정기 접수 마감(오전 10시)', c: 'tc', ok: true }, { day: t[0], title: '토익 시험', c: 'tc', ok: true }, { day: t[3], title: '토익 성적 발표(낮 12시)', c: 'tc', ok: true });
  return out.sort((a, b) => a.day.localeCompare(b.day));
}
let rmCalYm = '';
function renderRmCal(d, ym) {
  const box = rmBody('rmCal'); if (!box) return;
  ym = ym || rmCalYm || d.period.end.slice(0, 7); rmCalYm = ym;
  const E = rmEvents(), inM = E.filter(e => e.day.slice(0, 7) === ym), end = d.period.end, up = E.filter(e => e.day >= end && !e.month).slice(0, 4);
  const row = e => `<div class="rm-ev"><i class="rm-dot ${e.c}"></i><span>${e.month ? `${+e.day.slice(5, 7)}월 중` : `${rmMd(e.day)}(${wdOf(e.day)})`}</span><span>${esc(e.title)}${e.ok ? '' : ' <small class="rm-guess">예상</small>'}</span></div>`;
  const MP = rmMonthPlan(rmGet().target, ym), cnt = { ap: '원서', ex: '시험', mk: '모의고사', tc: '토익' };
  const cn = Object.entries(cnt).map(([c, n]) => [n, inM.filter(e => e.c === c).length]).filter(x => x[1]).map(x => `${x[0]} ${x[1]}`).join(' · ');
  const goal = MP ? `<div class="rm-mgoal"><div class="rm-mg-h">🎯 ${+ym.slice(5)}월 목표 <span class="rm-mg-st">${MP.stage.name} 단계</span></div>
    <ul>${MP.list.map(t => `<li>${esc(t)}</li>`).join('')}</ul>${cn ? `<div class="rm-mute">이 달 일정: ${cn}</div>` : ''}</div>` : '';
  box.innerHTML = goal + `<div class="rm-mute">${+ym.slice(0, 4)}년 ${+ym.slice(5)}월</div>${inM.length ? inM.map(row).join('') : '<div class="empty">이 달엔 편입 일정이 없어요.</div>'}
    ${up.length ? `<div class="rm-mute" style="margin-top:8px">곧 다가오는 일정</div>${up.map(row).join('')}` : ''}
    <div class="rm-mute" style="margin-top:8px"><i class="rm-dot ap"></i>원서 <i class="rm-dot ex"></i>시험 <i class="rm-dot rs"></i>발표 <i class="rm-dot mk"></i>학원 모의고사 <i class="rm-dot tc"></i>토익 · '예상' = 지난해 같은 때로 짐작한 날<br>목표 학교를 고르면 그 학교만 보여요. 날짜는 꼭 학교 요강에서 다시 확인하세요.${MP ? `<br>🎯 달 목표 = 편입 탭 단계표를 김영편입 교재 순서(이론서→기출 1·2단계→대학별 5개년, THE 개념→단단→쎄다)에 맞춰 달마다 나눈 앱 계획이에요. 수학 THE 개념은 12/28부터 하루 1시간 강의(복습 빼고) 기준이에요.` : ''}</div>`;
}
function rmCalPaint(ym) {
  const g = $('calGrid'); if (!g) return;
  const E = rmEvents().filter(e => !e.month && e.day.slice(0, 7) === ym), by = {};
  E.forEach(e => (by[e.day] = by[e.day] || []).push(e));
  Object.entries(by).forEach(([day, L]) => { const b = g.querySelector(`[data-d="${day}"]`); if (b && !b.querySelector('.rm-cm')) b.insertAdjacentHTML('beforeend', `<span class="rm-cm">${[...new Set(L.map(e => e.c))].map(c => `<i class="rm-dot ${c}"></i>`).join('')}</span>`); });
  const last = rmEvents().map(e => e.day.slice(0, 7)).sort().pop();
  if (last && ym < last && $('calNext')) $('calNext').disabled = false;
}

// ---------- 7) 기출 체크표
let rmPastSel = '';
function renderRmPast(d) {
  const box = rmBody('rmPast'); if (!box) return;
  const R = rmGet(), mine = R.schools.map(rmSchool).filter(Boolean), P = xGet('yp-rm-past', {}), yrs = [...Array(5)].map((_, i) => R.target - 5 + i);
  if (!mine.length) {
    box.innerHTML = '<div class="empty">위에서 목표 학교를 고르면 학교 × 연도 칸이 생겨요.</div>';
    return;
  }
  const cell = (s, y) => { const v = P[`${s.id}|${y}`]; return `<button class="rm-pc${v ? ' on' : ''}${rmPastSel === `${s.id}|${y}` ? ' sel' : ''}" data-pc="${s.id}|${y}">${v ? (v.s != null ? `${v.s}${v.max && v.max !== 100 ? '/' + v.max : ''}` : '✓') : ''}</button>`; };
  const n = Object.keys(P).filter(k => mine.some(s => k.startsWith(s.id + '|'))).length;
  const sv = rmPastSel && P[rmPastSel], [sid, sy] = rmPastSel.split('|');
  box.innerHTML = `<div class="rm-ptab"><div class="rm-pr"><span></span>${yrs.map(y => `<span>'${String(y).slice(2)}</span>`).join('')}</div>
    ${mine.map(s => `<div class="rm-pr"><span>${esc(s.name)}</span>${yrs.map(y => cell(s, y)).join('')}</div>`).join('')}</div>
    <div class="rm-mute">위 숫자는 학년도('27 = 2027학년도) · 칸을 눌러 점수 적기 · ${n}/${mine.length * yrs.length}칸 풀었어요 · ${R.target - 1}년 9월부터 안 푼 기출이 하루 하나씩 할 일에 들어가요</div>
    ${rmPastSel ? `<div class="rm-pform"><b>${esc((rmSchool(sid) || {}).name)} ${sy}학년도</b> 점수 <input type="number" id="rmPs" inputmode="numeric" value="${sv && sv.s != null ? sv.s : ''}" placeholder="몇 점"> / <input type="number" id="rmPm" inputmode="numeric" value="${sv && sv.max ? sv.max : 100}">
      <button class="btn rm-sm" id="rmPok">저장</button><button class="btn rm-sm" id="rmPdel">${sv ? '지우기' : '닫기'}</button></div>` : ''}`;
  box.querySelectorAll('[data-pc]').forEach(x => x.onclick = () => { rmPastSel = rmPastSel === x.dataset.pc ? '' : x.dataset.pc; renderRmPast(d); });
  if ($('rmPok')) {
    $('rmPok').onclick = () => { const P2 = xGet('yp-rm-past', {}), s = $('rmPs').value; P2[rmPastSel] = { s: s === '' ? null : +s, max: +$('rmPm').value || 100, at: d.period.end }; xSet('yp-rm-past', P2); rmPastSel = ''; render(d); };
    $('rmPdel').onclick = () => { const P2 = xGet('yp-rm-past', {}); delete P2[rmPastSel]; xSet('yp-rm-past', P2); rmPastSel = ''; render(d); };
  }
}
function rmPastItem(end) {
  const R = rmGet(), T = R.target; if (end < `${T - 1}-09-01` || end > `${T}-01-31`) return null;
  const P = xGet('yp-rm-past', {}), D = xGet('yp-rm-done', {});
  for (const id of R.schools) for (let y = T - 1; y >= T - 5; y--) {
    const k = `${id}|${y}`; if (P[k]) continue;
    const rid = `rm-past-${id}-${y}`; if (Object.keys(D).some(x => x.startsWith(rid + '|') && x.split('|')[1] < end)) continue;
    const s = rmSchool(id); if (s) return { rid, title: `${s.name} ${y}학년도 기출 시간 재고 풀기`, sub: '', note: '기출 체크표', past: k };
  }
  return null;
}

// ---------- 8) 토익
let rmToeicForm = false;
function renderRmToeic(d) {
  const box = rmBody('rmToeic'); if (!box) return;
  const R = rmGet(), T = R.toeic || {}, end = d.period.end, fut = RM_TOEIC.filter(x => x[0] >= end), t = RM_TOEIC.find(x => x[0] === T.pick);
  const need = R.schools.map(rmSchool).filter(s => s && s.toeic);
  const until = T.score && T.at ? addDays(T.at, 730) : '', applyBy = `${R.target - 1}-12-31`;
  box.innerHTML = `${t ? `<div class="rm-line">📝 고른 시험 <b>${rmMd(t[0])}(${wdOf(t[0])})</b>${t[0] >= end ? ` · <b>D-${rmDays(end, t[0])}</b>` : ' · 끝남'}</div>
      <div class="rm-mute">정기 접수 마감 ${rmMd(t[1])} 오전 10시 · 특별추가 마감 ${rmMd(t[2])} 오후 1시(응시료 더 비쌈) · 성적 ${rmMd(t[3])} 낮 12시 · 시험 오전 9시 20분</div>` : '<div class="rm-line">볼 토익 날짜를 골라 주세요.</div>'}
    <select id="rmTsel"><option value="">시험 날짜 고르기</option>${fut.map(x => `<option value="${x[0]}" ${x[0] === T.pick ? 'selected' : ''}>${x[0].slice(0, 4)}. ${rmMd(x[0])}(${wdOf(x[0])}) · 접수 ~${rmMd(x[1])}</option>`).join('')}</select>
    <div class="rm-rec">💡 추천: <b>8월 8일</b>이나 <b>8월 29일</b>(심화 단계, 정기 접수 7/26·8/16까지). 안 되면 <b>10월 17일</b>(성적 10/26)까지 봐 두면 ${R.target - 1}년 11~12월 원서 때 점수가 있어요. 점수는 2년 동안 쓸 수 있어요.</div>
    <div class="rm-line">내 점수 ${T.score ? `<b>${T.score}점</b> (${rmMd(T.at)} 시험 · ${until.slice(0, 4)}.${rmMd(until)}까지 유효${until < applyBy ? ' ⚠️ 원서 때 만료' : ' ✓ 원서 때 사용 가능'})` : '없음'} <button class="btn rm-sm" id="rmTedit">${T.score ? '고치기' : '넣기'}</button></div>
    ${rmToeicForm ? `<div class="rm-pform">점수 <input type="number" id="rmTs" inputmode="numeric" value="${T.score || ''}" placeholder="990점 만점"> 시험일 <input type="date" id="rmTd" value="${T.at || end}"><button class="btn rm-sm" id="rmTok">저장</button></div>` : ''}
    <div class="rm-mute">${need.length ? `토익이 필요한 목표 학교: ${need.map(s => esc(s.name)).join(', ')} · 필요 점수는 학교 요강에서 확인` : '목표 학교 중 공인영어를 보는 곳이 없어요(경희대·서울과기대·상명대는 필요).'} · 출처: ${rmSrcLink('toeic')}</div>`;
  $('rmTsel').onchange = e => { rmSet({ toeic: Object.assign({}, T, { pick: e.target.value }) }); render(d); };
  $('rmTedit').onclick = () => { rmToeicForm = !rmToeicForm; renderRmToeic(d); };
  if ($('rmTok')) $('rmTok').onclick = () => { const s = Math.max(0, Math.min(990, +$('rmTs').value || 0)); rmSet({ toeic: Object.assign({}, T, { score: s || null, at: $('rmTd').value || end }) }); rmToeicForm = false; render(d); };
}

// ---------- 9) 학교 시험 기간
const rmTermOn = day => { const t = rmGet().term; return !!(t && t.from && t.to && day >= t.from && day <= t.to); };
function renderRmTerm(d) {
  const box = rmBody('rmTerm'); if (!box) return;
  const t = rmGet().term || {}, end = d.period.end, on = rmTermOn(end);
  let school = 0;
  if (t.from && t.to) (d.period.daily || []).filter(x => x.date >= t.from && x.date <= t.to).forEach(x => Object.entries(x.bySubject || {}).forEach(([s, m]) => { if (!RM_ENG.test(s) && !/수학/.test(s)) school += m; }));
  box.innerHTML = `<div class="rm-line">${on ? `📚 지금 학교 시험 기간 · 하루 목표 <b>${t.pct}%</b>로 줄였어요 · 이 기간 학교 공부 <b>${hm(school)}</b>` : t.from ? `${rmMd(t.from)}~${rmMd(t.to)} 학교 시험 기간 (하루 목표 ${t.pct}%)` : '학교 시험 기간을 넣으면 그동안 편입 하루 목표를 줄여 줘요.'}</div>
    <div class="rm-pform"><input type="date" id="rmT1" value="${t.from || ''}"> ~ <input type="date" id="rmT2" value="${t.to || ''}">
      <select id="rmTp">${[30, 50, 70].map(p => `<option value="${p}" ${(+t.pct || 50) === p ? 'selected' : ''}>목표 ${p}%</option>`).join('')}</select>
      <button class="btn rm-sm" id="rmTsave">저장</button>${t.from ? '<button class="btn rm-sm" id="rmTclr">지우기</button>' : ''}</div>
    <div class="rm-mute">편입 과목(문법·단어·독해·수학 등)이 아닌 과목은 '학교 공부'로 따로 세요. 기간이 끝나면 원래 목표로 돌아가요.</div>`;
  $('rmTsave').onclick = () => { const a = $('rmT1').value, b = $('rmT2').value; if (!a || !b) return; rmSet({ term: { from: a < b ? a : b, to: a < b ? b : a, pct: +$('rmTp').value } }); render(d); };
  if ($('rmTclr')) $('rmTclr').onclick = () => { rmSet({ term: null }); render(d); };
}

// ---------- 할 일에 붙이기 (숙어 · 단단 짝꿍 · 어휘 기출 확인 · 기출 풀기)
function rmItems(d) {
  const end = d.period.end, out = [];
  if (isRest(end) && !rmGet().term) return out;
  const Q = rmIdiomQueue(end), left = Q.due.length + Q.fresh.length;
  if (left || Q.today.done.length) out.push({ rid: 'rm-idiom', title: `어휘·숙어 ${left || Q.today.done.length}개 외우기`, sub: '단어', note: '학습 › 영어 › 어휘 학습 › 목차 고르기 › 숙어·어휘', auto: !left });
  out.push(...rmPairItems(end));
  if (wdOf(end) === '일' && books().some(b => b.sub === '단어' && (b.round || 1) >= 2)) out.push({ rid: 'rm-vocabx', title: '어휘 기출 1단계로 이번 주 단어 확인', sub: '단어', note: '2회독부터 매주' });
  const p = rmPastItem(end); if (p) out.push(p);
  const D = xGet('yp-rm-done', {}), SK = xGet('yp-rpt-done', {});
  return out.filter(x => SK[`${x.rid}|${end}`] !== 'skip').map(x => ({ src: 'rpt', key: 'rp:' + x.rid, rid: x.rid, title: x.title, sub: x.sub, done: !!D[`${x.rid}|${end}`] || !!x.auto, note: x.note, rmPast: x.past }));
}
if (typeof repeatItems === 'function') {
  const rmRepeatItems0 = repeatItems;
  repeatItems = function (d) { const a = rmRepeatItems0.apply(this, arguments); try { return a.concat(rmItems(d)); } catch (e) { console.warn(e); return a; } };
}
if (typeof repeatToggle === 'function') {
  const rmRepeatToggle0 = repeatToggle;
  repeatToggle = function (d, it, on) {
    if (!String(it.rid || '').startsWith('rm-')) return rmRepeatToggle0.apply(this, arguments);
    const end = d.period.end, D = xGet('yp-rm-done', {}), k = `${it.rid}|${end}`;
    if (on) D[k] = 1; else delete D[k];
    const lim = addDays(end, -120); Object.keys(D).forEach(x => { if (x.split('|')[1] < lim && !x.startsWith('rm-past-')) delete D[x]; });
    xSet('yp-rm-done', D);
    if (it.rmPast) { const P = xGet('yp-rm-past', {}); if (on && !P[it.rmPast]) P[it.rmPast] = { s: null, max: 100, at: end }; else if (!on && P[it.rmPast] && P[it.rmPast].s == null) delete P[it.rmPast]; xSet('yp-rm-past', P); }
  };
}
// 9) 학교 시험 기간엔 하루 목표를 줄임
if (typeof dayGoal === 'function') {
  const rmDayGoal0 = dayGoal;
  dayGoal = function (d, day) { const g = rmDayGoal0.apply(this, arguments); try { return g && rmTermOn(day) ? Math.round(g * rmGet().term.pct / 100 / 10) * 10 : g; } catch (e) { return g; } };
}

// ---------- 카드 만들기 + 렌더 연결
rmSection('rmStage', 'goals', 0.5, '편입 단계', '편입 단계', '이론 → 유형 → 심화 → 기출 → 실전');
rmSection('rmSchools', 'goals', 0.6, '목표 학교', '목표 학교', '최대 6곳 · 시험 비율');
rmSection('rmPast', 'goals', 5.5, '기출 체크표', '기출 체크표', '학교 × 연도');
rmSection('rmToeic', 'goals', 5.6, '토익', '토익', '2027 시험 일정');
rmSection('rmTerm', 'goals', 5.7, '학교 시험 기간', '학교 시험 기간', '하루 목표 줄이기');
rmSection('rmCal', 'calendar', 1.5, '편입 일정', '편입 일정', '원서·시험·모의고사·토익');

if (typeof renderBooks === 'function') {
  const rmRenderBooks0 = renderBooks;
  renderBooks = function (d) {
    rmRenderBooks0.apply(this, arguments);
    try { const box = $('bookBody'), h = rmQueueLine(); if (box && h) { const add = box.querySelector('#bkAdd'), row = add && add.parentElement; if (row) row.insertAdjacentHTML('beforebegin', h); else box.insertAdjacentHTML('beforeend', h); } } catch (e) { console.warn(e); }
  };
}
if (typeof drawCal === 'function') {
  const rmDrawCal0 = drawCal;
  drawCal = function (d, ym) { rmDrawCal0.apply(this, arguments); try { rmCalPaint(ym); renderRmCal(d, ym); } catch (e) { console.warn(e); } };
}
if (typeof render === 'function') {
  const rmRender0 = render;
  render = function (d) {
    try { if (d && d.period) rmAdvance(d.period.end); } catch (e) { console.warn(e); }
    const r = rmRender0.apply(this, arguments);
    if (d && d.period) [renderRmStage, renderRmBanner, renderRmSchools, renderRmPast, renderRmToeic, renderRmTerm, renderRmVocab, renderRmIdiom].forEach(f => { try { f(d); } catch (e) { console.error(e); } });
    if (typeof applyHidden === 'function') applyHidden();
    return r;
  };
}
