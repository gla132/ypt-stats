"""vocab/etym.json 에 '유래 한 줄'(o)을 더함. 자료: tools/etymology-origin.json {"w":{"단어":"라틴어 cedere ← ..."}}
출처 Wiktionary(CC BY-SA 4.0)를 자동 요약한 것(미검수). 고지는 vocab/NOTICE-WordNet.txt·README. 카드가 있는 단어에만 붙이고 다시 실행해도 같음."""
import json, pathlib
R = pathlib.Path(__file__).resolve().parent.parent
et = json.loads((R / 'vocab/etym.json').read_text(encoding='utf-8'))
o = json.loads((R / 'tools/etymology-origin.json').read_text(encoding='utf-8'))['w']
words = json.loads((R / 'vocab/words.json').read_text(encoding='utf-8'))
have = {a.lower().strip() for s in words['sets'] for c in s['ch'] for a, b in c['w']}
n = 0
for w, t in o.items():
    if w in have: et['w'].setdefault(w, {})['o'] = t; n += 1
print('유래', n)
(R / 'vocab/etym.json').write_text(json.dumps(et, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
