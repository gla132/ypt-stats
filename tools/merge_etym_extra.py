#!/usr/bin/env python3
"""외부 자료(동의어·어원 추가분)를 vocab/etym.json에 합친다. 기존 값은 덮어쓰지 않음.
사용: python tools/merge_etym_extra.py synonyms.json etym-added.json
make_etym.py를 다시 돌리면 etym.json이 새로 만들어지니, 그 뒤에 이 스크립트를 한 번 더 돌릴 것."""
import json, sys
from difflib import SequenceMatcher
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
S = json.load(open(sys.argv[1], encoding='utf-8')); E = json.load(open(sys.argv[2], encoding='utf-8'))
cur = json.load(open(ROOT / 'vocab/etym.json', encoding='utf-8'))
W = json.load(open(ROOT / 'vocab/words.json', encoding='utf-8'))
words = {x[0].lower().strip() for st in W['sets'] for c in st['ch'] for x in c['w']}
known = words | set(S['w']) | {y for v in S['w'].values() for y in v['y']} | {y for v in cur['w'].values() for y in v.get('y', [])}
lcs = lambda a, b: SequenceMatcher(None, a, b).find_longest_match(0, len(a), 0, len(b)).size
n_y = n_p = n_m = n_pre = 0
for k, v in S['w'].items():
    if k not in words: continue
    e = cur['w'].setdefault(k, {})
    if 'y' in e: continue
    e['y'] = v['y']; n_y += 1
    for y in v['y']:
        if y not in words and y not in cur['m'] and y in S['meaning']: cur['m'][y] = S['meaning'][y]; n_m += 1
for k, v in E['w'].items():
    if k not in words: continue
    r = v.get('r')
    if r:
        root = r[0].strip('-').lower()   # 어근이 줄기와 겹치지 않는 것(엉터리 분해)은 뺌
        ok = any(lcs(root[:len(root) - i], v['s']) >= 3 for i in (0, 1, 2))
    else: ok = v['s'] in known and len(v['s']) >= 3
    e = cur['w'].setdefault(k, {})
    if 'GCIDE' in v.get('src', '') or not ok or 'p' in e: continue   # GPL 사전(GCIDE) 출처는 쓰지 않음
    e.update(p=v['p'], k=v['k'], s=v['s'])
    if r: e['r'] = r
    n_p += 1
    if v['k'] not in cur['pre'] and v['k'] in E['pre']: cur['pre'][v['k']] = E['pre'][v['k']]; n_pre += 1
cur['w'] = {k: cur['w'][k] for k in sorted(cur['w'])}
(ROOT / 'vocab/etym.json').write_text(json.dumps(cur, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
print('동의어 추가', n_y, '뜻 추가', n_m, '분해 추가', n_p, '접두어 설명 추가', n_pre)
