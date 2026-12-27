# 열품타 공부 통계

열품타 기록을 아이폰에서 바로 보는 개인용 통계 앱입니다.
처음 열 때 열품타 AI 연결 주소(user_key)를 입력하며, 키는 그 기기의 브라우저에만 저장됩니다. 이 저장소에는 키나 공부 기록이 들어 있지 않습니다.

## 폴더 구성

- `index.html` 화면 뼈대, `css/` 모양, `js/` 기능, `fonts/pretendard/` 글꼴(OFL), `icons/` 앱 아이콘
- `sw.js` 오프라인용(한 번 연 뒤에는 인터넷 없이도 화면이 열림)
- `demo.json` 가짜 예시 기록. 주소 뒤에 `?demo` 를 붙이면 이 데이터로 볼 수 있음

## 도구 (PC에서, 이 폴더 안에서 실행)

- `python tools/build.py` 올리기 전에 실행. 파일 지문을 붙여 폰이 새 파일을 받게 함
- `python tools/make_icons.py` 아이콘 다시 만들기 (Pillow 필요)
- `python tools/make_demo.py` 예시 데이터 다시 만들기 (진짜 기록은 쓰지 않음)
- `python tools/check_app.py` 모든 화면을 자동으로 열어 오류 검사, 사진은 `.tmp/check/`
  (처음 한 번: `pip install playwright` 후 `python -m playwright install chromium`)

어휘 카드 동의어·어원 분해 추가분(`vocab/etym.json`) 자료 출처: 어원 분해는 Wiktionary(CC BY-SA 4.0, https://en.wiktionary.org), 동의어 추가분은 WordNet 파생(자료 설명 기준, 고지 vocab/NOTICE-WordNet.txt). GCIDE(GPL) 출처 분해는 뺐습니다.

## 반의어 자료 출처
어휘 카드의 반의어는 Princeton WordNet 3.0 (tools/antonyms-wordnet.json, 넣는 법 tools/add_antonyms.py). 라이선스 고지는 vocab/NOTICE-WordNet.txt.
유래 한 줄은 Wiktionary(CC BY-SA 4.0)를 자동 요약, 미검수 (자료 tools/etymology-origin.json, 넣는 법 tools/add_origin.py, 고지는 vocab/NOTICE-WordNet.txt).
