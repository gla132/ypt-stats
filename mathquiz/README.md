# 편입수학 공식 노트 (수학 학습기에서 가져옴)

- `index.html`은 Claude 아티팩트 '편입수학 공식 노트'(수학 학습기)를 **복사한 것**이에요. 여기서 직접 고치지 마세요. 다음 동기화 때 덮어써져요.
- 딱 하나 바꾼 것: KaTeX(수식 글꼴) 주소를 인터넷(cdnjs) → `katex/` 폴더로. 오프라인에서도 수식이 보이게 하려고요. (`katex/`는 KaTeX 0.16.9, MIT, woff2 글꼴만)
- 앱 안에서 보이게 하는 코드는 `js/feat-mathnote.js` (진도 › 수학, 📐 미분학 공식 카드 위). 📒 퀴즈 기록 수학 칸은 `js/learn-stats.js`의 `lsTfq`.
- 동기화: 아티팩트 index.html을 받아 `python tools/sync_mathquiz.py <받은폴더> <버전>` → `mathquiz/source.json`에 버전·지문·공식 수가 적힘.
- 풀이 기록은 폰에만(`tfq-v1`), 백업에 포함.
