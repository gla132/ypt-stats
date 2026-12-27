"""원본 음성 단어장 HTML(영한) → vocab/audio/ 챕터별 묶음 (32kbps MP3)
사용법: python tools/make_audio.py MD33000_표제어_음성단어장_영한.html
index.json {words:{소문자 단어:{en:ref, ch:{챕터:{en:ref, ko:[[뜻,ref]]}}}}, packs:{챕터:지문}}, ref = [챕터, 시작, 길이]
"""
import base64, hashlib, json, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

out = Path(__file__).resolve().parent.parent / 'vocab' / 'audio'
s = Path(sys.argv[1]).read_text(encoding='utf-8')
i = s.index('<script id="data" type="application/json">') + len('<script id="data" type="application/json">')
data = json.loads(s[i:s.index('</script>', i)])


def small(b64):
    return subprocess.run(['ffmpeg', '-v', 'error', '-i', 'pipe:0', '-ac', '1', '-ar', '16000', '-b:a', '32k', '-write_xing', '0', '-f', 'mp3', 'pipe:1'],
                          input=base64.b64decode(b64), capture_output=True, check=True).stdout


with ThreadPoolExecutor() as pool:
    done = dict(pool.map(lambda x: (x, small(x)), {c[k] for ch in data for c in ch['cards'] for k in ('a', 'k') if c.get(k)}))
out.mkdir(parents=True, exist_ok=True)
words, packs = {}, {}
for n, ch in enumerate(data, 1):
    buf, at = bytearray(), {}

    def ref(b64):
        if b64 not in at:
            at[b64] = [n, len(buf), len(done[b64])]
            buf.extend(done[b64])
        return at[b64]

    for c in ch['cards']:
        rec = words.setdefault(c['w'].lower(), {'ch': {}})
        x = rec['ch'].setdefault(str(n), {'ko': []})
        x['en'] = ref(c['a'])
        rec.setdefault('en', x['en'])
        if c.get('k') and not any(m == c['m'] for m, _ in x['ko']):
            x['ko'].append([c['m'], ref(c['k'])])
    (out / f'p{n}.bin').write_bytes(buf)
    packs[n] = hashlib.sha1(buf).hexdigest()[:8]
(out / 'index.json').write_text(json.dumps({'words': words, 'packs': packs}, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
print(len(words), 'words', len(packs), 'packs')
