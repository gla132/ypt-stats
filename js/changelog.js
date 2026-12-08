// 설정 맨 위 '🆕 바뀐 점': 올릴 때마다 맨 위에 한 묶음 추가 (배포 담당 스레드가 씀)
const CHANGELOG_LIST = [
  { id: '2026-12-08d', when: '12월 8일 저녁 · 이번에 올린 것', items: [
    '5시간 넘게 비어 있는 시간은 잠잔 것으로 보고 쉬는 시간 통계에서 뺐어요',
    '강의 진도에 편입N 강민형 문법·송지민 독해(기초~총정리)를 넣고, 윤여홍 문법은 뺐어요',
    '수학 White(THE 단단) ↔ Black(THE 쎄다) 반을 바꾸면 몇 강부터 들으면 되는지 찾아 줘요',
    '편입N 강의 길이를 사이트에 나온 실제 시간으로 맞췄어요'] },
  { id: '2026-12-08c', when: '12월 8일 아침', items: [
    '편입 단계 카드, 목표 학교·학교별 시험 안내, 편입 일정·모의고사·토익 일정을 달력에서 볼 수 있어요',
    '영어 다음 책은 앞 책을 끝내야 열리고, 단어책 회독 목표와 숙어 카드(Quizlet 복사·가져오기)가 생겼어요',
    'THE 개념과 단단 문제집 짝꿍, 기출 체크표를 넣었어요',
    '강의 진도: 김영편입·편입N 강의를 몇 강까지 들었는지 체크하고, 오늘 들을 강의가 할 일과 홈에 떠요',
    '홈에서 📚 오늘 진도(교재 오늘 분량·단어 테스트)를 바로 체크할 수 있어요',
    '✏️ 문법 퀴즈 페이지와 📐 수학 공식 카드(미분학 40장, 10문항 퀴즈)가 생겼어요',
    '📒 퀴즈 기록: 영어·수학 정답률과 약한 단원을 보여 주고, 약한 단원은 할 일로 제안해요',
    '새벽 5시 정각에 끝난 날 종료 시각이 잘못 나오던 것을 고쳤어요'] },
  { id: '2026-12-08b', when: '12월 8일 새벽', items: [
    '공부 시간·가장 긴 집중 숫자를 열품타 앱과 똑같이 맞췄어요',
    '자주 여는 카드를 폰에 기록해서, 덜 쓰는 카드는 접기·숨기기를, 많이 쓰는 카드는 맨 위로 올리기를 제안해요',
    '설정 맨 위에 이 "바뀐 점" 목록이 생겼어요'] },
  { id: '2026-12-08a', when: '12월 8일 새벽 (앞서)', items: [
    '교재 5권(문법이론·CODE 30·MD 33000·MD 수능·장황수학)이 처음 켤 때 자동으로 들어가요',
    '수학 교재는 앞 책을 끝내야 다음 책(적분학 → 급수 → 선형대수 …)이 제안돼요',
    '할 일이 가장 잘 끝나는 시간대를 "언제 잘 되나"에서 보여 줘요',
    '홈 "오늘 한눈에"의 줄 순서를 바꾸거나 숨길 수 있어요 (✏️ 편집)',
    '📌 고정한 할 일에 진행 막대, 할 일이 없으면 내일 것을 오늘로 당겨 오기',
    '끝낸 할 일의 실제 걸린 시간으로 다음 예상 시간을 고쳐요'] },
  { id: '2026-12-06', when: '12월 6일', items: [
    '공부 중인 과목의 할 일이 홈 맨 위에 떠요 (바로 체크·빨리 넣기)',
    '응원 문구가 자동으로 넘어가고, 라이벌 따라잡기 문구에 색이 생겼어요',
    '낮에도 "하루 마무리"를 미리 볼 수 있어요',
    '주간 할 일 결산, 시간표 목표 달성 지점, 달력에 끝낸 할 일 수',
    '이번 달 결산, 1년 공부 잔디, 한 번 앉은 길이, 평일·주말 비교'] },
];

function changelogGroup() {
  const sb = $('setBody'); if (!sb || $('sChangelog') || !CHANGELOG_LIST.length) return;
  const seen = xGet('yp-cl-seen', ''), [top, ...rest] = CHANGELOG_LIST;
  const list = r => `<ul class="cl-list">${r.items.map(t => `<li>${esc(t)}</li>`).join('')}</ul>`;
  sb.insertAdjacentHTML('afterbegin', `<div class="set-group" id="sChangelog"><h3>🆕 바뀐 점 ${seen !== top.id ? '<span class="cl-new">새로</span>' : ''}</h3>
    <div class="cl-day">${esc(top.when)}</div>${list(top)}
    ${rest.length ? `<details class="cl-more"><summary>지난 바뀐 점</summary>${rest.map(r => `<div class="cl-day">${esc(r.when)}</div>${list(r)}`).join('')}</details>` : ''}</div>`);
  xSet('yp-cl-seen', top.id);
}
if (typeof settingsExtra === 'function') {
  const _settingsExtraCl = settingsExtra;
  settingsExtra = function () { _settingsExtraCl(); try { changelogGroup(); } catch (e) { console.error(e); } };
}
