"""vocab/etym.json 에 '유래 한 줄'(o)을 더함. 자료: tools/etymology-wiktionary.json {"w":{"단어":"라틴어 cedere (가다, 물러나다)에서 온 말"}}
출처 Wiktionary (CC BY-SA 4.0), 표기는 vocab/NOTICE-WordNet.txt 아래·README. 카드가 있는 단어에만 붙임."""
import json, pathlib
R = pathlib.Path(__file__).resolve().parent.parent
et = json.loads((R / 'vocab/etym.json').read_text(encoding='utf-8'))
o = json.loads((R / 'tools/etymology-wiktionary.json').read_text(encoding='utf-8'))['w']
n = 0
for w, t in o.items():
    if w in et['w']: et['w'][w]['o'] = t; n += 1
print('유래', n)
(R / 'vocab/etym.json').write_text(json.dumps(et, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
