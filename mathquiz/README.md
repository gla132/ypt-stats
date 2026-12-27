# 편입수학 공식집 (수학 학습기에서 가져옴)

- `index.html`·`tfx.js`는 Claude 아티팩트 '편입수학 공식집'을 **복사한 것**이에요. 여기서 직접 고치지 마세요. 다음 동기화 때 덮어써져요.
- 딱 하나 바꾼 것: KaTeX 주소를 cdnjs → `katex/` 폴더로(오프라인용, 0.16.9).
- 앱 화면: `js/feat-list.js`(학습 › 수학 목록) · `js/feat-mathnote.js`(학습기 틀) · `js/learn-stats.js`(기록).
- 동기화: `python tools/sync_mathquiz.py <받은폴더> <버전>` → `source.json`·`ids.json`(과목·묶음 목록)도 만듦.
- 폰에 저장: `tfb-v1` {bk, ch, done:{"권|묶음번호": 시각}}, `tfx-v1`(오답). 예전 퀴즈 기록 `tfq-v1`은 지우지 않음.
