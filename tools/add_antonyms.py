"""vocab/etym.json 에 반의어(a)와 그 뜻(m)을 더함. 자료: tools/antonyms-wordnet.json (Princeton WordNet 3.0, 교재 없음).
단어장에 카드가 있는 단어에만 붙이고, 반의어 뜻은 words.json → 기존 m → 이 파일 순서로 씀. 다시 실행해도 같은 결과."""
import json, pathlib
R = pathlib.Path(__file__).resolve().parent.parent
et = json.loads((R / 'vocab/etym.json').read_text(encoding='utf-8'))
ant = json.loads((R / 'tools/antonyms-wordnet.json').read_text(encoding='utf-8'))
words = json.loads((R / 'vocab/words.json').read_text(encoding='utf-8'))
have = {a.lower().strip(): b for s in words['sets'] for c in s['ch'] for a, b in c['w']}
n = 0
for w, a in ant['a'].items():
    if w in have: et['w'].setdefault(w, {})['a'] = a[:4]; n += 1
need = {x for e in et['w'].values() for x in e.get('a', [])}
for x in sorted(need):
    if x not in have and x not in et['m'] and x in ant['m']: et['m'][x] = ant['m'][x]
print('반의어 단어', n, '뜻 없는 반의어', sorted(x for x in need if x not in have and x not in et['m']))
(R / 'vocab/etym.json').write_text(json.dumps(et, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
