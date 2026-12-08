// 편입 문법 문항 은행 2 (U9~U20). 『문법 이론』 Ch.9~20, 『30 CODE 구문독해』 관련 CODE 주제에 맞춰 새로 작성.
(function(){
const B=window.BANK,D=window.DIFF,H=window.HOT;
const add=(u,diff,hot)=>{B.push(u);D[u.id]=diff;H[u.id]=hot};

add({id:"U9",name:"접속사",src:"이론 Ch.9 · CODE 09·23",
sum:[["등위접속사","and, but, or, so: 같은 성분끼리 연결"],["상관접속사","both A and B, either A or B, neither A nor B, not only A but also B"],["명사절 접속사","that(완전한 절), whether/if(~인지), what(불완전한 절)"],["if의 제약","주어 자리·전치사 뒤에는 if ✗, whether ○"],["부사절 접속사","because, although, while, unless, once, until"],["전치사 vs 접속사","because of / despite + 명사, because / although + 절"]],
tip:"that 뒤에는 완전한 절, what 뒤에는 주어나 목적어가 빠진 불완전한 절이 와요.",
g:[
["빈칸","____ it was raining, we went out.",["Despite","Although","Because of","In spite of"],1,"뒤에 주어+동사가 오므로 접속사 Although예요. Despite는 명사 앞에 써요."],
["빈칸","He was late ____ the heavy traffic.",["because","because of","although","since"],1,"명사구 앞이라 전치사 because of예요."],
["빈칸","I don't know ____ he will come or not.",["that","whether","what","which"],1,"'~인지 아닌지'는 whether (or not)예요."],
["빈칸","____ he said was true.",["That","What","Which","If"],1,"said의 목적어가 빠진 불완전한 절이 주어 자리에 오므로 What이에요."],
["빈칸","The problem is ____ we don't have enough time.",["what","that","which","if"],1,"보어 자리에 완전한 절이 오므로 that이에요."],
["빈칸","She is ____ a kind person that everyone likes her.",["so","such","very","too"],1,"such + a + 형용사 + 명사 + that: 너무 ~해서 …하다."],
["빈칸","You will fail ____ you study harder.",["if","unless","because","while"],1,"'~하지 않으면'은 unless예요."],
["틀린 곳","<u>(A) If</u> he will come <u>(B) or not</u> <u>(C) is</u> not <u>(D) important</u> to me.",["(A)","(B)","(C)","(D)"],0,"주어 자리 명사절에는 if를 못 써요. Whether가 맞아요."],
["틀린 곳","Both Tom <u>(A) and</u> Jerry <u>(B) is</u> <u>(C) coming</u> to <u>(D) the party</u>.",["(A)","(B)","(C)","(D)"],1,"both A and B는 복수 취급이라 are가 맞아요."],
["틀린 곳","<u>(A) Despite</u> he was tired, he <u>(B) kept</u> <u>(C) working</u> <u>(D) until</u> midnight.",["(A)","(B)","(C)","(D)"],0,"뒤에 절이 오므로 접속사 Although가 맞아요."]
],
r:[
["해석","Not only he but also his parents were invited.",["그는 초대받았지만 부모님은 아니었다.","그뿐 아니라 그의 부모님도 초대받았다.","그와 부모님 모두 초대받지 못했다.","그의 부모님만 초대받았다."],1,"not only A but also B: A뿐 아니라 B도."],
["해석","I'll wait here until you come back.",["네가 돌아오기 전에 떠날 것이다.","네가 돌아올 때까지 여기서 기다릴게.","네가 돌아오면 여기서 기다릴게.","네가 돌아오지 않아도 기다릴게."],1,"until: ~할 때까지 (계속)."],
["해석","Once you start, you can't stop.",["한 번만 시작하면 멈출 수 있다.","일단 시작하면 멈출 수 없다.","예전에 시작했지만 멈출 수 없었다.","시작하기 전에는 멈출 수 없다."],1,"접속사 once: 일단 ~하면."],
["구조","It is certain that he will win.<br>진짜 주어는?",["It","certain","that he will win","he"],2,"It은 가주어이고 진짜 주어는 that절이에요."],
["해석","While I agree with you, I can't support the plan.",["네 말에 동의하는 동안 그 계획을 지지할 수 없다.","네 말에 동의하긴 하지만, 그 계획을 지지할 수는 없다.","네 말에 동의하기 때문에 그 계획을 지지한다.","네 말에 동의할 때까지 그 계획을 지지할 수 없다."],1,"while은 '~하는 동안' 외에 '~이지만'(양보)의 뜻도 있어요."]
]},"하하중중중중하상중중"+"중하중하상",[
["전치사 vs 접속사: despite·because of + 명사, although·because + 절",["g0","g1","g9"]],["명사절 that / what / whether 구별",["g2","g3","g4","r3"]],["주어 자리 명사절에는 if ✗, whether ○",["g7"]],["so ~ that / such ~ that, unless",["g5","g6"]],["상관접속사의 수일치와 해석",["g8","r0"]]]);

add({id:"U10",name:"관계사",src:"이론 Ch.10 · CODE 16~21",
sum:[["who / whom / whose","사람 선행사 (주격 / 목적격 / 소유격)"],["which","사물 선행사, 계속적 용법에서 앞 절 전체도 받음"],["that 불가","계속적 용법(, that ✗), 전치사 바로 뒤(in that ✗)"],["what","선행사 포함 = the thing(s) which"],["관계부사","where, when, why, how (= 전치사 + which). the way how ✗"],["복합관계사","whoever, whatever, however: ~든지"]],
tip:"관계대명사 뒤는 불완전한 절, 관계부사 뒤는 완전한 절이에요.",
g:[
["빈칸","This is the house ____ I was born.",["which","where","what","that"],1,"I was born은 완전한 절이라 관계부사 where(= in which)예요."],
["빈칸","I don't understand ____ he said.",["that","which","what","who"],2,"선행사가 없고 said의 목적어가 비어 있으므로 what이에요."],
["빈칸","She has two sons, ____ are doctors.",["both of them","both of whom","both of which","both who"],1,"접속사 없이 두 절을 잇는 계속적 용법, 사람 선행사라서 both of whom이에요."],
["틀린 곳","The man <u>(A) whom</u> I thought <u>(B) was</u> honest <u>(C) turned out</u> <u>(D) to be</u> a liar.",["(A)","(B)","(C)","(D)"],0,"I thought는 삽입절이고 관계사가 was의 주어라서 주격 who예요."],
["빈칸","He said nothing, ____ made her angry.",["that","which","what","who"],1,"앞 절 전체를 받는 계속적 용법은 which예요. that은 못 써요."],
["빈칸","This is the reason ____ he left early.",["why","which","what","how"],0,"이유 선행사 + 완전한 절이라 관계부사 why예요."],
["빈칸","I met a girl ____ father is a famous actor.",["who","whom","whose","which"],2,"'그 소녀의 아버지'라는 소유 관계라서 whose예요."],
["빈칸","This is the city ____ I visited last year.",["where","which","in which","when"],1,"visit은 타동사라 목적어가 빠진 불완전한 절: 관계대명사 which예요."],
["빈칸","____ comes first will get the prize.",["Whoever","Whomever","Anyone","Who that"],0,"주어 자리 + comes의 주어 역할: Whoever(~하는 사람은 누구든)."],
["틀린 곳","This is <u>(A) the way</u> <u>(B) how</u> he <u>(C) solved</u> <u>(D) the problem</u>.",["(A)","(B)","(C)","(D)"],1,"the way와 how는 함께 못 써요. the way 또는 how 하나만."]
],
r:[
["해석","The book which I borrowed from her was interesting.",["나는 재미있는 책을 그녀에게 빌려줬다.","내가 그녀에게서 빌린 책은 재미있었다.","그녀가 나에게서 빌린 책은 재미있었다.","그녀는 재미있는 책을 빌렸다."],1,"which I borrowed from her가 The book을 꾸며요."],
["구조","The girl whose bag was stolen called the police.<br>문장의 본동사는?",["was stolen","called","whose","stolen"],1,"whose bag was stolen은 관계절이에요. 본동사는 called예요."],
["해석","He has a brother, who lives in Seoul.",["그에게는 서울에 사는 형이 여러 명 있다.","그에게는 형이 한 명 있는데, 그 형은 서울에 산다.","그는 서울에서 형과 함께 산다.","서울에 사는 사람은 그의 형이 아니다."],1,"계속적 용법: 형이 한 명뿐이고 그에 대한 설명을 덧붙여요."],
["해석","Whatever you say, I won't change my mind.",["네가 말한 것은 내 마음을 바꾸지 못했다.","네가 무슨 말을 하든 내 마음은 바뀌지 않을 것이다.","네가 말하는 것이 무엇인지 모르겠다.","네가 말하면 마음을 바꾸겠다."],1,"Whatever: 무엇을 ~하든 (양보)."],
["해석","This is the house in which he lived.",["이것은 그가 살 집이다.","이것이 그가 살았던 집이다.","그는 이 집 안에서만 살았다.","이 집에는 그가 살지 않았다."],1,"in which = where: 그가 살았던 (집)."]
]},"하하상상중하하중중중"+"하중중중하",[
["관계대명사(불완전한 절) vs 관계부사(완전한 절)",["g0","g5","g7","r4"]],["what = 선행사 포함, that을 못 쓰는 자리",["g1","g4"]],["수량 표현 + of whom / which",["g2"]],["삽입절 뒤 관계사의 격, 소유격 whose",["g3","g6","r1"]],["the way how ✗, 복합관계사 whoever·whatever",["g8","g9","r3"]]]);

add({id:"U11",name:"명사·관사",src:"이론 Ch.11",
sum:[["셀 수 없는 명사","advice, information, furniture, luggage, equipment, news: a ✗, 복수 ✗"],["수량 형용사","many/few + 복수명사, much/little + 셀 수 없는 명사"],["few vs a few","few 거의 없는, a few 몇몇 (little / a little도 같음)"],["집합명사","police, cattle은 항상 복수 취급"],["a / an","철자가 아니라 첫 발음 기준 (an hour, a university)"],["관사 생략","by bus, go to school(본래 목적), 식사·운동 이름"]],
tip:"수사 + 명사 복합어에서 명사는 단수: a ten-year-old boy.",
g:[
["빈칸","She gave me some useful ____.",["advices","advice","an advice","the advices"],1,"advice는 셀 수 없는 명사라 복수형도, a도 못 써요."],
["빈칸","We don't need ____ information about it.",["many","a few","much","several"],2,"information은 셀 수 없으므로 much예요."],
["빈칸","He is ____ honest man.",["a","an","the","(없음)"],1,"honest는 h가 묵음이라 모음 발음으로 시작: an."],
["빈칸","I go to school ____ bus.",["by","by a","by the","with"],0,"교통수단은 by + 무관사 명사예요."],
["빈칸","The police ____ looking for the thief.",["is","are","was","has been"],1,"police는 항상 복수 취급이에요."],
["빈칸","He is a ten-____ boy.",["years-old","year-old","years old","year olds"],1,"명사 앞 복합 형용사에서는 단수형: ten-year-old."],
["틀린 곳","I bought <u>(A) a lot of</u> <u>(B) furnitures</u> <u>(C) for</u> <u>(D) my new house</u>.",["(A)","(B)","(C)","(D)"],1,"furniture는 셀 수 없는 명사라 -s를 못 붙여요."],
["틀린 곳","<u>(A) An</u> university student <u>(B) visited</u> <u>(C) our school</u> <u>(D) yesterday</u>.",["(A)","(B)","(C)","(D)"],0,"university는 [j] 자음 발음으로 시작하므로 a university예요."],
["빈칸","Two ____ of bread, please.",["loaf","loaves","loafs","a loaf"],1,"loaf의 복수형은 loaves예요."],
["빈칸","There ____ little water left in the bottle.",["is","are","were","have"],0,"water는 셀 수 없는 명사라 단수 동사 is예요."]
],
r:[
["해석","Few people came to the party.",["몇몇 사람이 파티에 왔다.","파티에 온 사람이 거의 없었다.","많은 사람이 파티에 왔다.","사람들이 파티에 조금 늦게 왔다."],1,"few: 거의 없는 (부정의 뜻)."],
["해석","A few people came to the party.",["파티에 온 사람이 거의 없었다.","몇몇 사람이 파티에 왔다.","아무도 파티에 오지 않았다.","사람들이 파티에 많이 왔다."],1,"a few: 몇몇의 (긍정의 뜻)."],
["해석","He took me by the hand.",["그는 손으로 나를 데려갔다.","그는 내 손을 잡았다.","그는 나를 손 옆에 두었다.","그는 손을 써서 나를 붙잡지 않았다."],1,"take 사람 by the 신체 부위: ~의 …을 잡다. 신체 부위 앞에는 the."],
["구조","The number of cars on the road is increasing.<br>주어의 핵심은?",["The number","cars","the road","increasing"],0,"핵심 주어는 The number라서 단수 동사 is예요."],
["해석","She has little money.",["그녀는 돈이 조금 있다.","그녀는 돈이 거의 없다.","그녀는 작은 돈을 가지고 있다.","그녀는 돈이 많지 않아도 행복하다."],1,"little: 거의 없는 (셀 수 없는 명사)."]
]},"하하하하중중중중중하"+"중하상중하",[
["셀 수 없는 명사: advice, information, furniture는 복수·a ✗",["g0","g6","g9"]],["수량 형용사 many/much, few/a few, little",["g1","r0","r1","r4"]],["a / an은 철자가 아니라 발음 기준",["g2","g7"]],["police는 복수, 복합 형용사 ten-year-old",["g4","g5"]],["관사 생략과 the 관용 (by bus, by the hand)",["g3","r2"]],["불규칙 복수형, 주어 핵심 명사 찾기",["g8","r3"]]]);

add({id:"U12",name:"대명사",src:"이론 Ch.12 · CODE 10",
sum:[["재귀대명사","주어 = 목적어일 때(look at herself), 강조(did it herself)"],["가주어·가목적어 it","It is ~ to V / that절, find it 형용사 to V"],["one / another / the other","둘 중 나머지 하나 the other, 셋 이상 중 또 하나 another"],["others / the others","막연한 다른 사람들 others, 나머지 전부 the others"],["that / those","앞 명사 반복 대신 (단수 that, 복수 those)"],["부정대명사","none, each other, either / neither"]],
tip:"비교 대상의 명사를 반복할 때 단수는 that, 복수는 those예요.",
g:[
["빈칸","She looked at ____ in the mirror.",["her","herself","she","hers"],1,"주어와 목적어가 같은 사람이라 재귀대명사예요."],
["빈칸","I have two pens. One is red, and ____ is blue.",["another","the other","other","others"],1,"둘 중 나머지 하나는 the other예요."],
["빈칸","The climate here is milder than ____ of Seoul.",["it","that","those","this"],1,"앞의 단수명사 the climate를 대신하므로 that이에요."],
["빈칸","I found ____ difficult to answer the question.",["that","it","this","its"],1,"가목적어 it, 진목적어는 to answer the question이에요."],
["빈칸","Some people like coffee, and ____ like tea.",["other","others","the other","another"],1,"Some ~, others ~: 어떤 사람들은 ~, 다른 사람들은 ~."],
["빈칸","The ears of a rabbit are longer than ____ of a cat.",["that","those","it","them"],1,"복수명사 the ears를 대신하므로 those예요."],
["틀린 곳","<u>(A) This</u> is <u>(B) important</u> <u>(C) to keep</u> <u>(D) promises</u>.",["(A)","(B)","(C)","(D)"],0,"진주어 to keep promises를 받는 가주어는 It이에요."],
["틀린 곳","Between you and <u>(A) I</u>, <u>(B) this plan</u> <u>(C) won't</u> <u>(D) work</u>.",["(A)","(B)","(C)","(D)"],0,"전치사 between 뒤에는 목적격 me를 써요."],
["빈칸","The two of them helped ____ finish the work.",["each other","themselves each","one other","others"],0,"서로: each other."],
["빈칸","None of the money ____ been spent.",["has","have","are","were"],0,"none of + 셀 수 없는 명사는 단수 취급이에요."]
],
r:[
["구조","It is important to exercise every day.<br>진짜 주어는?",["It","important","to exercise every day","every day"],2,"It은 가주어, 진짜 주어는 to부정사구예요."],
["해석","He made it clear that he would quit.",["그는 그만두는 것을 깨끗하게 했다.","그는 그만두겠다는 것을 분명히 했다.","그는 그만둘지 분명하지 않았다.","그가 그만둔 것은 분명했다."],1,"make it clear that ~: ~을 분명히 하다 (가목적어 it)."],
["해석","To know is one thing, and to teach is another.",["아는 것과 가르치는 것은 같다.","아는 것과 가르치는 것은 별개다.","아는 것이 가르치는 것보다 중요하다.","알아야 가르칠 수 있다."],1,"A is one thing, and B is another: A와 B는 별개다."],
["해석","She did the work herself.",["그녀는 자신을 위해 일했다.","그녀가 그 일을 직접 했다.","그녀는 혼자 있기 위해 일했다.","그녀는 스스로를 일하게 했다."],1,"강조 용법의 재귀대명사: 직접, 몸소."],
["해석","Those who work hard will succeed.",["저 사람들은 열심히 일해서 성공했다.","열심히 일하는 사람들은 성공할 것이다.","열심히 일하는 사람만 그들을 성공시킨다.","그들은 열심히 일했지만 성공하지 못했다."],1,"those who ~: ~하는 사람들."]
]},"하하중중중상중상하상"+"하중상중하",[
["비교 대상 반복: that(단수) / those(복수)",["g2","g5"]],["가주어·가목적어 it",["g3","g6","r0","r1"]],["one / another / the other / others",["g1","g4","r2"]],["재귀대명사와 격 (between you and me)",["g0","g7","r3"]],["none · each other · those who",["g8","g9","r4"]]]);

add({id:"U13",name:"형용사",src:"이론 Ch.13",
sum:[["서술적 용법만","asleep, alive, alike, afraid, aware: 명사 앞에 못 씀"],["-thing + 형용사","something cold, nothing special"],["혼동 형용사","considerable(상당한)/considerate(사려 깊은), sensible(분별 있는)/sensitive(민감한), economic(경제의)/economical(절약하는)"],["난이 형용사","easy, hard, difficult: It is ~ for 사람 to V, 사람 주어 ✗"],["the + 형용사","~한 사람들 (복수 취급)"],["위치에 따른 뜻","the present king(현재의) / the members present(참석한)"]],
tip:"This problem is difficult to solve (O) / This problem is difficult to solve it (X): 목적어를 다시 쓰지 않아요.",
g:[
["빈칸","I want something ____ to drink.",["cold","colds","coldly","a cold"],0,"-thing으로 끝나는 대명사는 형용사가 뒤에서 꾸며요."],
["빈칸","The ____ baby is in the room.",["asleep","sleeping","sleep","slept"],1,"asleep은 서술적 용법만 가능해서 명사 앞에는 sleeping을 써요."],
["틀린 곳","<u>(A) The alive</u> fish <u>(B) was put</u> <u>(C) into</u> <u>(D) the tank</u>.",["(A)","(B)","(C)","(D)"],0,"alive는 명사 앞에 못 써요. The live (living) fish가 맞아요."],
["빈칸","He made a ____ amount of money.",["considerate","considerable","consider","considering"],1,"'상당한' 양은 considerable이에요. considerate는 '사려 깊은'."],
["빈칸","She is very ____ to criticism.",["sensible","sensitive","sense","sensibly"],1,"'민감한'은 sensitive예요. sensible은 '분별 있는'."],
["틀린 곳","This problem <u>(A) is</u> <u>(B) difficult</u> for me <u>(C) to solve</u> <u>(D) it</u>.",["(A)","(B)","(C)","(D)"],3,"주어 This problem이 solve의 목적어라서 it을 다시 쓰지 않아요."],
["빈칸","The ____ are not always happy.",["rich","riches","richness","rich man"],0,"the + 형용사 = ~한 사람들 (복수)."],
["빈칸","We need a more ____ car that uses less fuel.",["economic","economical","economy","economics"],1,"'절약하는, 경제적인'은 economical이에요. economic은 '경제(학)의'."],
["빈칸","It was ____ of you to help her.",["considerable","considerate","consider","considering"],1,"of you가 오는 사람 성격 형용사: considerate(사려 깊은)."],
["빈칸","The twins look ____.",["alike","like","likely","liking"],0,"look alike: 서로 닮아 보이다. like는 뒤에 목적어가 필요해요."]
],
r:[
["해석","She is aware of the danger.",["그녀는 위험을 무시한다.","그녀는 그 위험을 알고 있다.","그녀는 위험에서 깨어났다.","그녀는 위험해 보인다."],1,"be aware of: ~을 알고 있다."],
["해석","He is the last man to tell a lie.",["그는 거짓말을 한 마지막 사람이다.","그는 결코 거짓말할 사람이 아니다.","그는 마지막에 거짓말을 했다.","그는 거짓말을 가장 늦게 알아챈다."],1,"the last man to V: 결코 ~할 사람이 아니다."],
["해석","The present king lives in this palace.",["선물을 받은 왕이 이 궁전에 산다.","현재의 왕이 이 궁전에 산다.","출석한 왕이 이 궁전에 산다.","왕은 이 궁전을 선물했다."],1,"명사 앞 present: 현재의."],
["해석","The members present at the meeting agreed.",["현재의 회원들이 회의에 동의했다.","회의에 참석한 회원들은 동의했다.","회원들은 회의를 선물로 받았다.","회의에 참석하지 않은 회원들이 동의했다."],1,"명사 뒤 present: 참석한, 출석한."],
["구조","I found the movie boring.<br>boring의 역할은?",["주어","목적어","목적격 보어","수식어"],2,"find O C: boring은 목적어 the movie를 설명하는 목적격 보어예요."]
]},"하중중중중상하상상중"+"하중상상중",[
["서술적 용법만 쓰는 형용사 (asleep, alive, alike, aware)",["g1","g2","g9","r0"]],["형태가 비슷한 형용사 뜻 구별",["g3","g4","g7","g8"]],["난이 형용사 구문: 목적어 중복 ✗",["g5"]],["-thing + 형용사, the + 형용사 = 사람들",["g0","g6"]],["위치에 따라 뜻이 바뀌는 present, the last man to V",["r1","r2","r3"]]]);

add({id:"U14",name:"부사",src:"이론 Ch.14",
sum:[["-ly로 뜻이 바뀌는 부사","hard(열심히)/hardly(거의 ~않다), late(늦게)/lately(최근에), high(높이)/highly(매우), near(가까이)/nearly(거의)"],["부정 부사","hardly, scarcely, seldom, rarely: not과 같이 ✗"],["비교급 강조","much, even, far, still (very ✗)"],["too / either","긍정 동의 too, 부정 동의 either"],["enough 위치","형용사·부사 뒤 (old enough)"],["ago / already / yet","ago는 과거시제, yet은 부정·의문문"]],
tip:"hardly 자체가 부정어라서 don't hardly, can hardly not은 틀려요.",
g:[
["빈칸","He works very ____.",["hard","hardly","harder","hardness"],0,"'열심히'는 hard예요. hardly는 '거의 ~않다'."],
["빈칸","I can ____ believe it. (거의 믿을 수 없다)",["hard","hardly","not hardly","hardness"],1,"'거의 ~않다'는 hardly예요."],
["빈칸","Have you seen him ____?",["late","lately","later","latest"],1,"'최근에'는 lately예요."],
["빈칸","She is ____ better than her sister.",["very","much","more","so"],1,"비교급 강조는 much (very ✗)."],
["빈칸","I didn't like the movie, and he didn't, ____.",["too","either","also","neither"],1,"부정문에 대한 동의는 either예요."],
["빈칸","He is old ____ to drive.",["enough","very","too","so"],0,"형용사 + enough + to V: ~할 만큼 충분히."],
["틀린 곳","I <u>(A) can</u> <u>(B) hardly not</u> <u>(C) believe</u> <u>(D) it</u>.",["(A)","(B)","(C)","(D)"],1,"hardly가 이미 부정이라 not을 함께 쓰면 안 돼요."],
["빈칸","He left the company three years ____.",["ago","before","since","later"],0,"지금 기준 '~ 전에'는 ago + 과거시제예요."],
["빈칸","This is a ____ recommended book.",["high","highly","height","higher"],1,"'매우'라는 뜻의 부사는 highly예요."],
["틀린 곳","She <u>(A) has</u> <u>(B) already</u> <u>(C) finished</u> the report <u>(D) yet</u>.",["(A)","(B)","(C)","(D)"],3,"yet은 부정문·의문문에 써요. 긍정문의 '벌써'는 already 하나로 충분해요."]
],
r:[
["해석","He hardly ever goes out.",["그는 열심히 외출한다.","그는 거의 외출하지 않는다.","그는 가끔 외출한다.","그는 외출하기 어렵다."],1,"hardly ever: 거의 ~하지 않다."],
["해석","I have not finished it yet.",["나는 이미 그것을 끝냈다.","나는 아직 그것을 끝내지 못했다.","나는 그것을 끝낼 생각이 없다.","나는 그것을 다시 끝냈다."],1,"부정문의 yet: 아직."],
["해석","She is still working.",["그녀는 조용히 일하고 있다.","그녀는 아직도 일하고 있다.","그녀는 일을 멈췄다.","그녀는 여전히 일자리가 없다."],1,"still: 아직도, 여전히."],
["해석","The price is too high for me to buy.",["가격이 높아서 내가 살 수 있다.","가격이 너무 비싸서 내가 살 수 없다.","나는 비싸도 살 것이다.","가격이 높아야 내가 산다."],1,"too ~ to V: 너무 ~해서 …할 수 없다."],
["해석","Nearly everyone came.",["가까운 사람들이 모두 왔다.","거의 모든 사람이 왔다.","아무도 오지 않았다.","모두 가까이 다가왔다."],1,"nearly: 거의."]
]},"하하중중중하중하상중"+"중하하중상",[
["-ly로 뜻이 바뀌는 부사: hard/hardly, late/lately, high/highly, near/nearly",["g0","g1","g2","g8","r4"]],["부정 부사 hardly·seldom은 not과 같이 ✗",["g6","r0"]],["비교급 강조 much, 부정문의 either",["g3","g4"]],["enough · ago · already · yet의 쓰임",["g5","g7","g9","r1","r2"]],["too ~ to V 해석",["r3"]]]);

add({id:"U15",name:"비교",src:"이론 Ch.15 · CODE 25~26",
sum:[["원급","as 원급 as, not so(as) 원급 as, 배수 + as ~ as"],["비교급","비교급 + than, 강조 much·even·far·still"],["the 비교급, the 비교급","~할수록 더 …하다"],["최상급 대용","비교급 + than any other + 단수명사, No other ~ 비교급 than"],["라틴 비교","superior / inferior / prior / senior to (than ✗)"],["관용 표현","no more than(겨우), no more A than B(B가 아니듯 A도 아니다), not so much A as B(A라기보다 B)"]],
tip:"비교 대상은 같은 종류끼리: His salary is higher than that of his boss.",
g:[
["빈칸","This bag is ____ than that one.",["heavy","heavier","heaviest","more heavy"],1,"than이 있으므로 비교급 heavier예요."],
["빈칸","She is as tall ____ her mother.",["than","as","so","like"],1,"원급 비교 as ~ as예요."],
["빈칸","The ____ you practice, the better you become.",["much","more","most","many"],1,"the 비교급, the 비교급: ~할수록 더 …하다."],
["빈칸","This car is superior ____ that one.",["than","to","from","as"],1,"superior는 than이 아니라 to를 써요."],
["빈칸","He is taller than any other ____ in his class.",["student","students","the students","a student"],0,"any other 뒤에는 단수명사예요."],
["빈칸","This is ____ interesting book I have ever read.",["more","the most","most","the more"],1,"I have ever read와 함께 최상급 the most예요."],
["빈칸","His salary is higher than ____ of his boss.",["it","that","those","this"],1,"비교 대상은 salary끼리: 단수 that이에요."],
["틀린 곳","This problem is <u>(A) very</u> <u>(B) more</u> <u>(C) difficult</u> than <u>(D) that one</u>.",["(A)","(B)","(C)","(D)"],0,"비교급 강조는 much·even·far예요. very는 못 써요."],
["틀린 곳","<u>(A) No other</u> mountain in the world <u>(B) is</u> <u>(C) highest</u> than <u>(D) Everest</u>.",["(A)","(B)","(C)","(D)"],2,"No other ~ 비교급 than: higher가 맞아요."],
["빈칸","I have no ____ than 1,000 won. (겨우 천 원)",["more","less","much","little"],0,"no more than = only (겨우)."]
],
r:[
["해석","The more, the better.",["더 많은 것이 더 좋았다.","많을수록 더 좋다.","더 좋은 것이 더 많다.","많지만 좋지는 않다."],1,"the 비교급, the 비교급."],
["해석","He is no more a fool than you are.",["그는 너보다 더 바보다.","네가 바보가 아닌 것처럼 그도 바보가 아니다.","그는 너만큼 바보다.","그는 더 이상 너를 바보라고 하지 않는다."],1,"no more A than B: B가 아닌 것처럼 A도 아니다."],
["해석","She is not so much a singer as an actress.",["그녀는 배우라기보다는 가수다.","그녀는 가수라기보다는 배우다.","그녀는 가수도 배우도 아니다.","그녀는 노래를 많이 하지 않는 배우다."],1,"not so much A as B: A라기보다는 B."],
["해석","This room is twice as large as that one.",["이 방은 저 방의 절반 크기다.","이 방은 저 방보다 두 배 크다.","이 방과 저 방은 크기가 같다.","이 방은 두 번 넓혔다."],1,"배수 + as ~ as: ~의 몇 배."],
["해석","Nothing is more precious than time.",["시간은 아무것도 아니다.","시간보다 더 소중한 것은 없다.","시간이 없으면 소중한 것도 없다.","소중한 시간은 거의 없다."],1,"Nothing ~ 비교급 than: 최상급의 뜻."]
]},"하하중중중하상중상상"+"하상상중중",[
["비교급 강조 much·even·far (very ✗)",["g7"]],["라틴 비교 superior to, the 비교급 the 비교급",["g2","g3","r0"]],["최상급 대용: any other + 단수명사, No other ~ 비교급",["g4","g8","r4"]],["비교 대상 일치 (than that of)",["g6"]],["no more than / no more A than B / not so much A as B",["g9","r1","r2"]],["원급 as ~ as와 배수 표현",["g1","r3"]]]);

add({id:"U16",name:"전치사",src:"이론 Ch.16",
sum:[["시간 at / on / in","at 시각, on 날짜·요일, in 월·연도·계절"],["by vs until","by 기한까지 완료, until 그때까지 계속"],["for vs during","for + 숫자 기간, during + 특정 기간 명사"],["전치사 vs 접속사","during/while, despite/although, because of/because"],["동사 + 전치사","depend on, consist of, result in(결과) / result from(원인)"],["전치사구 관용","under construction, beyond description, against(~에 반대하여)"]],
tip:"Despite of는 틀려요: Despite 또는 In spite of.",
g:[
["빈칸","The meeting starts ____ 3 p.m.",["in","on","at","for"],2,"시각 앞에는 at이에요."],
["빈칸","I was born ____ May 5, 2002.",["in","on","at","for"],1,"특정 날짜 앞에는 on이에요."],
["빈칸","Please finish the report ____ Friday.",["until","by","for","during"],1,"기한까지 '완료'하는 것은 by예요."],
["빈칸","I'll wait here ____ 6 o'clock.",["by","until","since","for"],1,"그때까지 '계속' 기다리는 것은 until이에요."],
["빈칸","He stayed in Paris ____ three weeks.",["during","for","while","since"],1,"숫자로 된 기간 앞에는 for예요."],
["빈칸","She fell asleep ____ the movie.",["while","during","for","when"],1,"특정 기간 명사 앞에는 전치사 during이에요."],
["빈칸","This book consists ____ ten chapters.",["in","of","with","from"],1,"consist of: ~로 구성되다."],
["틀린 곳","<u>(A) During</u> I was <u>(B) in</u> London, I <u>(C) visited</u> <u>(D) many</u> museums.",["(A)","(B)","(C)","(D)"],0,"뒤에 절이 오므로 접속사 While이 맞아요."],
["빈칸","The accident resulted ____ two deaths.",["from","in","of","on"],1,"결과를 낳는 것은 result in이에요. result from은 원인."],
["틀린 곳","<u>(A) Despite of</u> the rain, the game <u>(B) was</u> <u>(C) held</u> <u>(D) as planned</u>.",["(A)","(B)","(C)","(D)"],0,"Despite 또는 In spite of가 맞아요."]
],
r:[
["해석","Success depends on your effort.",["성공은 네 노력을 무시한다.","성공은 네 노력에 달려 있다.","성공하면 노력이 필요 없다.","네 노력은 성공 덕분이다."],1,"depend on: ~에 달려 있다."],
["해석","He is against the plan.",["그는 그 계획에 찬성한다.","그는 그 계획에 반대한다.","그는 그 계획 옆에 있다.","그는 그 계획을 기대고 있다."],1,"against: ~에 반대하여."],
["해석","Her illness resulted from overwork.",["그녀의 병 때문에 과로하게 됐다.","그녀의 병은 과로 때문에 생겼다.","그녀는 병이 나서 일을 그만뒀다.","그녀의 과로는 결과가 좋았다."],1,"A result from B: A는 B에서 비롯되다 (B가 원인)."],
["해석","The bridge is under construction.",["다리 아래에서 공사를 한다.","그 다리는 공사 중이다.","다리 공사가 끝났다.","다리를 건설할 계획이다."],1,"under construction: 공사 중."],
["해석","The view was beautiful beyond description.",["경치는 설명보다 덜 아름다웠다.","경치는 말로 표현할 수 없을 만큼 아름다웠다.","경치를 설명하기 전에 아름다웠다.","아름다운 경치에 대한 설명이 있었다."],1,"beyond description: 말로 다 할 수 없는."]
]},"하하중중하중중중상중"+"하하상중상",[
["시간 전치사 at / on / in",["g0","g1"]],["by(기한) vs until(계속), for(숫자 기간) vs during(특정 기간)",["g2","g3","g4","g5"]],["전치사 vs 접속사: during/while, despite/although",["g7","g9"]],["동사 + 전치사 짝: consist of, result in/from, depend on",["g6","g8","r0","r2"]],["뜻을 만드는 전치사구: under, beyond, against",["r1","r3","r4"]]]);

add({id:"U17",name:"일치",src:"이론 Ch.17",
sum:[["단수 취급","the number of, each·every, 시간·거리·금액 덩어리, 동명사·명사절 주어"],["복수 취급","a number of, the + 형용사(사람들), police"],["B에 일치","not only A but also B, either A or B, neither A nor B"],["A에 일치","A as well as B, A with B"],["부분 표현","most·all·some·half·분수 + of + 명사: of 뒤 명사에 일치"],["주어 찾기","주어 뒤 수식어(전치사구·관계절·분사구)를 걷어내기"]],
tip:"도치 문장에서는 동사 뒤에 오는 진짜 주어에 맞춰요: Among the guests were two actors.",
g:[
["빈칸","The number of students ____ increasing.",["is","are","have been","were"],0,"the number of: '~의 수'라서 단수예요."],
["빈칸","A number of students ____ absent today.",["is","are","was","has been"],1,"a number of: '많은'이라서 복수명사에 맞춰 복수예요."],
["빈칸","Each of the boys ____ his own room.",["have","has","are having","having"],1,"each는 단수 취급이에요."],
["틀린 곳","The list of items <u>(A) that</u> you ordered <u>(B) are</u> <u>(C) on</u> the table <u>(D) now</u>.",["(A)","(B)","(C)","(D)"],1,"진짜 주어는 단수 The list: is가 맞아요."],
["빈칸","Not only you but also he ____ wrong.",["are","is","am","be"],1,"not only A but also B는 B(he)에 맞춰요."],
["빈칸","Two hours ____ a long time to wait.",["is","are","were","have been"],0,"시간을 한 덩어리로 보면 단수예요."],
["빈칸","Most of the books ____ written in English.",["is","are","was","has been"],1,"most of 뒤 명사가 복수 books라서 복수예요."],
["빈칸","Most of the water ____ polluted.",["are","is","were","have been"],1,"most of 뒤 명사가 셀 수 없는 water라서 단수예요."],
["빈칸","The rich ____ not always happy.",["is","are","was","has"],1,"the + 형용사 = 부자들 (복수)."],
["틀린 곳","He, as well as his friends, <u>(A) are</u> <u>(B) going</u> <u>(C) to</u> <u>(D) the concert</u>.",["(A)","(B)","(C)","(D)"],0,"A as well as B는 A(He)에 맞춰 is예요."]
],
r:[
["구조","The man who sells flowers on the corner of the street is my uncle.<br>is의 주어는?",["The man","flowers","the street","the corner"],0,"who sells ~ street는 관계절이에요. 주어는 The man."],
["구조","Learning foreign languages is fun.<br>동사가 단수 is인 이유는?",["languages가 단수라서","동명사구 주어는 단수 취급이라서","fun이 단수라서","현재시제라서"],1,"동명사(구) 주어는 단수 취급이에요."],
["구조","Either you or I am going to call him.<br>am은 무엇에 맞췄나?",["you","I","him","Either"],1,"either A or B는 B(I)에 맞춰요."],
["구조","Among the guests were two famous actors.<br>were의 주어는?",["the guests","two famous actors","Among","guests and actors"],1,"장소 부사구가 앞으로 나온 도치: 주어는 동사 뒤 two famous actors."],
["구조","What we need is more time.<br>이 문장의 주어는?",["What we need","we","more time","need"],0,"명사절 What we need가 주어라서 단수 is예요."]
]},"하하하중중중중중하상"+"중하중상중",[
["수식어구를 걷어내고 진짜 주어 찾기",["g3","r0","r4"]],["the number of / a number of, each, the + 형용사",["g0","g1","g2","g8"]],["B에 일치 vs A에 일치 (as well as)",["g4","g9","r2"]],["부분 표현 + of + 명사: of 뒤 명사에 일치",["g6","g7"]],["시간·동명사 주어는 단수, 도치 문장의 주어",["g5","r1","r3"]]]);

add({id:"U18",name:"병치",src:"이론 Ch.18",
sum:[["기본 원칙","and·but·or로 잇는 요소는 같은 형태·품사"],["준동사 병치","to V and (to) V, Ving and Ving"],["품사 병치","명사-명사, 형용사-형용사"],["동사 병치","시제와 형태를 맞추기 (came, took, and went)"],["상관접속사","both A and B, either A or B: A와 B 형태 일치"],["비교 병치","would rather A than B, to V than to V"]],
tip:"병렬 요소 사이에 절이 끼어들면 병치가 깨져요: long, boring, and unoriginal (O).",
g:[
["빈칸","She likes swimming, running, and ____.",["to dance","dancing","dance","danced"],1,"swimming, running과 같은 동명사 형태예요."],
["빈칸","He wants to travel and ____ new people.",["meets","meet","meeting","met"],1,"to travel and (to) meet: to 뒤 동사원형으로 병치해요."],
["빈칸","The job requires patience and ____.",["creative","creativity","creatively","create"],1,"명사 patience와 병치되는 명사 creativity예요."],
["빈칸","She is not only smart but also ____.",["kindness","kind","kindly","being kind"],1,"형용사 smart와 병치되는 형용사 kind예요."],
["빈칸","I would rather walk than ____ a taxi.",["taking","take","to take","took"],1,"would rather A than B: A와 B 모두 동사원형이에요."],
["틀린 곳","He <u>(A) came</u> home, <u>(B) took</u> a shower, and <u>(C) going</u> <u>(D) to bed</u>.",["(A)","(B)","(C)","(D)"],2,"came, took과 같은 과거형 went가 맞아요."],
["틀린 곳","The film was <u>(A) long</u>, <u>(B) boring</u>, and <u>(C) it lacked</u> <u>(D) originality</u>.",["(A)","(B)","(C)","(D)"],2,"long, boring과 병치되려면 형용사(unoriginal)가 와야 해요."],
["빈칸","Reading books is as important as ____ them.",["to write","writing","write","written"],1,"주어 Reading과 병치되는 동명사 writing이에요."],
["빈칸","She spends her time either reading or ____.",["to sleep","sleeping","sleep","slept"],1,"either A or B: reading과 같은 sleeping이에요."],
["틀린 곳","It is <u>(A) better</u> <u>(B) to give</u> than <u>(C) receiving</u> <u>(D) help</u>.",["(A)","(B)","(C)","(D)"],2,"to give와 병치: to receive가 맞아요."]
],
r:[
["구조","He promised to call me and to visit me soon.<br>to call과 병렬인 것은?",["me","to visit","soon","promised"],1,"and가 to call과 to visit을 이어요."],
["해석","She is both beautiful and intelligent.",["그녀는 아름답지만 똑똑하지 않다.","그녀는 아름답고 똑똑하기도 하다.","그녀는 아름답거나 똑똑하다.","그녀는 아름다움보다 지성을 원한다."],1,"both A and B: A와 B 둘 다."],
["구조","I enjoy cooking, but my sister prefers eating.<br>but이 잇는 두 요소는?",["cooking과 eating","I enjoy cooking과 my sister prefers eating","my와 sister","enjoy와 prefers"],1,"but이 두 개의 절 전체를 이어요."],
["해석","Neither he nor I was invited.",["그와 나 둘 다 초대받았다.","그도 나도 초대받지 못했다.","그는 초대받았지만 나는 아니다.","나만 초대받았다."],1,"neither A nor B: A도 B도 아니다."],
["구조","The teacher told us to sit down, open our books, and read quietly.<br>told us 뒤에서 병렬인 것은?",["sit down / open / read","us / books","to / and","down / quietly"],0,"to 뒤의 동사원형 sit, open, read가 병렬이에요."]
]},"하중하하중중상중중상"+"하하중중상",[
["준동사 병치: to V·Ving 형태 맞추기",["g0","g1","g7","g8","g9","r0","r4"]],["품사 병치: 명사-명사, 형용사-형용사",["g2","g3","g6","r1"]],["동사 시제 병치",["g5"]],["would rather A than B",["g4"]],["접속사가 잇는 덩어리 찾기",["r2","r3"]]]);

add({id:"U19",name:"도치",src:"이론 Ch.19 · CODE 28",
sum:[["부정어 문두","Never, Little, Hardly, Seldom, Not only + 조동사 + 주어 + 동사"],["Only 문두","Only + 부사(구·절) + 조동사 + 주어 (Only then did I ~)"],["Not until","Not until ~ + 조동사 + 주어: ~하고 나서야 비로소"],["No sooner / Hardly","No sooner had S p.p. than ~, Hardly had S p.p. when ~"],["장소·보어 문두","장소 부사구 + 자동사 + 주어, 보어 + be + 주어"],["So / Neither","So + 조동사 + 주어(긍정 동의), Neither + 조동사 + 주어(부정 동의)"]],
tip:"일반동사는 do / does / did를 앞으로 꺼내서 도치해요: Never did I ~.",
g:[
["빈칸","Never ____ such a beautiful sight.",["I have seen","have I seen","I saw","seen I have"],1,"부정어 Never가 문두에 오면 조동사 + 주어로 도치해요."],
["빈칸","Little ____ that he was in danger.",["he knew","did he know","he did know","knew he"],1,"Little 문두 + 일반동사: did he know."],
["빈칸","Only then ____ the truth.",["I realized","did I realize","I did realize","realized I"],1,"Only + 부사 문두 도치: did I realize."],
["빈칸","Not only ____ smart, but he is also kind.",["he is","is he","does he","he does"],1,"Not only 문두 + be동사: is he."],
["빈칸","A: I can't swim. B: ____.",["So can I","Neither can I","Neither I can","So I can't"],1,"부정에 대한 동의: Neither + 조동사 + 주어."],
["빈칸","No sooner ____ home than it began to rain.",["I had arrived","had I arrived","I arrived","did I arrived"],1,"No sooner had S p.p. than ~: ~하자마자 …했다."],
["빈칸","On the hill ____.",["stand an old castle","stands an old castle","does stand an old castle","standing an old castle"],1,"장소 부사구 문두 + 자동사: 동사 + 주어, 주어가 단수라 stands."],
["틀린 곳","<u>(A) Hardly</u> <u>(B) I had</u> <u>(C) finished</u> my meal <u>(D) when</u> the phone rang.",["(A)","(B)","(C)","(D)"],1,"Hardly 문두 → had I finished로 도치해요."],
["틀린 곳","Only <u>(A) after</u> the meeting <u>(B) he realized</u> <u>(C) his</u> <u>(D) mistake</u>.",["(A)","(B)","(C)","(D)"],1,"Only + 부사구 문두 → did he realize로 도치해요."],
["빈칸","____ I known the answer, I would have told you.",["If","Had","Have","Did"],1,"If I had known에서 if를 생략한 도치: Had I known."]
],
r:[
["해석","Never have I seen such a thing.",["나는 그런 것을 자주 봤다.","나는 그런 것을 본 적이 전혀 없다.","나는 그런 것을 보지 않을 것이다.","그런 것은 나를 본 적이 없다."],1,"Never + 도치: 결코 ~한 적이 없다."],
["해석","Not until yesterday did I know the news.",["어제까지 그 소식을 알고 있었다.","어제가 되어서야 비로소 그 소식을 알았다.","어제는 그 소식을 몰랐고 지금도 모른다.","어제 이후로 소식을 모른다."],1,"Not until A + 도치: A하고 나서야 비로소 ~하다."],
["해석","Happy are those who are content.",["행복한 사람들은 만족한다.","만족하는 사람들은 행복하다.","행복하면 만족할 수 있다.","그들은 행복해서 만족했다."],1,"보어 Happy가 문두로 나간 도치: Those who are content are happy."],
["구조","Under the table lay a cat.<br>이 문장의 주어는?",["the table","a cat","lay","Under"],1,"장소 부사구 문두 도치: 주어는 동사 뒤 a cat."],
["해석","So tired was he that he fell asleep.",["그는 피곤해서 잠을 줄였다.","그는 너무 피곤해서 잠들었다.","그는 잠들어서 피곤하지 않았다.","그는 피곤했지만 잠들지 않았다."],1,"So + 형용사 + be + 주어 + that: 너무 ~해서 …하다."]
]},"하중중중하상상중중중"+"하상상중중",[
["부정어(Never, Little, Hardly) 문두 → 조동사 + 주어",["g0","g1","g7","r0"]],["Only + 부사(구) / Not until 문두 도치",["g2","g8","r1"]],["No sooner ~ than / Hardly ~ when",["g5","g7"]],["장소 부사구·보어 문두 도치",["g6","r2","r3","r4"]],["Not only 도치, Neither + 조동사 + 주어, if 생략 도치",["g3","g4","g9"]]]);

add({id:"U20",name:"특수구문",src:"이론 Ch.20 · CODE 27·29·30",
sum:[["It is ~ that 강조","강조할 말을 It is와 that 사이에 (사람이면 who도 가능, which ✗)"],["do 강조","do / does / did + 동사원형: 정말로"],["부가의문문","앞이 긍정이면 부정, 부정어(hardly 등)가 있으면 긍정. Let's ~, shall we?"],["생략","부사절의 '주어 + be' 생략: When (I was) young, If (it is) necessary"],["동격 that","the fact / news / rumor that + 완전한 절"],["삽입","주어와 동사 사이 I believe, I think, it seems"]],
tip:"동격 that 뒤에는 완전한 절, 관계대명사 that 뒤에는 불완전한 절이에요.",
g:[
["빈칸","It was Tom ____ broke the window.",["which","that","what","whom"],1,"It was ~ that 강조 구문이에요 (사람이라 who도 가능)."],
["빈칸","She ____ love him. (정말 사랑했다)",["did","does loved","was","did loved"],0,"강조의 did + 동사원형: did love."],
["빈칸","You are a student, ____?",["aren't you","are you","don't you","isn't it"],0,"앞이 긍정 be동사라서 부정 aren't you예요."],
["빈칸","Let's go out, ____?",["will you","shall we","don't we","won't we"],1,"Let's ~의 부가의문문은 shall we예요."],
["빈칸","The fact ____ he lied surprised us.",["which","that","what","who"],1,"뒤에 완전한 절이 오는 동격 that이에요."],
["빈칸","____ young, he lived in Busan.",["When","When he","When was","While being he"],0,"When (he was) young: 부사절의 주어 + be 생략."],
["빈칸","She hardly eats, ____?",["does she","doesn't she","is she","isn't she"],0,"hardly가 부정어라서 부가의문문은 긍정 does she예요."],
["틀린 곳","It was <u>(A) in 2010</u> <u>(B) which</u> he <u>(C) moved</u> <u>(D) to Seoul</u>.",["(A)","(B)","(C)","(D)"],1,"It was ~ that 강조 구문: which가 아니라 that이에요."],
["틀린 곳","The news <u>(A) which</u> she won the prize <u>(B) made</u> her parents <u>(C) very</u> <u>(D) happy</u>.",["(A)","(B)","(C)","(D)"],0,"뒤에 완전한 절이 오는 동격이라 that이 맞아요."],
["빈칸","He is, ____, the best player on the team.",["I believe","I believe it","believing","to believe"],0,"삽입절 I believe예요."]
],
r:[
["해석","It was yesterday that I met her.",["나는 어제 그녀를 만나지 않았다.","내가 그녀를 만난 것은 바로 어제였다.","어제는 그녀를 만날 수 있었다.","그녀는 어제 나를 만났다고 했다."],1,"It was ~ that 강조: 바로 ~였다."],
["해석","I do believe you.",["나는 너를 믿는 척한다.","나는 너를 정말로 믿는다.","나는 너를 믿어야 한다.","나는 너를 믿지 않는다."],1,"do 강조: 정말로."],
["해석","There is no doubt that he is honest.",["그가 정직한지 의심스럽다.","그가 정직하다는 것은 의심할 여지가 없다.","그는 의심이 없는 정직한 사람이다.","그가 정직하지 않다는 것은 확실하다."],1,"no doubt that ~: that절은 doubt의 동격."],
["해석","If necessary, I will help you.",["도와주는 것이 필요하지 않다.","필요하다면 도와줄게.","네가 필요할 때만 도와줬다.","필요한 것이 있으면 말해 줘."],1,"If (it is) necessary: 주어 + be 생략."],
["구조","The rumor that he had quit turned out false.<br>that절의 역할은?",["rumor를 꾸미는 관계절","rumor와 동격인 명사절","turned의 목적어","부사절"],1,"that 뒤가 완전한 절이고 rumor의 내용을 말하므로 동격이에요."]
]},"하중하중중상상중상중"+"하하중중상",[
["It is ~ that 강조 구문 (which ✗)",["g0","g7","r0"]],["do 강조와 삽입절",["g1","g9","r1"]],["부가의문문: 부정어·Let's 주의",["g2","g3","g6"]],["동격 that (완전한 절) vs 관계대명사 that",["g4","g8","r2","r4"]],["부사절의 '주어 + be' 생략",["g5","r3"]]]);

window.PLANNED=[["U21","종합 모의","U0~U20 섞어서"]];
})();

// U9~U14 검수 반영 (2026-12-07): 난이도 수정, 소단원과 같거나 거의 같은 기본 문항은 출제에서 뺌
(function(){const D=window.DIFF,set=(u,i,v)=>{D[u]=D[u].slice(0,i)+v+D[u].slice(i+1)};set("U14",14,"하");set("U11",12,"중");
window.RETIRED=["U9-g4","U10-g7","U11-g0","U12-g0","U12-g3","U12-g9","U12-r2","U13-g0","U13-g7","U13-r4","U14-g2","U9-g0","U9-g3","U10-g0","U10-g8","U10-r0","U10-r3","U11-g5","U11-g9","U12-g7","U14-g0","U14-g5"];})();
