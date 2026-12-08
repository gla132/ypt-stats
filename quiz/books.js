// 등록된 도서 목록. 새 도서는 사용자가 프로젝트 채팅에서 알려 주면 Claude가 여기에 추가해요.
// 문항은 교재 문제를 옮기지 않고, 도서 목차의 주제에 맞춰 새로 만든 것이에요.
window.BOOKS = [
{id:"kimyoung",title:"김영편입 영어 문법 이론",with:"김영편입 영어 30 CODE 구문독해 (김수환)",publisher:"김영북스",year:"2025~2026",
 basis:"목차는 『문법 이론』 20챕터를 따르고, 구문 문항은 『30 CODE 구문독해』의 관련 Code를 연결했어요.",
 scope:"22단원 (U0 기초 ~ U21 종합 모의) · 기본 315문항, 난이도·자주 나오는 포인트 포함",
 links:[["문법 이론 (교보문고)","https://ebook-product.kyobobook.co.kr/dig/epd/ebook/E000012389616"],["30 CODE 구문독해 (교보문고)","https://ebook-product.kyobobook.co.kr/dig/epd/ebook/E000012694984"]],
 builtin:true},
{id:"gichul1",title:"김영편입 영어 문법 기출 1단계",with:"",publisher:"김영북스",year:"2026",
 basis:"교재의 21단원 목차를 따라요. 단원을 열면 Claude가 그 단원 주제로 요약표와 15문항을 만들고 정답을 한 번 더 검토해요.",
 scope:"21단원 · 문항은 단원별로 즉석 생성",
 links:[["문법 기출 1단계 (교보문고)","https://ebook-product.kyobobook.co.kr/dig/epd/sam/E000013092265"]],
 toc:["동사와 문형","시제","수동태","조동사","가정법","부정사","동명사","분사","접속사","관계사","명사","관사","대명사","형용사","부사","전치사","비교","일치","병치","도치","문의 구성"]}
];
