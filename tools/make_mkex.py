# 만든 예문(독해·문법 연습용) → vocab/mkex.json. 형식: {단어: [[영문, 한글, 문법 표시, 중요도 1~2], ...]}
# 교재 원문이 아니라 직접 지은 문장. 중요도는 문법 포인트의 편입 출제 빈도 추정.
import json, os
D = {
 'acknowledge': [("Not until he was shown the data did he acknowledge his error.", "자료를 보고서야 그는 자신의 오류를 인정했다.", "부정어 도치", 2), ("The committee, having acknowledged the complaint, promised a review.", "위원회는 불만을 인정하고 검토를 약속했다.", "분사구문(완료)", 1)],
 'acme': [("The singer reached the acme of her career at the age of thirty.", "그 가수는 서른에 경력의 절정에 이르렀다.", "reach 구문", 1), ("It was in the 1920s that jazz reached its acme.", "재즈가 절정에 이른 것은 1920년대였다.", "강조 구문 It was ~ that", 2)],
 'acrid': [("The smoke was so acrid that everyone had to leave the room.", "연기가 너무 매워서 모두 방을 나가야 했다.", "so ~ that 구문", 2), ("Acrid as the smell was, the workers kept on with their job.", "냄새가 독했지만 일꾼들은 일을 계속했다.", "양보 도치(as)", 2)],
 'acrimonious': [("The debate grew so acrimonious that the chairman called a recess.", "토론이 너무 신랄해져서 의장이 휴회를 선언했다.", "so ~ that 구문", 2), ("What made the divorce acrimonious was the dispute over money.", "이혼을 험악하게 만든 것은 돈 문제였다.", "관계대명사 what", 2)],
 'acumen': [("Her business acumen enabled the firm to survive the crisis.", "그녀의 사업 감각 덕에 회사는 위기를 넘겼다.", "enable + O + to부정사", 2), ("Only with great acumen can one read such a market correctly.", "대단한 안목이 있어야만 그런 시장을 제대로 읽을 수 있다.", "only 부사구 도치", 2)],
 'aftermath': [("In the aftermath of the flood, volunteers rebuilt the village.", "홍수 후유증 속에서 자원봉사자들이 마을을 재건했다.", "전치사구 문두", 1), ("Such was the aftermath of the war that many families lost their homes.", "전쟁의 여파가 너무 커서 많은 가정이 집을 잃었다.", "such 도치", 2)],
 'agenda': [("The first item on the agenda is the budget, which needs approval.", "의제의 첫 항목은 승인이 필요한 예산이다.", "계속적 관계대명사", 2), ("Unless the agenda is changed, the meeting will run past noon.", "의제가 바뀌지 않으면 회의는 정오를 넘길 것이다.", "unless 조건절", 1)],
 'agile': [("Agile as a cat, the boy climbed over the wall.", "고양이처럼 민첩하게 소년은 담을 넘었다.", "as ~ as 비교", 1), ("Companies that remain agile are more likely to survive change.", "민첩함을 유지하는 기업이 변화를 더 잘 견딘다.", "관계대명사 주격", 2)],
 'agitate': [("Rumors about layoffs agitated the workers, who began to protest.", "해고 소문이 직원들을 동요시켜 그들은 항의하기 시작했다.", "계속적 관계대명사", 2), ("He was too agitated to speak clearly.", "그는 너무 동요해서 분명히 말하지 못했다.", "too ~ to 구문", 2)],
 'alacrity': [("She accepted the offer with alacrity.", "그녀는 선뜻 그 제안을 받아들였다.", "with + 추상명사 = 부사", 1), ("Little did he expect that they would respond with such alacrity.", "그들이 그렇게 재빨리 응할 줄은 그는 거의 예상하지 못했다.", "부정어 도치(Little)", 2)],
 'alienate': [("His harsh remarks alienated many of his closest supporters.", "그의 가혹한 말이 가장 가까운 지지자들까지 멀어지게 했다.", "many of + 복수명사", 1), ("If you keep ignoring them, you will end up alienating yourself.", "계속 무시하면 결국 스스로 고립될 것이다.", "end up + -ing", 1)],
 'altercation': [("An altercation broke out between the two drivers over a parking space.", "주차 자리 때문에 두 운전자 사이에 말다툼이 벌어졌다.", "수식 전치사구", 1), ("The altercation, which lasted only a minute, ended with an apology.", "말다툼은 1분밖에 안 가고 사과로 끝났다.", "계속적 관계대명사", 2)],
 'altruistic': [("It is altruistic of him to donate half of his salary.", "월급의 반을 기부하다니 그는 이타적이다.", "of + 목적격 가주어", 2), ("Only altruistic people choose such a poorly paid job.", "이타적인 사람만이 그렇게 보수가 적은 일을 택한다.", "only + 명사 주어(도치 안 함)", 1)],
 'amalgamate': [("The two banks were amalgamated into a single institution last year.", "두 은행은 작년에 하나의 기관으로 합병되었다.", "수동태", 2), ("Amalgamating the departments would save the company a great deal of money.", "부서를 합치면 회사는 많은 돈을 아낄 것이다.", "동명사 주어", 1)],
 'amenity': [("The hotel is famous for its amenities, among which is a rooftop pool.", "그 호텔은 편의 시설로 유명하며 그중에는 옥상 수영장이 있다.", "전치사+관계대명사", 2), ("Had the town offered more amenities, more families would have stayed.", "마을에 편의 시설이 더 있었다면 더 많은 가족이 남았을 것이다.", "가정법 과거완료(도치)", 2)],
 'amiable': [("Everyone in the office found her amiable and easy to talk to.", "사무실 모두가 그녀를 상냥하고 말 걸기 쉬운 사람으로 여겼다.", "5형식 find + O + C", 1), ("Amiable though he seemed, he was a ruthless negotiator.", "상냥해 보였지만 그는 냉혹한 협상가였다.", "양보 도치(though)", 2)],
 'amicable': [("The two countries reached an amicable settlement after long talks.", "두 나라는 긴 협상 끝에 우호적인 합의에 이르렀다.", "과거시제", 1), ("It is desirable that the dispute be settled in an amicable way.", "분쟁은 원만하게 해결되는 것이 바람직하다.", "당위 that절 동사원형", 2)],
 'ample': [("We have ample time, so there is no need to hurry.", "시간이 충분하니 서두를 필요가 없다.", "There is no need to ~", 1), ("Ample as the supplies were, they did not last the winter.", "물자가 충분했지만 겨울을 나기엔 부족했다.", "양보 도치(as)", 2)],
 'animated': [("The class had an animated discussion about the new policy.", "수업에서 새 정책을 두고 활발한 토론이 있었다.", "형용사적 과거분사", 1), ("Seeing the results, she became animated and began to speak faster.", "결과를 보고 그녀는 활기를 띠며 더 빠르게 말하기 시작했다.", "분사구문(현재)", 1)],
 'animosity': [("There was deep animosity between the rival families.", "경쟁하는 두 가문 사이에는 깊은 적대감이 있었다.", "There is 구문", 1), ("The animosity, whose origin nobody remembered, had lasted for generations.", "그 적대감은 누구도 기원을 기억하지 못한 채 여러 세대 이어졌다.", "소유격 관계대명사", 2)],
 'annals': [("The event is recorded in the annals of the city as its worst fire.", "그 사건은 도시 연대기에 최악의 화재로 기록되어 있다.", "수동태", 1), ("Never in the annals of science had such a discovery been made.", "과학 연대기에서 그런 발견이 이루어진 적은 없었다.", "부정어 도치+과거완료 수동", 2)],
 'aperture': [("Light enters the camera through a small aperture.", "빛은 작은 구멍을 통해 카메라로 들어간다.", "단순 현재", 1), ("The wider the aperture is, the more light the lens collects.", "구멍이 넓을수록 렌즈는 더 많은 빛을 모은다.", "the 비교급 ~ the 비교급", 2)],
 'aptitude': [("She has a natural aptitude for languages.", "그녀는 언어에 타고난 소질이 있다.", "aptitude for", 1), ("The test is designed to measure what a student is capable of, not what he has memorized.", "그 시험은 학생이 외운 것이 아니라 할 수 있는 것을 재도록 만들어졌다.", "관계대명사 what", 2)],
 'arable': [("Only a small portion of the island is arable.", "섬의 일부만이 경작에 적합하다.", "부분 표현+단수 동사", 2), ("Much of the arable land has been turned into housing.", "경작지의 상당 부분이 주택지로 바뀌었다.", "much of + 불가산 명사 수동", 1)],
 'arduous': [("The climb was so arduous that several members gave up halfway.", "등반이 너무 힘들어서 몇몇 대원은 중도에 포기했다.", "so ~ that 구문", 2), ("It took them an arduous three days to cross the desert.", "그들이 사막을 건너는 데 힘든 사흘이 걸렸다.", "It takes + 사람 + 시간 + to", 1)],
 'arid': [("In arid regions, farmers depend heavily on irrigation.", "건조한 지역에서 농부들은 관개에 크게 의존한다.", "전치사구 문두", 1), ("The land, which had been arid for years, bloomed after the heavy rain.", "수년간 메말랐던 땅이 폭우 뒤에 꽃을 피웠다.", "과거완료+계속적 관계대명사", 2)],
 'armistice': [("The armistice was signed on the eleventh day of November.", "휴전 협정은 11월 11일에 체결되었다.", "수동태", 1), ("It was not until the armistice was signed that the shooting stopped.", "휴전이 체결되고서야 총성이 멎었다.", "It was not until ~ that", 2)],
 'artifice': [("The thief gained entry to the house by artifice, not by force.", "도둑은 힘이 아니라 속임수로 집에 들어갔다.", "not A but B 변형", 1), ("Beneath all the artifice of the speech lay a simple request.", "연설의 온갖 술수 밑에는 단순한 요청이 있었다.", "도치(장소 부사구)", 2)],
 'artisan': [("Skilled artisans, many of whom work by hand, still make these bowls.", "숙련된 장인들, 그중 다수는 손으로 일하는데, 지금도 이 그릇을 만든다.", "many of whom", 2), ("The shop sells goods made by local artisans.", "그 가게는 지역 장인이 만든 물건을 판다.", "과거분사 후치수식", 1)],
 'ascetic': [("He led an ascetic life, eating little and owning almost nothing.", "그는 거의 먹지 않고 가진 것도 없는 금욕적인 삶을 살았다.", "분사구문", 1), ("So ascetic was the monk that he refused even a warm blanket.", "그 수도승은 너무 금욕적이어서 따뜻한 담요조차 거절했다.", "so ~ that 도치", 2)],
 'astral': [("Ancient sailors used astral patterns to find their way.", "고대 선원들은 길을 찾는 데 별의 배열을 이용했다.", "to부정사 부사적 용법", 1), ("The astral map, which dates back to 1600, is kept in a museum.", "1600년으로 거슬러 올라가는 그 별 지도는 박물관에 보관되어 있다.", "계속적 관계대명사", 1)],
 'astronaut': [("The astronaut, who had trained for five years, finally left for the station.", "5년간 훈련한 우주 비행사가 마침내 정거장으로 떠났다.", "과거완료+관계대명사", 2), ("Not only did the astronaut return safely, but she also brought valuable data.", "우주 비행사는 무사히 돌아왔을 뿐 아니라 귀중한 자료도 가져왔다.", "Not only 도치", 2)],
 'astute': [("An astute investor knows when to sell.", "빈틈없는 투자자는 팔 때를 안다.", "의문사+to부정사", 1), ("It was astute of her to keep a copy of the contract.", "계약서 사본을 보관하다니 그녀는 영리했다.", "of + 목적격 가주어", 2)],
 'atone': [("He tried to atone for his mistake by working extra hours.", "그는 초과 근무로 자신의 실수를 보상하려 했다.", "atone for / by -ing", 1), ("Only by helping others could he atone for what he had done.", "남을 도와야만 그는 자신이 한 일을 속죄할 수 있었다.", "only 부사구 도치", 2)],
 'atrocious': [("The weather was so atrocious that the match was canceled.", "날씨가 너무 나빠서 경기가 취소되었다.", "so ~ that 구문", 2), ("The atrocious crimes committed during the war shocked the world.", "전쟁 중에 저질러진 극악한 범죄가 세계를 충격에 빠뜨렸다.", "과거분사 후치수식", 1)],
 'audacity': [("He had the audacity to ask for a raise on his first day.", "그는 첫날부터 월급 인상을 요구할 만큼 뻔뻔했다.", "have the audacity to", 1), ("Such was her audacity that nobody dared to object.", "그녀의 대담함이 어찌나 대단했던지 아무도 감히 반대하지 못했다.", "such 도치", 2)],
 'augment': [("She took a night job to augment her income.", "그녀는 수입을 늘리려고 야간 일을 했다.", "to부정사 목적", 1), ("Were the budget augmented, the project could be completed in time.", "예산이 늘어난다면 프로젝트를 제때 끝낼 수 있을 텐데.", "가정법 과거 도치", 2)],
 'auspicious': [("The company made an auspicious start by winning a large contract.", "회사는 큰 계약을 따내며 길한 출발을 했다.", "by -ing", 1), ("It was on an auspicious day that the two leaders finally shook hands.", "두 지도자가 마침내 악수한 것은 길한 날이었다.", "강조 구문 It was ~ that", 2)],
 'austerity': [("The government introduced austerity measures to reduce its debt.", "정부는 부채를 줄이려고 긴축 조치를 도입했다.", "to부정사 목적", 1), ("Had it not been for austerity, the country would have gone bankrupt.", "긴축이 없었다면 그 나라는 파산했을 것이다.", "If it had not been for 도치", 2)],
 'authenticate': [("Experts were called in to authenticate the painting.", "그림이 진품임을 증명하려고 전문가들이 불려왔다.", "수동태+to부정사", 1), ("The painting, once authenticated, was sold for a record price.", "그 그림은 진품으로 확인되자 기록적인 가격에 팔렸다.", "접속사 생략 분사구문", 2)],
}
# 문법 표시가 있는 손으로 쓴 예문만 여기서 관리. 나머지 약 5천 단어(단어당 2문장, 표시 없음, 중요도 1)는 vocab/mkex.json에 바로 들어 있음.
# 그래서 덮어쓰지 않고 합친다: 파일에 이미 있는 단어 중 여기 없는 것은 그대로 둔다.
P = os.path.join(os.path.dirname(__file__), '..', 'vocab', 'mkex.json')
cur = json.load(open(P, encoding='utf8')) if os.path.exists(P) else {}
cur.update({k: [list(x) for x in v] for k, v in D.items()})
json.dump(cur, open(P, 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
print(len(cur), '단어')
