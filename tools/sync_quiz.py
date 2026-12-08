"""영어 학습기(문법 퀴즈 아티팩트) 파일을 앱의 quiz/ 폴더로 옮기는 도구.

사용법:  python tools/sync_quiz.py <아티팩트 파일 폴더> <아티팩트 버전>
  - 폴더 안에 index.html, bank.js 가 있어야 함
  - quiz/index.html, quiz/bank.js 를 바꾸고 quiz/source.json 에 버전·지문을 적음
  - 바뀐 게 없으면 '그대로' 라고 알려 주고 끝 코드 1 (예약 작업이 커밋을 건너뛰는 데 씀)
"""
from __future__ import annotations

import hashlib
import json
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
QUIZ = ROOT / "quiz"
NAMES = ("index.html", "bank.js")
SLUG = "GHGLLNZT2CS9DxwT1PjxjL"


def sha(b: bytes) -> str:
    return hashlib.sha256(b).hexdigest()


def main() -> int:
    if len(sys.argv) < 3:
        print(__doc__)
        return 2
    src, version = Path(sys.argv[1]), sys.argv[2]
    new = {}
    for n in NAMES:
        f = src / n
        if not f.exists():
            print(f"! 없는 파일: {f}")
            return 2
        new[n] = f.read_bytes()
    if b"window.BANK" not in new["bank.js"] or b'src="bank.js"' not in new["index.html"]:
        print("! 퀴즈 파일 모양이 예전과 달라요. 앱 연결(js/feat-quiz.js)을 사람이 확인해야 해요.")
        return 3
    changed = [n for n in NAMES if not (QUIZ / n).exists() or (QUIZ / n).read_bytes() != new[n]]
    meta_f = QUIZ / "source.json"
    if not changed and meta_f.exists():
        print("그대로: 바뀐 파일 없음")
        return 1
    QUIZ.mkdir(exist_ok=True)
    for n in changed:
        (QUIZ / n).write_bytes(new[n])
    kst = datetime.now(timezone(timedelta(hours=9))).strftime("%Y-%m-%d %H:%M KST")
    meta = {"artifact": f"https://claude.ai/artifact/{SLUG}", "version": version, "synced": kst,
            "sha256": {n: sha(new[n]) for n in NAMES}}
    meta_f.write_text(json.dumps(meta, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print("바뀜:", ", ".join(changed) or "source.json만")
    return 0


if __name__ == "__main__":
    sys.exit(main())
