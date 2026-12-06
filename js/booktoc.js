// 교재 목차 목록 (제목과 개수만 넣음, 본문은 없음). 출처: 서점·출판사 소개 목차 (2026-12 확인)
// items: [짧은 이름, 제목] — 진도 제안·할 일·교재 카드에 그대로 씀
const BOOK_TOC = (() => {
  const md = ['AB (abdicate~avert)', 'AD (abandon~acquit)', 'AD (addict~adverse)', 'AD (advert~amenable)', 'AD (annex~arbitrary)', 'AD (arraign~famish)',
    'AN·A·ANT (adamant~antiseptic)', 'BE·BENE (befall~bounteous)', 'CIRCUM·COM (circuit~commodious)', 'COM (commonplace~compunction)', 'COM (concede~conglomerate)',
    'COM (congregate~contemn)', 'COM (convert~convoy)', 'CONTRA·DE (contraband~defer)', 'DE (defile~depredate)', 'DE (depress~detrimental)', 'DE·DIS (deviate~disorient)',
    'DIS (disparage~divulge)', 'EN (embargo~enhance)', 'EN·EPI (enjoin~epoch)', 'EX (allege~evaporate)', 'EX (evoke~scourge)', 'IN 부정 (enmity~impudent)',
    'IN 부정 (impunity~infinitesimal)', 'IN 부정 (infirm~irrevocable)', 'IN (ambush~incarnate)', 'IN (incense~inhale)', 'IN (inherent~irrigate)',
    'INTER·MAL·MIS (entertain~misuse)', 'OB (hostage~ostentatious)', 'OVER (overall~overwhelm)', 'OUT·PARA (outburst~paraphrase)', 'PER (peremptory~pervert)',
    'PRE (precept~prevail)', 'PRO (proclivity~prosecute)', 'PRO·RE (prospective~recompense)', 'RE (reconcile~remnant)', 'RE (remonstrate~revise)',
    'SE·SUB (seclude~susceptible)', 'SUPER·TRANS (superb~trespass)', 'UN (unarmed~unscrupulous)', 'UN·UNDER·UP (unseemly~uproot)',
    '기타 접두사 AMBI·DIA', '기타 접두사 EU~MONO', '기타 접두사 MULTI~WITH'].map((t, i) => [`${i + 1}강`, '접두사 ' + t.replace(/^기타 접두사 /, '기타 ')]);
  const pre = ['나는 왜 해석이 안 될까?', '품사와 문장성분', '영어의 언어적 특성', '전치사 + 명사 처리'];
  const code = ['명사 + 자동사', '명사 + 자동사 + 형용사/명사', '명사 + 타동사 + 명사', '명사 + 타동사 + 명사1 + 명사2', '명사 + 타동사 + 명사 + 형용사/명사',
    '명사 + 타동사 + 명사 + (준)동사', '전치사구를 동반하는 동사 구문', '명사구', '명사절', '가주어와 가목적어', '부정사·동명사의 의미상 주어', '동사의 시제', '동사의 태',
    '조동사', '가정법', '형용사구', '형용사절', '관계사 생략', '전치사 + 관계대명사', '선행사와 관계절이 분리된 문장', '수량 표현 + of + 관계대명사', '부정사', '부사절',
    '분사구문', '비교급', '최상급', '강조', '도치', '생략', '삽입·동격'];
  const code30 = [...pre.map((t, i) => [`Pre-Code ${i + 1}`, t]), ...code.map((t, i) => [`Code ${i + 1}`, t]),
    ...[...Array(50)].map((_, i) => [`Real Reading ${i + 1}`, '실전 독해'])];
  const ch = [[1, '동사와 문장의 형식'], [7, '시제'], [14, '수동태'], [17, '조동사'], [21, '가정법'], [25, '부정사'], [33, '동명사'], [37, '분사'], [45, '접속사'], [52, '관계사'],
    [60, '명사와 관사'], [66, '대명사'], [69, '형용사'], [73, '부사'], [77, '비교'], [80, '전치사'], [90, '일치'], [92, '병치'], [95, '도치'], [96, '특수구문']];
  const gu = ['1형식: 완전자동사', '2형식: 불완전자동사', '3형식: 완전타동사', '4형식: 수여동사', '5형식: 불완전타동사', '주의할 기본 동사',
    '현재시제', '과거시제', '미래시제', '현재완료', '과거완료·미래완료', '진행시제', '시제일치',
    '수동태의 개념', '문장 형식별 수동태', '주의할 수동태 구문',
    '조동사의 특성, be·have·do', 'can·may·must·should·will', 'need·dare·used to·had better', '조동사+have p.p., 관용표현',
    '불확실한 일에 대한 가정', '사실에 반대되는 가정', 'I wish+가정법 등', '가정법의 대용',
    'to부정사 명사적 용법', 'to부정사 형용사적 용법', 'to부정사 부사적 용법', 'to부정사 의미상 주어', 'to부정사 시제·태·부정', '대부정사·분리부정사', '원형부정사', '독립부정사·관용표현',
    '동명사의 역할', '동명사 의미상 주어', '동명사 시제·태·부정', '동명사 관용표현',
    '분사의 용법', '감정 동사의 분사, 분사 형용사', '유사분사·복합분사', '분사구문 만드는 법', '분사구문 종류와 유의사항', '독립분사구문', 'with 분사구문, 분사형 전치사', '분사구문의 강조',
    '등위접속사', '등위상관접속사', '명사절 접속사: that·if·whether·의문사', '부사절 접속사: 시간', '부사절 접속사: 이유·목적·결과', '부사절 접속사: 조건·양보·양태', '접속부사',
    '관계대명사의 특징과 용법', '관계대명사의 종류', '관계대명사와 전치사', '관계대명사의 생략', '관계대명사의 수일치', '유사관계대명사', '복합관계사', '관계부사',
    '가산명사', '불가산명사', '명사의 수량 표시', '복합명사', '명사의 소유격', '관사의 용법',
    '인칭대명사', '지시대명사', '부정대명사',
    '형용사의 용법', '형용사의 어순과 위치', '주의할 형용사 구문', '혼동하기 쉬운 형용사',
    '부사의 역할·형태', '부사의 위치', '부사의 어순', '주의할 부사의 용법',
    '원급비교', '비교급', '최상급',
    '전치사의 특성', '전치사의 위치와 생략', '방향 전치사', '위치 전치사', '시간 전치사', '원인·이유·목적 전치사', '수단·도구·소유 전치사', '기타 전치사', '주요 전치사구', '전치사에 따라 뜻이 바뀌는 표현',
    '주어와 동사의 수일치', '대명사의 수일치',
    '등위접속사 병치', '등위상관접속사 병치', '비교구문·전치사 병치',
    '도치',
    '부가의문문', 'It ~ that 강조구문', '생략', '동격', '삽입'];
  const grammar = gu.map((t, i) => { const c = ch.filter(x => x[0] <= i + 1).length; return [`Unit ${i + 1}`, `Ch${c} ${ch[c - 1][1]} · ${t}`]; });
  return {
    'md-suneung': { name: 'MD VOCA 수능', by: '문덕·김형탁 · 지수', sub: '단어', unit: 'Day', note: 'PART 1 다의어 · PART 2 어원(접두사·접미사·어근) · PART 3 주제별 어휘. 책의 마지막 Day 번호를 넣어 주세요.' },
    'md-33000': { name: 'MD Vocabulary 33000', by: '문덕 · 지수', sub: '단어', unit: '강', items: md, note: 'Part I·II 접두사 45강. 뒤쪽 고급·최고급·기본 어휘는 따로 넣어 주세요.' },
    'kim-code30': { name: '30 CODE 구문독해', by: '김영편입 · 김영북스', sub: '독해', unit: '개', items: code30, note: 'Pre-Code 4 · Code 30 · Into Real Reading 50' },
    'kim-grammar': { name: '김영편입 문법이론', by: '김영편입 · 김영북스', sub: '문법', unit: 'Unit', items: grammar, note: '20 Chapter · 100 Unit' },
  };
})();
const tocOf = b => b && b.toc && BOOK_TOC[b.toc] && BOOK_TOC[b.toc].items ? BOOK_TOC[b.toc].items : null;
// 범위 이름: 목차가 있으면 'Code 5~6', 'Unit 25~27', '3~5강' / 없으면 단위로
function bkRange(b, a, z) {
  const T = tocOf(b);
  if (!T || !T[a - 1] || !T[z - 1]) return unitTxt(b.unit, a, z);
  const A = T[a - 1][0], Z = T[z - 1][0];
  if (a === z) return A;
  const ma = A.match(/^(.*?)(\d+)(\D*)$/), mz = Z.match(/^(.*?)(\d+)(\D*)$/);
  return ma && mz && ma[1] === mz[1] && ma[3] === mz[3] ? `${ma[1]}${ma[2]}~${mz[2]}${ma[3]}` : `${A} ~ ${Z}`;
}
// 범위 첫 제목 (목차 있을 때만): '· to부정사 명사적 용법 외'
function bkTopic(b, a, z) {
  const T = tocOf(b); if (!T || !T[a - 1]) return '';
  const t = T[a - 1][1].replace(/^Ch\d+ [^·]+ · /, '');
  return ` · ${t}${z > a ? ' 외' : ''}`;
}
