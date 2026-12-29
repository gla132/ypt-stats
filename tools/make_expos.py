# 예문마다 '그 문장에서 쓰인 품사'를 구해 vocab/expos.json 으로 만든다 (앱 예문 형광펜 색).
# 형식: {FNV해시(단어|예문): 'v'|'n'|'a'|'d'} — 예문 글자는 들어 있지 않아 교재 문장이 공개되지 않는다.
# 사용: python tools/make_expos.py [비공개묶음.json]   (교재·기출 예문까지 하려면 묶음 경로를 준다. 필요: pip install spacy + en_core_web_sm)
import json, os, re, subprocess, sys, tempfile
import spacy
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
tmp = tempfile.mktemp(suffix='.json')
subprocess.check_call(['node', os.path.join(R, 'tools', 'expos_spans.js'), tmp] + sys.argv[1:2])
rows = json.load(open(tmp)); os.remove(tmp)
nlp = spacy.load('en_core_web_sm', disable=['ner'])
M = {'VERB': 'v', 'AUX': 'v', 'NOUN': 'n', 'PROPN': 'n', 'ADJ': 'a', 'ADV': 'd'}
ADJ_SFX = re.compile(r'(ous|ive|ful|less|able|ible|ical|ish|ary|ory)$')
def fnv(s):   # 앱 vcFnv 와 같은 값 (UTF-16 글자 단위)
    h = 0x811c9dc5
    b = s.encode('utf-16-le')
    for i in range(0, len(b), 2):
        h ^= b[i] | (b[i + 1] << 8); h = (h * 0x01000193) & 0xFFFFFFFF
    n = ''; d = '0123456789abcdefghijklmnopqrstuvwxyz'
    while True:
        n = d[h % 36] + n; h //= 36
        if not h: return n
out = {}; stat = {'n': 0, 'tagged': 0, 'kept': 0}
todo = [r for r in rows if r['spans']]
for r, doc in zip(todo, nlp.pipe([r['en'] for r in todo], batch_size=256)):
    stat['n'] += 1
    a, b = r['spans'][0]
    toks = [t for t in doc if t.idx >= a and t.idx < b and t.pos_ in M]
    if not toks: continue
    stat['tagged'] += 1
    ps = [M[t.pos_] for t in toks]
    p = 'n' if (len(ps) > 1 and r['cp'] == 'n' and 'n' in ps) else ps[0]
    if p == 'n' and r['cp'] == 'a' and ADJ_SFX.search(r['k']): p = 'a'   # 형태분석기가 -ous·-ive 형용사를 명사로 잘못 볼 때 카드 품사를 지킴
    if p == r['cp'] == r['cpp']: continue   # 카드 품사와 같으면 적지 않음(앱이 카드 품사로 칠함)
    out[fnv(r['t'].lower().strip() + '|' + r['en'].strip())] = p; stat['kept'] += 1
json.dump(out, open(os.path.join(R, 'vocab', 'expos.json'), 'w'), separators=(',', ':'))
print(stat, len(out))
