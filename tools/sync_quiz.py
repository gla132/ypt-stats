"""영어 학습기(문법 퀴즈 아티팩트) 파일을 앱의 quiz/ 폴더로 옮기는 도구.

사용법:  python tools/sync_quiz.py <아티팩트 파일 폴더> <아티팩트 버전>
  - 폴더 안의 파일 전부(index.html 필수)를 quiz/ 로 옮김. 학습기에서 없어진 파일은 quiz/ 에서도 지움(README.md·source.json 빼고)
  - quiz/source.json 에 버전·지문을 적고, sw.js 오프라인 목록(FILES)의 quiz 줄도 파일 목록에 맞게 고침
  - 바뀐 게 없으면 '그대로' 라고 알려 주고 끝 코드 1 (예약 작업이 커밋을 건너뛰는 데 씀)
"""
from __future__ import annotations

import hashlib
import json
import re
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
QUIZ = ROOT / "quiz"
KEEP = {"README.md", "source.json", "catmap.json", "idiomlist.json", "reading-r9.js"}   # reading-r9.js = 앱 전용 자작 R9
# 학원 교재 본문(선행반 독해 R9)은 비공개 아티팩트에만 둠. 공개 저장소로 가져오지 않고, index.html 의 불러오는 줄도 뺌
# hanyang2023.js = 2023 한양대 영어 기출 본문(저작물)
PRIVATE = {"sunhaeng-data.js", "sunhaeng.js", "hanyang2023.js"}
SLUG = "GHGLLNZT2CS9DxwT1PjxjL"


def sha(b: bytes) -> str:
    return hashlib.sha256(b).hexdigest()


LOCAL_FONT = '<link href="../fonts/pretendard/pretendard.css" rel="stylesheet">'


def localize_fonts(html: str) -> str:
    """학습기가 인터넷에서 받는 글꼴 링크를 앱 안의 fonts/pretendard 로 바꿈 (오프라인에서도 같은 글꼴)."""
    html = re.sub(r'<link rel="preconnect" href="https://fonts\.(googleapis|gstatic)\.com"[^>]*>\n?', "", html)
    html = re.sub(r'<link href="https://cdn\.jsdelivr\.net/npm/pretendard@[^"]+" rel="stylesheet">', LOCAL_FONT, html)
    return html


def main() -> int:
    if len(sys.argv) < 3:
        print(__doc__)
        return 2
    src, version = Path(sys.argv[1]), sys.argv[2]
    if not (src / "index.html").exists():
        print(f"! 없는 파일: {src / 'index.html'}")
        return 2
    new = {f.name: f.read_bytes() for f in sorted(src.iterdir()) if f.is_file() and f.name not in KEEP and f.name not in PRIVATE}
    html = localize_fonts(new["index.html"].decode("utf-8", "replace"))
    # 학원 교재 R9 자리(sunhaeng.js)에는 앱의 자작 R9(reading-r9.js)를 불러옴
    html = html.replace('<script src="sunhaeng.js"></script>', '<script src="reading-r9.js"></script>')
    for n in PRIVATE:
        html = html.replace(f'<script src="{n}"></script>', "")
    new["index.html"] = html.encode("utf-8")
    missing = [n for n in re.findall(r'<script[^>]+src="([^"]+)"', html) if "://" not in n and n not in new and n not in KEEP]
    if missing or b"window.BANK" not in new.get("bank.js", b""):
        print("! 퀴즈 파일 모양이 예전과 달라요(빠진 파일: %s). 앱 연결(js/feat-quiz.js)을 사람이 확인해야 해요." % ", ".join(missing))
        return 3
    QUIZ.mkdir(exist_ok=True)
    old = {f.name for f in QUIZ.iterdir() if f.is_file() and f.name not in KEEP}
    changed = [n for n in new if not (QUIZ / n).exists() or (QUIZ / n).read_bytes() != new[n]]
    gone = sorted(old - set(new))
    meta_f = QUIZ / "source.json"
    if not changed and not gone and meta_f.exists():
        print("그대로: 바뀐 파일 없음")
        return 1
    for n in changed:
        (QUIZ / n).write_bytes(new[n])
    for n in gone:
        (QUIZ / n).unlink()
    # sw.js 오프라인 목록: quiz 파일 줄을 지금 목록으로
    sw = ROOT / "sw.js"
    t = sw.read_text(encoding="utf-8")
    line = "  " + ", ".join(f"'./quiz/{n}'" for n in ["index.html"] + sorted(n for n in new if n != "index.html")) + ", './quiz/catmap.json', './quiz/idiomlist.json',"
    t2 = re.sub(r"^  './quiz/[^\n]*,$", lambda m: line, t, count=1, flags=re.M)
    if t2 != t:
        sw.write_text(t2, encoding="utf-8")
    # 앱이 쓰는 작은 목록 표(과목 칸 catmap.json · 숙어·어휘 idiomlist.json): tools/make_lists.py (node 가 있을 때만)
    sys.path.insert(0, str(ROOT / "tools"))
    import make_lists
    make_lists.quiz_lists()
    kst = datetime.now(timezone(timedelta(hours=9))).strftime("%Y-%m-%d %H:%M KST")
    meta = {"artifact": f"https://claude.ai/artifact/{SLUG}", "version": version, "synced": kst,
            "files": sorted(new), "sha256": {n: sha(new[n]) for n in sorted(new)}}
    meta_f.write_text(json.dumps(meta, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print("바뀜:", ", ".join(changed) or "source.json만", ("· 지움: " + ", ".join(gone)) if gone else "")
    return 0


if __name__ == "__main__":
    sys.exit(main())
