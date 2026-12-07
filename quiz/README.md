# 문법 단계 퀴즈 (영어 학습기에서 가져옴)

- `index.html`, `bank.js`는 Claude 아티팩트 '편입 문법 단계 퀴즈'(영어 학습기)를 **그대로 복사한 것**이에요. 여기서 직접 고치지 마세요. 다음 동기화 때 덮어써져요.
- 앱 안에서 보이게 하는 코드는 `js/feat-quiz.js` (아티팩트 파일은 건드리지 않음).
- 동기화: 아티팩트 파일 두 개를 받아 `python tools/sync_quiz.py <받은폴더> <버전>` → `quiz/source.json`에 버전·지문이 적힘. 매일 예약 작업이 아티팩트 버전을 보고 바뀌었으면 이 순서로 브랜치에 올림.
- 앱에서는 Claude 계정 저장·AI 문항 만들기가 안 돼요(Claude 앱 밖이라). 풀이 기록은 폰에만(gq2-state·gq2-att·gq2-banks·gq2-extra).
