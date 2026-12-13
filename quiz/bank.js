// 편입 문법 잠금형 퀴즈 문항 은행 (U0~U8). 문항은 김영편입 『문법 이론』·『30 CODE 구문독해』 목차 주제에 맞춰 새로 작성.
// g: 문법(빈칸·틀린 곳), r: 구문(해석·구조). a = 정답 인덱스(0부터).
window.BANK = [
{id:"U0",name:"문장성분·품사",src:"이론 Preview · Pre-Code",
sum:[["주어 S","누가/무엇이. 명사·대명사·명사구·명사절"],["동사 V","~하다/~이다. 문장의 중심"],["목적어 O","~을/를. 명사 자리"],["보어 C","주어나 목적어를 설명. 명사·형용사 (부사 ✗)"],["수식어 M","형용사는 명사를, 부사는 동사·형용사·문장을 꾸밈"],["전치사 + 명사","하나의 수식어 덩어리. 주어·동사 찾을 때 괄호로 묶기"]],
tip:"보어 자리에 부사가 오면 틀려요. look·seem·sound·become·find O + 형용사.",
g:[
["빈칸","She looks ____ today.",["happily","happy","happiness","to happily"],1,"look은 2형식 동사라서 보어 자리에 형용사가 와요."],
["빈칸","He ran ____ to catch the bus.",["quick","quickly","quickness","quicker than"],1,"동사 ran을 꾸미는 자리라서 부사예요."],
["빈칸","Her ____ surprised everyone.",["succeed","successful","success","successfully"],2,"소유격 Her 뒤, 문장의 주어 자리라서 명사가 필요해요."],
["빈칸","The news sounds ____.",["strangely","strange","strangeness","to strangely"],1,"sound는 2형식 동사라서 보어로 형용사를 써요."],
["빈칸","I found the book very ____.",["interest","interesting","interestingly","interests"],1,"find O C의 목적격 보어 자리라서 형용사예요."],
["틀린 곳","The <u>(A) children</u> played <u>(B) happy</u> in the park <u>(C) until</u> <u>(D) dark</u>.",["(A)","(B)","(C)","(D)"],1,"played를 꾸미는 수식어 자리라서 부사 happily가 맞아요."],
["틀린 곳","She <u>(A) became</u> <u>(B) a famous</u> <u>(C) singer</u> <u>(D) quick</u>.",["(A)","(B)","(C)","(D)"],3,"became을 꾸미는 부사 자리라서 quickly가 맞아요."],
["빈칸","The plan seems ____ to me.",["reasonably","reasonable","reason","reasoning"],1,"seem은 2형식 동사라서 보어로 형용사를 써요."],
["빈칸","The teacher spoke ____ so that everyone could understand.",["careful","carefully","care","carefulness"],1,"동사 spoke를 꾸미는 부사 자리예요."],
["틀린 곳","<u>(A) Most</u> of the <u>(B) students</u> <u>(C) felt</u> <u>(D) nervously</u> before the exam.",["(A)","(B)","(C)","(D)"],3,"feel은 2형식 동사라서 보어로 형용사 nervous를 써요."]
],
r:[
["구조","The man standing by the door is my teacher.<br>이 문장의 본동사는?",["standing","is","by","teacher"],1,"standing by the door는 The man을 꾸미는 분사구예요. 본동사는 is예요."],
["구조","What she said made me angry.<br>이 문장의 주어는?",["What she said","she","me","angry"],0,"명사절 What she said 전체가 주어이고 본동사는 made예요."],
["해석","I found the box empty.",["나는 빈 상자를 찾았다.","나는 그 상자가 비어 있다는 것을 알게 됐다.","나는 상자를 비웠다.","나는 빈 상자를 찾지 못했다."],1,"5형식 find O C: 목적어 the box가 empty한 상태임을 알게 됐다는 뜻이에요."],
["구조","The students in the library are studying hard.<br>주어의 핵심 명사는?",["students","library","hard","studying"],0,"in the library는 수식어(전치사구)예요. 핵심 주어는 students라서 동사도 복수 are예요."],
["해석","She made him a cake.",["그녀는 그를 케이크로 만들었다.","그녀는 그에게 케이크를 만들어 주었다.","그녀는 그가 케이크를 만들게 했다.","그녀는 그와 케이크를 만들었다."],1,"4형식 make I.O. D.O.: ~에게 ~을 만들어 주다."]
]},

{id:"U1",name:"동사와 문형",src:"이론 Ch.1 · CODE 01~07",
sum:[["1형식 S V","rise, happen, arrive, appear (목적어 ✗)"],["2형식 S V C","be, become, seem, look, sound, taste + 형용사"],["3형식 S V O","enter, reach, discuss, marry, resemble (전치사 ✗)"],["4형식 S V I.O. D.O.","give, send, buy, make, ask"],["4→3형식 전치사","give·send → to / buy·make → for / ask → of"],["5형식 S V O C","make·find·keep O + 형용사, want O + to V"]],
tip:"explain, say, suggest, introduce는 4형식 불가: explain it to me (O), explain me it (X).",
g:[
["빈칸","He ____ the meeting room quietly.",["entered","entered into","entered to","entered in"],0,"enter는 '들어가다'일 때 타동사라서 전치사 없이 목적어를 써요."],
["빈칸","We discussed ____ for hours.",["about the problem","the problem","on the problem","of the problem"],1,"discuss는 타동사라서 about을 붙이지 않아요."],
["빈칸","The sun ____ in the east.",["raises","rises","is raised","rise up"],1,"rise는 자동사(떠오르다), raise는 타동사(올리다)예요."],
["빈칸","She ____ her bag on the table and sat down.",["lay","laid","lain","lied"],1,"'놓다'는 타동사 lay-laid-laid예요. lay는 자동사 lie(눕다)의 과거형이에요."],
["빈칸","He gave a present ____ me.",["for","to","of","with"],1,"give는 3형식으로 바꿀 때 to를 써요."],
["빈칸","She bought a new dress ____ her daughter.",["to","for","of","on"],1,"buy는 3형식으로 바꿀 때 for를 써요."],
["빈칸","Can I ask a favor ____ you?",["to","for","of","at"],2,"ask는 3형식으로 바꿀 때 of를 써요."],
["틀린 곳","They <u>(A) reached</u> <u>(B) at the station</u> <u>(C) just</u> <u>(D) in time</u>.",["(A)","(B)","(C)","(D)"],1,"reach는 타동사라서 at 없이 reached the station이에요."],
["틀린 곳","Please <u>(A) explain</u> <u>(B) me</u> <u>(C) how</u> this machine <u>(D) works</u>.",["(A)","(B)","(C)","(D)"],1,"explain은 4형식으로 못 써요. explain to me how ~가 맞아요."],
["빈칸","I want you ____ here tomorrow.",["stay","to stay","staying","stayed"],1,"want는 5형식에서 목적격 보어로 to부정사를 써요."]
],
r:[
["구조","The soup tastes salty.<br>이 문장은 몇 형식?",["1형식","2형식","3형식","5형식"],1,"taste + 형용사 보어: S V C 2형식이에요."],
["해석","They elected him chairman.",["그들은 그를 위해 의장을 뽑았다.","그들은 그를 의장으로 선출했다.","그들은 그와 의장을 뽑았다.","그들은 의장이 그를 뽑게 했다."],1,"5형식 elect O C: O를 C로 선출하다."],
["해석","He kept the door open.",["그는 열린 문을 지켰다.","그는 문을 열어 두었다.","그는 계속 문을 열려고 했다.","그는 문을 열고 들어왔다."],1,"5형식 keep O C: O를 C 상태로 유지하다."],
["구조","There lived an old man in the village.<br>이 문장의 주어는?",["There","an old man","the village","lived"],1,"There + V + S 구문: 진짜 주어는 동사 뒤의 an old man이에요."],
["해석","She considers him honest.",["그녀는 정직한 그를 배려한다.","그녀는 그가 정직하다고 생각한다.","그녀는 그에게 정직하라고 한다.","그녀는 정직하게 그를 대한다."],1,"5형식 consider O C: O를 C라고 여기다."]
]},

{id:"U2",name:"시제",src:"이론 Ch.2 · CODE 12",
sum:[["현재완료 have p.p.","과거에 시작해 지금과 연결 (since, for, already, ever)"],["과거","명확한 과거 시점 (yesterday, ago, last ~, in 2020)"],["과거완료 had p.p.","과거 시점보다 더 앞선 일"],["미래완료 will have p.p.","미래 시점까지의 완료 (By next ~)"],["진행형","특정 시점에 진행 중인 동작"],["시간·조건 부사절","when, if, as soon as 절에서는 현재가 미래를 대신"]],
tip:"현재완료는 yesterday, ago, last ~, When ~? 같은 명확한 과거 표현과 함께 못 써요.",
g:[
["빈칸","I ____ here since 2020.",["live","lived","have lived","am lived"],2,"since + 과거 시점: 지금까지 이어지므로 현재완료예요."],
["빈칸","When I arrived, the train ____ already ____.",["has, left","had, left","was, leaving","did, leave"],1,"도착한 과거 시점보다 기차가 떠난 게 먼저라서 과거완료예요."],
["빈칸","If it ____ tomorrow, we will stay home.",["rains","will rain","rained","would rain"],0,"조건 부사절에서는 현재시제가 미래를 대신해요."],
["빈칸","He ____ to Paris last year.",["has gone","went","has been","goes"],1,"last year는 명확한 과거라서 과거시제예요."],
["빈칸","By next month, she ____ here for ten years.",["works","will work","will have worked","has worked"],2,"By + 미래 시점까지의 완료·계속: 미래완료예요."],
["빈칸","I ____ TV when he called me.",["watched","was watching","have watched","am watching"],1,"전화가 온 그 순간 진행 중이던 일이라 과거진행형이에요."],
["틀린 곳","I <u>(A) have seen</u> him <u>(B) yesterday</u> <u>(C) at the</u> <u>(D) station</u>.",["(A)","(B)","(C)","(D)"],0,"yesterday는 명확한 과거라서 현재완료와 못 써요. saw가 맞아요."],
["틀린 곳","He <u>(A) has finished</u> his homework two hours <u>(B) ago</u> <u>(C) and</u> <u>(D) went</u> out.",["(A)","(B)","(C)","(D)"],0,"ago는 과거 표현이라 has finished → finished예요."],
["빈칸","I'll call you as soon as I ____ home.",["get","will get","got","would get"],0,"시간 부사절(as soon as)에서는 현재가 미래를 대신해요."],
["빈칸","Water ____ at 100°C.",["boils","boiled","is boiling","has boiled"],0,"변하지 않는 사실은 현재시제로 써요."]
],
r:[
["해석","I have lost my key.",["나는 열쇠를 잃어버린 적이 있다.","나는 열쇠를 잃어버렸다 (그래서 지금 없다).","나는 열쇠를 잃어버리는 중이다.","나는 열쇠를 잃어버릴 것이다."],1,"현재완료의 결과 용법: 과거의 일이 지금까지 영향을 줘요."],
["해석","He has been to Japan twice.",["그는 일본에 두 번 가 본 적이 있다.","그는 일본에 두 번째 가 있다.","그는 일본에 두 번 갔다가 돌아오는 중이다.","그는 일본에서 두 해를 보냈다."],0,"have been to: ~에 가 본 적이 있다 (경험)."],
["해석","She had left before I arrived.",["내가 도착한 뒤 그녀가 떠났다.","내가 도착하기 전에 그녀는 이미 떠났다.","그녀는 내가 도착하기 전에 떠날 것이다.","그녀는 내가 도착할 때 떠나고 있었다."],1,"과거완료: 도착(과거)보다 떠난 일이 먼저예요."],
["해석","I have been waiting for an hour.",["나는 한 시간 전에 기다렸다.","나는 한 시간째 기다리고 있다.","나는 한 시간 기다릴 것이다.","나는 한 시간을 기다린 적이 있다."],1,"현재완료진행: 과거부터 지금까지 계속 진행 중이에요."],
["해석","The train leaves at 7 tomorrow.",["기차는 어제 7시에 떠났다.","기차는 내일 7시에 떠난다.","기차는 매일 7시에 떠났었다.","기차는 7시에 떠나는 중이었다."],1,"확정된 일정은 현재시제로 미래를 나타낼 수 있어요."]
]},

{id:"U3",name:"수동태",src:"이론 Ch.3 · CODE 13",
sum:[["기본형","be + p.p. (+ by 행위자)"],["진행·완료 수동","be being p.p. / have been p.p."],["조동사 수동","조동사 + be p.p."],["자동사는 수동 ✗","happen, occur, take place, appear, disappear, consist of"],["지각·사역동사 수동","원형 보어 → to V (He was made to do it)"],["by 이외 전치사","interested in, covered with, known to, made of/from"]],
tip:"It is said that S V = S is said to V. that절이 더 앞선 때면 to have p.p.",
g:[
["빈칸","The letter ____ by Tom yesterday.",["wrote","was written","has written","is writing"],1,"편지는 '쓰여지는' 대상이라 수동태예요."],
["빈칸","The bridge ____ now.",["is building","is being built","has built","built"],1,"지금 지어지고 있는 중: 진행 수동 be being p.p.예요."],
["빈칸","This problem must ____ soon.",["solve","be solved","solved","being solved"],1,"조동사 뒤 수동태는 be p.p.예요."],
["빈칸","He was made ____ the work.",["do","to do","doing","done"],1,"사역동사 make의 수동태에서는 원형이 to부정사로 바뀌어요."],
["빈칸","The accident ____ last night.",["was happened","happened","was happening by","has been happened"],1,"happen은 자동사라서 수동태로 못 써요."],
["빈칸","She is interested ____ music.",["at","in","with","by"],1,"be interested in: ~에 관심이 있다."],
["빈칸","The mountain is covered ____ snow.",["by","with","of","at"],1,"be covered with: ~로 덮여 있다."],
["틀린 곳","The meeting <u>(A) was taken place</u> <u>(B) in</u> the main hall <u>(C) last</u> <u>(D) Friday</u>.",["(A)","(B)","(C)","(D)"],0,"take place는 자동사구라서 수동태 불가: took place가 맞아요."],
["틀린 곳","He <u>(A) was seen</u> <u>(B) enter</u> the building <u>(C) by</u> <u>(D) a guard</u>.",["(A)","(B)","(C)","(D)"],1,"지각동사 see의 수동태에서는 원형이 to부정사로: to enter (또는 entering)."],
["빈칸","English ____ in many countries.",["speaks","is spoken","is speaking","has spoken"],1,"영어는 '말해지는' 대상이라 수동태예요."]
],
r:[
["해석","The window was broken by the boy.",["창문이 소년을 깨뜨렸다.","창문은 그 소년에 의해 깨졌다.","소년은 깨진 창문 옆에 있었다.","소년이 창문을 깨려고 했다."],1,"be p.p. by: ~에 의해 ~되다."],
["해석","It is said that he is rich.",["그는 부자라고 말했다.","그는 부자라고들 한다.","그는 부자였다고 한다.","그가 부자가 될 거라고 한다."],1,"It is said that ~: ~라고들 한다."],
["해석","He is said to have been rich.",["그는 지금 부자라고 한다.","그는 (예전에) 부자였다고 한다.","그는 부자가 될 거라고 한다.","그는 부자라고 말한다."],1,"to have been: 말하는 시점(현재)보다 앞선 과거예요."],
["해석","The book was given to me by her.",["내가 그녀에게 그 책을 주었다.","그녀가 나에게 그 책을 주었다.","그 책이 그녀를 나에게 주었다.","그녀는 나에게 책을 받았다."],1,"수동태를 능동으로 풀면 She gave the book to me예요."],
["해석","The house is being painted.",["그 집은 페인트칠이 끝났다.","그 집은 페인트칠되고 있는 중이다.","그 집은 페인트칠될 것이다.","그 집이 페인트를 칠하고 있다."],1,"be being p.p.: ~되고 있는 중이다."]
]},

{id:"U4",name:"조동사",src:"이론 Ch.4 · CODE 14",
sum:[["must have p.p.","~했음에 틀림없다 (강한 추측)"],["can't have p.p.","~했을 리가 없다"],["may have p.p.","~했을지도 모른다"],["should have p.p.","~했어야 했는데 (안 했다)"],["need not have p.p.","~할 필요가 없었는데 (했다)"],["주장·요구·제안 that절","insist, suggest, demand, necessary that S (should) 동사원형"]],
tip:"had better·would rather 뒤에는 동사원형. used to V(~하곤 했다) vs be used to Ving(~에 익숙하다).",
g:[
["빈칸","You ____ have seen him; he was in Busan then.",["must","can't","should","would"],1,"그때 부산에 있었으니 봤을 리가 없다: can't have p.p."],
["빈칸","He ____ have arrived by now; his train came an hour ago.",["must","can't","need not","ought not"],0,"기차가 한 시간 전에 왔으니 도착했음에 틀림없다: must have p.p."],
["빈칸","You ____ have told me earlier. I didn't know.",["should","must","can't","need"],0,"더 일찍 말했어야 했는데 (안 했다): should have p.p."],
["빈칸","I ____ rather stay home than go out.",["would","must","should","could"],0,"would rather A than B: B하느니 차라리 A하겠다."],
["빈칸","You had better ____ now.",["leave","to leave","leaving","left"],0,"had better 뒤에는 동사원형이에요."],
["빈칸","He suggested that she ____ a doctor.",["see","sees","saw","will see"],0,"제안 동사 suggest의 that절은 (should) 동사원형이에요."],
["빈칸","We used to ____ in this town.",["live","living","lived","be lived"],0,"used to + 동사원형: ~하곤 했다, 예전에 ~였다."],
["틀린 곳","You <u>(A) cannot be</u> <u>(B) too</u> <u>(C) careful</u> <u>(D) to drive</u>.",["(A)","(B)","(C)","(D)"],3,"cannot be too ~ in Ving: ~할 때 아무리 ~해도 지나치지 않다. in driving이 맞아요."],
["틀린 곳","It is <u>(A) necessary</u> that he <u>(B) attends</u> <u>(C) the meeting</u> <u>(D) tomorrow</u>.",["(A)","(B)","(C)","(D)"],1,"necessary that절은 (should) 동사원형: attend가 맞아요."],
["빈칸","You ____ have bought it; I already had one.",["needn't","mustn't","couldn't","wouldn't"],0,"살 필요가 없었는데 샀다: need not have p.p."]
],
r:[
["해석","He may have missed the bus.",["그는 버스를 놓칠지도 모른다.","그는 버스를 놓쳤을지도 모른다.","그는 버스를 놓쳤음에 틀림없다.","그는 버스를 놓쳐도 된다."],1,"may have p.p.: 과거에 대한 약한 추측이에요."],
["해석","You should have studied harder.",["너는 더 열심히 공부해야 한다.","너는 더 열심히 공부했어야 했는데 (안 했다).","너는 분명 열심히 공부했다.","너는 열심히 공부할 필요가 없었다."],1,"should have p.p.: 과거에 하지 않은 일에 대한 후회·비난이에요."],
["해석","She cannot have said so.",["그녀는 그렇게 말할 수 없다.","그녀가 그렇게 말했을 리가 없다.","그녀는 그렇게 말하면 안 됐다.","그녀는 그렇게 말할 필요가 없었다."],1,"cannot have p.p.: ~했을 리가 없다."],
["해석","I used to play soccer.",["나는 축구에 익숙하다.","나는 (예전에) 축구를 하곤 했다.","나는 축구를 하는 데 쓰였다.","나는 축구를 할 것이다."],1,"used to V: 과거의 습관 (지금은 하지 않음)."],
["해석","You may well be angry.",["너는 화를 내도 괜찮다.","네가 화를 내는 것도 당연하다.","너는 화를 내지 않는 게 좋다.","너는 아마 화가 났을 것이다."],1,"may well V: ~하는 것도 당연하다."]
]},

{id:"U5",name:"가정법",src:"이론 Ch.5 · CODE 15",
sum:[["가정법 과거","If S 과거(were), S would V: 현재 사실의 반대"],["가정법 과거완료","If S had p.p., S would have p.p.: 과거 사실의 반대"],["혼합 가정법","If S had p.p.(과거), S would V now(현재)"],["I wish / as if","+ 과거(현재 반대) / + had p.p.(과거 반대)"],["if 생략 도치","Were I ~ / Had I p.p. ~ / Should S V ~"],["~가 없다면","Without / But for = If it were not for / Had it not been for"]],
tip:"It's time S 과거동사: 벌써 ~할 시간이다 (가정법 과거).",
g:[
["빈칸","If I ____ rich, I would buy a house.",["am","were","had been","will be"],1,"현재 사실의 반대: 가정법 과거 If S were ~."],
["빈칸","If she had studied, she ____ the exam.",["would pass","would have passed","will pass","passed"],1,"과거 사실의 반대: 가정법 과거완료 would have p.p."],
["빈칸","I wish I ____ fly.",["can","could","will","may"],1,"I wish + 가정법 과거: 지금 이룰 수 없는 소망이에요."],
["빈칸","He talks as if he ____ everything.",["know","knew","has known","will know"],1,"as if + 가정법 과거: 마치 다 아는 것처럼 (실제로는 모름)."],
["빈칸","____ I you, I would not do that.",["If","Were","Had","Should"],1,"If I were you에서 if를 생략하고 도치하면 Were I you예요."],
["빈칸","____ it not for water, nothing could live.",["Were","Had","If","Without"],0,"If it were not for에서 if를 생략한 도치 Were it not for예요."],
["빈칸","If I had taken the medicine then, I ____ better now.",["would feel","would have felt","felt","will feel"],0,"혼합 가정법: 과거(then)의 일이 현재(now)에 영향을 줘요."],
["틀린 곳","If he <u>(A) had left</u> earlier, he <u>(B) would catch</u> <u>(C) the train</u> <u>(D) yesterday</u>.",["(A)","(B)","(C)","(D)"],1,"yesterday의 일이라 would have caught가 맞아요."],
["틀린 곳","It's <u>(A) time</u> you <u>(B) go</u> <u>(C) to</u> <u>(D) bed</u>.",["(A)","(B)","(C)","(D)"],1,"It's time + 가정법 과거: you went to bed (또는 should go)."],
["빈칸","But for your help, I ____ failed.",["would have","will have","had","have"],0,"But for(~가 없었다면) + 과거 이야기: would have p.p."]
],
r:[
["해석","If I had known, I would have told you.",["내가 안다면 너에게 말해 줄 텐데.","내가 알았더라면 너에게 말해 줬을 텐데 (몰랐다).","내가 알았기 때문에 너에게 말했다.","내가 알게 되면 너에게 말할 것이다."],1,"가정법 과거완료: 과거 사실의 반대예요."],
["해석","I wish I had met her.",["그녀를 만나면 좋겠다.","그녀를 만났더라면 좋았을 텐데.","나는 그녀를 만나고 싶다.","그녀를 만나서 다행이다."],1,"I wish + had p.p.: 과거에 이루지 못한 일에 대한 아쉬움이에요."],
["해석","Without his advice, I would have failed.",["그의 조언 없이도 나는 실패하지 않았다.","그의 조언이 없었다면 나는 실패했을 것이다.","그의 조언 때문에 나는 실패했다.","그의 조언이 없으면 나는 실패할 것이다."],1,"Without + would have p.p.: ~가 없었다면 ~했을 것이다."],
["해석","Had I known the truth, I would have acted differently.",["나는 진실을 알았고 다르게 행동했다.","진실을 알았더라면 나는 다르게 행동했을 것이다.","진실을 알게 되면 다르게 행동할 것이다.","나는 진실을 가졌기에 다르게 행동했다."],1,"Had I known = If I had known (if 생략 도치)."],
["해석","If it should rain tomorrow, the game will be canceled.",["내일 비가 와야 경기가 취소된다.","혹시라도 내일 비가 온다면 경기는 취소될 것이다.","내일 비가 왔으면 경기가 취소됐을 것이다.","내일 비가 올 것이므로 경기는 취소됐다."],1,"If S should V: 혹시라도 ~한다면 (가능성이 낮은 미래)."]
]},

{id:"U6",name:"부정사",src:"이론 Ch.6 · CODE 08·11·22",
sum:[["명사적","주어·목적어·보어 (decide to V, It is ~ to V)"],["형용사적","명사 뒤 수식 (a friend to talk with: 전치사 남김)"],["부사적","목적·결과·감정 원인·판단 근거"],["to have p.p.","본동사보다 앞선 때"],["의미상 주어","for + 목적격 / 성격 형용사(kind, foolish) 뒤 of + 목적격"],["원형부정사","사역 make·have·let, 지각 see·hear + O + 원형"]],
tip:"too ~ to V에서 문장 주어가 부정사의 목적어면 다시 쓰지 않아요. enough는 형용사 뒤: old enough to V.",
g:[
["빈칸","She decided ____ abroad next year.",["to study","studying","study","to studying"],0,"decide는 to부정사를 목적어로 취해요."],
["빈칸","It is very kind ____ you to help me.",["for","of","to","with"],1,"kind처럼 사람의 성격을 나타내는 형용사 뒤에서는 의미상 주어가 of + 목적격이에요."],
["빈칸","He seems ____ ill yesterday.",["to be","to have been","being","be"],1,"아팠던 때(yesterday)가 seems(현재)보다 앞서므로 완료부정사예요."],
["빈칸","I have no friend ____.",["to talk","to talk with","talking with","talk with"],1,"talk with a friend처럼 전치사가 필요해서 형용사적 용법에서도 with를 남겨요."],
["빈칸","The box is too heavy for me ____.",["to lift it","to lift","lifting","lift"],1,"주어 the box가 lift의 목적어라서 it을 다시 쓰지 않아요."],
["틀린 곳","She made him <u>(A) to write</u> the report <u>(B) again</u> <u>(C) before</u> he <u>(D) left</u>.",["(A)","(B)","(C)","(D)"],0,"사역동사 make의 목적격 보어는 동사원형: write가 맞아요."],
["빈칸","It took me two hours ____ the report.",["finish","to finish","finishing","finished"],1,"It takes 사람 시간 to V: ~하는 데 시간이 걸리다."],
["빈칸","She was the first woman ____ the prize.",["win","to win","won","wins"],1,"the first + 명사 + to V: ~한 최초의 (형용사적 용법)."],
["빈칸","I don't know what ____ next.",["do","to do","doing","done"],1,"의문사 + to V: 무엇을 ~해야 할지."],
["틀린 곳","He <u>(A) is</u> <u>(B) enough old</u> <u>(C) to drive</u> <u>(D) a car</u>.",["(A)","(B)","(C)","(D)"],1,"enough는 형용사 뒤에 와요: old enough."]
],
r:[
["해석","He grew up to be a famous doctor.",["그는 유명한 의사가 되기 위해 자랐다.","그는 자라서 유명한 의사가 되었다.","그는 유명한 의사처럼 자랐다.","그는 유명한 의사가 되려고 노력했다."],1,"부사적 용법의 결과: 자라서 ~가 되었다."],
["해석","I was surprised to hear the news.",["나는 소식을 들으려고 놀랐다.","나는 그 소식을 듣고 놀랐다.","나는 놀라운 소식을 들었다.","나는 소식을 들어서 놀라게 했다."],1,"감정 형용사 + to V: 감정의 원인이에요."],
["해석","She must be foolish to believe him.",["그녀는 그를 믿기 위해 어리석어야 한다.","그를 믿다니 그녀는 어리석은 게 틀림없다.","그녀는 어리석어서 그를 믿지 않는다.","그녀는 그를 믿을 만큼 어리석지 않다."],1,"판단의 근거: ~하다니."],
["해석","To tell the truth, I don't like it.",["진실을 말하기 위해 나는 그것을 싫어한다.","사실대로 말하자면, 나는 그게 싫다.","진실을 말하는 것은 싫다.","나는 진실을 말하는 것을 좋아하지 않는다."],1,"독립부정사 To tell the truth: 사실대로 말하자면."],
["해석","He has no house to live in.",["그는 집 안에서 살지 않는다.","그에게는 살 집이 없다.","그는 집에 살 필요가 없다.","그는 집에 살기 싫어한다."],1,"형용사적 용법: live in a house에서 in이 남아요."]
]},

{id:"U7",name:"동명사",src:"이론 Ch.7 · CODE 08·11",
sum:[["동명사만 목적어","finish, enjoy, avoid, mind, deny, consider, postpone, give up"],["to부정사만 목적어","want, hope, decide, plan, agree, refuse, promise"],["둘 다 (뜻 다름)","remember·forget to V 할 일 / Ving 한 일, regret, try"],["전치사 to + Ving","look forward to, be used to, object to, when it comes to"],["의미상 주어","소유격·목적격 + Ving (his being honest)"],["관용 표현","There is no Ving, It is no use Ving, be worth Ving, cannot help Ving, On Ving"]],
tip:"stop to V의 to V는 목적어가 아니라 목적의 부사적 용법이에요 (~하려고 멈추다).",
g:[
["빈칸","I'm looking forward to ____ you again.",["see","seeing","seen","be seen"],1,"look forward to의 to는 전치사라서 동명사가 와요."],
["빈칸","He finally finished ____ the book.",["to read","reading","read","to reading"],1,"finish는 동명사만 목적어로 취해요."],
["빈칸","Remember ____ the door when you leave.",["locking","to lock","lock","locked"],1,"앞으로 할 일을 기억하라는 뜻이라 remember to V예요."],
["빈칸","There is no ____ what will happen tomorrow.",["to tell","telling","tell","told"],1,"There is no Ving: ~할 수 없다."],
["빈칸","I'm used to ____ up early.",["get","getting","got","have got"],1,"be used to의 to는 전치사라서 동명사가 와요."],
["틀린 곳","This book <u>(A) is</u> really <u>(B) worth</u> <u>(C) to read</u> <u>(D) twice</u>.",["(A)","(B)","(C)","(D)"],2,"be worth 뒤에는 동명사: reading이 맞아요."],
["빈칸","She is good at ____.",["cook","cooking","to cook","cooked"],1,"전치사 at 뒤에는 동명사가 와요."],
["빈칸","I object to ____ like a child.",["treat","being treated","be treated","treating"],1,"내가 '대우받는' 쪽이고 to는 전치사라서 being treated예요."],
["빈칸","He gave up ____ last year.",["to smoke","smoking","smoke","smoked"],1,"give up은 동명사를 목적어로 취해요."],
["틀린 곳","I <u>(A) can't help</u> <u>(B) to laugh</u> <u>(C) at</u> his <u>(D) jokes</u>.",["(A)","(B)","(C)","(D)"],1,"cannot help Ving: ~하지 않을 수 없다. laughing이 맞아요."]
],
r:[
["해석","I remember meeting her before.",["나는 전에 그녀를 만날 것을 기억한다.","나는 전에 그녀를 만났던 것을 기억한다.","나는 그녀를 만나서 기억이 났다.","나는 그녀를 만나는 것을 잊었다."],1,"remember Ving: (과거에) ~한 것을 기억하다."],
["해석","He stopped smoking.",["그는 담배를 피우려고 멈췄다.","그는 담배를 끊었다.","그는 담배를 계속 피웠다.","그는 담배를 피우다 들켰다."],1,"stop Ving: ~하는 것을 그만두다. stop to V는 ~하려고 멈추다."],
["해석","I'm sure of his being honest.",["나는 정직하다고 확신한다.","나는 그가 정직하다고 확신한다.","그는 내가 정직하다고 확신한다.","나는 그에게 정직하겠다고 확신한다."],1,"his는 동명사 being의 의미상 주어예요."],
["해석","She regrets not studying harder.",["그녀는 더 열심히 공부하지 않을 것을 후회한다.","그녀는 더 열심히 공부하지 않은 것을 후회한다.","그녀는 유감스럽게도 공부하지 않는다.","그녀는 공부를 열심히 해서 후회하지 않는다."],1,"regret Ving: (과거에) ~한 것을 후회하다. 부정은 not Ving."],
["해석","On hearing the news, she cried.",["그 소식에 관해 그녀는 울었다.","그 소식을 듣자마자 그녀는 울었다.","그녀는 소식을 들으려고 울었다.","그녀는 울면서 소식을 들었다."],1,"On Ving: ~하자마자."]
]},

{id:"U8",name:"분사·분사구문",src:"이론 Ch.8 · CODE 24",
sum:[["Ving","능동·진행 (the man sitting there)"],["p.p.","수동·완료 (a car repaired yesterday)"],["감정동사","감정을 주면 Ving, 느끼면 p.p. (boring movie / bored students)"],["분사구문 만들기","접속사 지우기 → 같은 주어 지우기 → 동사를 Ving로"],["시제·태","앞선 때 Having p.p. / 수동 (Being) p.p."],["독립분사구문 · with","주어가 다르면 남김 (It being fine) / with O + 분사"]],
tip:"분사구문의 생략된 주어는 주절의 주어와 같아야 해요. 다르면 어색한 문장이 돼요.",
g:[
["빈칸","The movie was so ____ that I fell asleep.",["bore","bored","boring","to bore"],2,"영화가 지루함을 '주는' 쪽이라 boring이에요."],
["빈칸","I had my car ____ yesterday.",["repair","repaired","repairing","to repair"],1,"차가 수리를 '받는' 관계라서 have O + p.p.예요."],
["빈칸","____ from the hill, the city looks beautiful.",["Seeing","Seen","To see","Having seen"],1,"주절 주어 the city가 '보여지는' 것이라 수동 분사구문이에요."],
["빈칸","The man ____ next to me is my uncle.",["sit","sitting","sits","to sit"],1,"남자가 '앉아 있는' 능동·진행 관계라 현재분사예요."],
["빈칸","It ____ fine, we went on a picnic.",["is","being","been","to be"],1,"분사구문의 주어(It)가 주절 주어(we)와 달라서 남긴 독립분사구문이에요."],
["틀린 곳","The <u>(A) surprising</u> news <u>(B) made</u> everyone <u>(C) shocking</u>, and nobody <u>(D) knew</u> what to say.",["(A)","(B)","(C)","(D)"],2,"사람이 충격을 '받은' 것이라 shocked가 맞아요."],
["빈칸","There is a dog ____ at the door.",["bark","barking","barked","barks"],1,"개가 '짖고 있는' 능동·진행 관계라 현재분사예요."],
["빈칸","____ by the noise, the baby woke up.",["Frightening","Frightened","Frighten","To frighten"],1,"아기가 소음에 '놀란' 것이라 수동 p.p.예요."],
["빈칸","He stood there with his arms ____.",["fold","folding","folded","to fold"],2,"팔이 '접힌' 상태라 with O + p.p.예요."],
["틀린 곳","<u>(A) Walking</u> along the street, <u>(B) my wallet</u> <u>(C) was</u> <u>(D) stolen</u>.",["(A)","(B)","(C)","(D)"],1,"걷는 사람은 지갑이 아니에요. 주어를 I로 바꿔 I had my wallet stolen처럼 써야 해요."]
],
r:[
["해석","Seen from the sky, the island looks like a heart.",["하늘을 보면서 섬은 하트처럼 보인다.","하늘에서 보면 그 섬은 하트처럼 보인다.","섬이 하늘을 보니 하트 같다.","하늘에서 본 하트는 섬 같다."],1,"수동 분사구문: (섬이) 하늘에서 보여질 때."],
["해석","Not knowing what to do, he called me.",["무엇을 할지 알지 못한 채 나는 그에게 전화했다.","무엇을 해야 할지 몰라서 그는 나에게 전화했다.","그는 할 일을 알리지 않고 나에게 전화했다.","그는 내가 무엇을 할지 모르게 전화했다."],1,"부정 분사구문 Not Ving: ~하지 못해서 (이유)."],
["해석","Having finished the work, she went home.",["일을 끝내면서 그녀는 집에 갔다.","일을 끝낸 후 그녀는 집에 갔다.","그녀는 일을 끝내기 위해 집에 갔다.","그녀는 집에 가서 일을 끝냈다."],1,"Having p.p.: 주절보다 앞선 일이에요."],
["해석","The girl dressed in red is my sister.",["빨간색을 입히는 소녀는 내 여동생이다.","빨간 옷을 입은 소녀는 내 여동생이다.","소녀는 내 여동생에게 빨간 옷을 입혔다.","내 여동생은 빨간 옷을 입을 것이다."],1,"dressed in red가 The girl을 뒤에서 꾸며요."],
["해석","Weather permitting, we will start tomorrow.",["날씨가 허락했기 때문에 우리는 출발했다.","날씨가 허락하면 우리는 내일 출발할 것이다.","우리는 날씨를 허락받아 출발한다.","날씨와 상관없이 내일 출발한다."],1,"독립분사구문: If weather permits의 뜻이에요."]
]}
];

