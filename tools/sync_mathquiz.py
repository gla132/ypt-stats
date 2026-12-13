"""수학 학습기(아티팩트 '편입수학 공식 노트') 파일을 앱의 mathquiz/ 폴더로 옮기는 도구.

사용법:  python tools/sync_mathquiz.py <아티팩트 index.html이 든 폴더> <아티팩트 버전>
  - mathquiz/index.html 을 바꾸고 mathquiz/source.json 에 버전·지문을 적음
  - 바꾸는 것 두 가지(오프라인에서도 똑같이 보이게):
    1) KaTeX(수식 글꼴) 주소를 인터넷(cdnjs) → 앱 안 mathquiz/katex/
    2) 글자 글꼴 Gothic A1(구글 글꼴, 인터넷) → 앱 안 Pretendard(fonts/pretendard)
  - 끝 코드: 0 바뀜, 1 그대로, 2 사용법·파일 없음, 3 모양이 바뀜(앱 연결 js/feat-mathnote.js 를 사람이 확인)
"""
from __future__ import annotations

import hashlib
import json
import re
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DEST = ROOT / "mathquiz"
SLUG = "36wrViHs9CQS8XEZo5MJtL"
KATEX_VER = "0.16.9"   # mathquiz/katex/ 에 넣어 둔 판
CDN = re.compile(r"https://cdnjs\.cloudflare\.com/ajax/libs/KaTeX/([\d.]+)/")
LOCAL_FONT = '<link href="../fonts/pretendard/pretendard.css" rel="stylesheet">'


def localize_fonts(html: str) -> str:
    """구글 글꼴(Gothic A1) 링크를 앱 안 Pretendard 로 바꿈. 앱 글꼴과 같아지고 인터넷 없이도 같은 모양."""
    html = re.sub(r'<link rel="preconnect" href="https://fonts\.(googleapis|gstatic)\.com"[^>]*>', "", html)
    html = re.sub(r'<link href="https://fonts\.googleapis\.com/css2\?[^"]*" rel="stylesheet">', LOCAL_FONT, html)
    return html.replace('"Gothic A1"', '"Pretendard Variable","Pretendard"')


def main() -> int:
    if len(sys.argv) < 3:
        print(__doc__)
        return 2
    src, version = Path(sys.argv[1]) / "index.html", sys.argv[2]
    if not src.exists():
        print(f"! 없는 파일: {src}")
        return 2
    raw = src.read_bytes()
    html = raw.decode("utf-8")
    # 앱 연결이 기대는 것: 기록 키 tfq-v1, 문항 <script id="data">, 권 이름 표 BK
    need = ["'tfq-v1'", 'id="data"', "const BK=", "R.wrong", "R.log"]
    miss = [n for n in need if n not in html]
    vers = set(CDN.findall(html))
    if miss or vers - {KATEX_VER}:
        print("! 수학 학습기 모양이 예전과 달라요:", ", ".join(miss) or f"KaTeX 판 {vers}", "→ js/feat-mathnote.js·mathquiz/katex 확인 필요")
        return 3
    out = localize_fonts(CDN.sub("katex/", html)).encode("utf-8")
    f = DEST / "index.html"
    meta_f = DEST / "source.json"
    if f.exists() and f.read_bytes() == out and meta_f.exists():
        print("그대로: 바뀐 것 없음")
        return 1
    DEST.mkdir(exist_ok=True)
    f.write_bytes(out)
    kst = datetime.now(timezone(timedelta(hours=9))).strftime("%Y-%m-%d %H:%M KST")
    n = len([l for l in html.split('<script type="text/plain" id="data">', 1)[1].split("</script>", 1)[0].strip().splitlines() if "@@" in l])
    meta = {"artifact": f"https://claude.ai/artifact/{SLUG}", "version": version, "synced": kst, "formulas": n,
            "sha256": {"index.html": hashlib.sha256(raw).hexdigest()}}
    meta_f.write_text(json.dumps(meta, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"바뀜: index.html (공식 {n}개)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
