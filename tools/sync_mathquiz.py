"""수학 학습기(아티팩트 '편입수학 공식 노트') 파일을 앱의 mathquiz/ 폴더로 옮기는 도구.

사용법:  python tools/sync_mathquiz.py <아티팩트 파일(index.html + index.html이 부르는 .js)이 든 폴더> <아티팩트 버전>
  - mathquiz/index.html 과 index.html 이 <script src="..."> 로 부르는 앱 안 파일(예: tfx.js 개념·유형·오답 탭)을 복사하고
    mathquiz/source.json 에 버전·지문을, sw.js 오프라인 목록(FILES 첫 줄)에 그 파일들을 적음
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


def sw_files(extra: list[str]) -> None:
    """sw.js FILES 첫 줄(수학 공식 노트 줄)의 './mathquiz/*.js' 를 지금 파일 목록에 맞춤. 영어 quiz 줄은 안 건드림."""
    sw = ROOT / "sw.js"
    lines = sw.read_text(encoding="utf-8").split("\n")
    i = next(k for k, l in enumerate(lines) if "'./mathquiz/index.html'" in l)
    l = re.sub(r" '\./mathquiz/[^/']+\.js',", "", lines[i])
    add = "".join(f" './mathquiz/{n}'," for n in extra)
    lines[i] = l.replace("'./mathquiz/index.html',", "'./mathquiz/index.html'," + add, 1)
    sw.write_text("\n".join(lines), encoding="utf-8")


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
    # index.html 이 부르는 앱 안 스크립트(인터넷 주소가 아닌 것) — 같이 복사해야 새 탭이 동작함
    extra = [n for n in re.findall(r'<script[^>]+src="([^"]+)"', html) if "://" not in n and not n.startswith("katex/")]
    lost = [n for n in extra if "/" in n or not (src.parent / n).exists()]
    if lost:
        print("! index.html 이 부르는 파일이 폴더에 없어요:", ", ".join(lost), "→ 아티팩트 파일을 모두 받아 같은 폴더에 두기")
        return 3
    outs = {"index.html": localize_fonts(CDN.sub("katex/", html)).encode("utf-8")}
    raws = {"index.html": raw}
    for n in extra:
        raws[n] = (src.parent / n).read_bytes()
        outs[n] = raws[n].decode("utf-8").replace('"Gothic A1"', '"Pretendard Variable","Pretendard"').encode("utf-8")
    meta_f = DEST / "source.json"
    old = json.loads(meta_f.read_text(encoding="utf-8")) if meta_f.exists() else {}
    gone = [n for n in old.get("sha256", {}) if n not in outs]
    if meta_f.exists() and not gone and all((DEST / n).exists() and (DEST / n).read_bytes() == b for n, b in outs.items()):
        print("그대로: 바뀐 것 없음")
        return 1
    DEST.mkdir(exist_ok=True)
    for n in gone:
        (DEST / n).unlink(missing_ok=True)
    for n, b in outs.items():
        (DEST / n).write_bytes(b)
    sw_files(sorted(extra))
    sys.path.insert(0, str(ROOT / "tools"))
    import make_lists
    make_lists.math_ids()   # mathquiz/ids.json: 앱이 공식 수를 셀 때 큰 index.html 대신 받음
    kst = datetime.now(timezone(timedelta(hours=9))).strftime("%Y-%m-%d %H:%M KST")
    n = len([l for l in html.split('<script type="text/plain" id="data">', 1)[1].split("</script>", 1)[0].strip().splitlines() if "@@" in l])
    meta = {"artifact": f"https://claude.ai/artifact/{SLUG}", "version": version, "synced": kst, "formulas": n,
            "sha256": {n: hashlib.sha256(b).hexdigest() for n, b in raws.items()}}
    meta_f.write_text(json.dumps(meta, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"바뀜: {', '.join(outs)} (공식 {n}개)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