window.PLANNED = [
["U9","접속사","이론 Ch.9 · CODE 09·23"],["U10","관계사","이론 Ch.10 · CODE 16~21"],["U11","명사·관사","이론 Ch.11"],["U12","대명사","이론 Ch.12 · CODE 10"],["U13","형용사","이론 Ch.13"],["U14","부사","이론 Ch.14"],["U15","비교","이론 Ch.15 · CODE 25~26"],["U16","전치사","이론 Ch.16"],["U17","일치","이론 Ch.17"],["U18","병치","이론 Ch.18"],["U19","도치","이론 Ch.19 · CODE 28"],["U20","특수구문","이론 Ch.20 · CODE 27·29·30"],["U21","종합 모의","U0~U20 섞어서"]
];

// 난이도: 각 단원 문법 10개 + 구문 5개 순서 (하·중·상)
window.DIFF = {
U0:"하하하하중중중하하중"+"중중중하하",
U1:"중중하상하하중중상하"+"하중중중중",
U2:"하중중하중하중중중하"+"중하중하중",
U3:"하중하상중하하중상하"+"하중상중중",
U4:"중중하하하상하상상상"+"중중중하상",
U5:"하하하중중상상중상중"+"하중중상상",
U6:"하중중중상중하중하하"+"중하상하중",
U7:"하하중상중중하상하중"+"중하중상중",
U8:"하중중하상중하중중상"+"중중중하상"
};

// 자주 나오는 포인트: [설명, 연결 문항] (g=문법 인덱스, r=구문 인덱스)
window.HOT = {
U0:[["보어 자리 함정: 2형식·5형식 동사 뒤에는 부사가 아니라 형용사",["g0","g3","g7","g9","g4","r2"]],["동사를 꾸미는 자리는 부사",["g1","g5","g6","g8"]],["수식어구를 걷어내고 주어·본동사 찾기",["g2","r0","r1","r3"]]],
U1:[["전치사를 붙이면 틀리는 타동사: enter, discuss, reach, marry",["g0","g1","g7"]],["자동사·타동사 짝 구별: rise/raise, lie/lay",["g2","g3"]],["4형식 → 3형식 전치사 to / for / of",["g4","g5","g6"]],["4형식으로 못 쓰는 동사: explain, say, suggest",["g8"]],["5형식 목적격 보어의 형태",["g9","r1","r2","r4"]]],
U2:[["현재완료와 명확한 과거 표현(ago, yesterday)을 같이 쓰면 오류",["g3","g6","g7"]],["시간·조건 부사절에서는 현재가 미래를 대신",["g2","g8"]],["과거완료·미래완료가 가리키는 시점",["g1","g4","r2"]],["since·for와 현재완료(진행)",["g0","r3"]]],
U3:[["수동태가 안 되는 자동사: happen, take place, occur",["g4","g7"]],["지각·사역동사 수동태에서는 to V",["g3","g8"]],["진행형·조동사 수동태 형태",["g1","g2","r4"]],["It is said that ~ = S is said to (have p.p.)",["r1","r2"]]],
U4:[["조동사 + have p.p. 의미 구별 (must / can't / should / need not)",["g0","g1","g2","g9","r0","r1","r2"]],["주장·요구·제안·필요 that절의 (should) 동사원형",["g5","g8"]],["had better · would rather + 동사원형",["g3","g4"]],["used to V / cannot ~ too 같은 관용 표현",["g6","g7","r3"]]],
U5:[["가정법 과거 / 과거완료의 if절·주절 시제 짝",["g0","g1","g7"]],["if 생략 도치: Were / Had / Should",["g4","g5","r3"]],["혼합 가정법 (then → now)",["g6"]],["I wish · as if · It's time 뒤의 가정법",["g2","g3","g8","r1"]]],
U6:[["의미상 주어 for와 of 구별",["g1"]],["완료부정사 to have p.p.의 시점",["g2"]],["사역·지각동사 + 원형부정사",["g5"]],["형용사적 용법의 전치사, too ~ to의 목적어 생략",["g3","g4","r4"]],["enough 어순",["g9"]]],
U7:[["동명사만 / to부정사만 목적어로 쓰는 동사",["g1","g8","g2"]],["전치사 to + Ving (look forward to, be used to, object to)",["g0","g4","g7"]],["동명사 관용 표현 (worth, cannot help, There is no)",["g3","g5","g9"]],["remember · stop · regret 뒤 to V와 Ving의 뜻 차이",["r0","r1","r3"]]],
U8:[["감정동사의 -ing / p.p. 구별",["g0","g5"]],["분사구문의 능동·수동은 주절 주어 기준",["g2","g7","r0"]],["독립분사구문과 주어가 어긋난 분사구문 오류",["g4","g9","r4"]],["have O p.p. · with O 분사",["g1","g8"]]]
};

// 기출 빈도: 『김영편입 영어 문법 기출 1단계』가 단원마다 배정한 TEST 세트 수(총 34세트)
// 3 = 가장 자주(TEST 3세트) · 2 = 자주(2세트) · 나머지 1. 빈도 3 단원은 통과 기준이 1개 더 높아요. (문법 이론 도서에만 적용)
window.FREQ = {U1:3,U2:3,U3:2,U8:2,U9:2,U10:3,U15:2,U17:3,U18:2};
