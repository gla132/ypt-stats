"""앱을 올리기 전에 실행하는 빌드 도구.

하는 일
  1) index.html 의 CSS·JS 주소 뒤에 ?v=파일지문 을 붙임 → 폰이 옛 파일을 붙잡고 있지 않게 함
  2) sw.js 의 HASH(파일마다 지문)를 적음 → 새 버전이 깔릴 때 바뀐 파일만 폰이 다시 받음
  3) sw.js 의 VERSION 을 전체 지문으로 바꿈 → 오프라인 저장본이 새 버전으로 바뀜
  4) 파일 크기 요약을 보여 줌

사용법 (stats-app 폴더에서):  python tools/build.py
"""
from __future__ import annotations

import hashlib
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ASSET_RE = re.compile(r'(?P<attr>href|src)="(?P<path>(?:css|js|fonts/pretendard)/[^"?]+\.(?:css|js))(?:\?v=[0-9a-f]+)?"')


def digest(data: bytes, n: int = 8) -> str:
    return hashlib.sha256(data).hexdigest()[:n]


def main() -> int:
    index = ROOT / "index.html"
    html = index.read_text(encoding="utf-8")
    seen: dict[str, str] = {}

    def stamp(m: re.Match) -> str:
        rel = m.group("path")
        f = ROOT / rel
        if not f.exists():
            print(f"  ! 없는 파일: {rel}")
            return m.group(0)
        seen[rel] = digest(f.read_bytes())
        return f'{m.group("attr")}="{rel}?v={seen[rel]}"'

    new_html = ASSET_RE.sub(stamp, html)
    if new_html != html:
        index.write_text(new_html, encoding="utf-8")

    # sw.js HASH: 오프라인 목록(FILES)의 파일마다 지문. html 은 늘 새로 받으니 뺌(앱 화면은 인터넷 먼저)
    sw = ROOT / "sw.js"
    s = sw.read_text(encoding="utf-8")
    files_src = s.split("const FILES = [", 1)[1].split("];", 1)[0]
    hashes = {}
    for u in re.findall(r"'(\./[^']+)'", files_src):
        f = ROOT / u[2:]
        if u.endswith(".html") or not f.is_file():
            continue
        hashes[u] = digest(f.read_bytes())
    s = re.sub(r"^const HASH = .*;$", lambda m: "const HASH = " + json.dumps(hashes, separators=(",", ":")) + ";", s, count=1, flags=re.M)
    sw.write_text(s, encoding="utf-8")

    # 전체 지문: 화면에 쓰이는 파일 모두 + index.html(지문 붙이기 전 내용 기준이 아니라 결과 기준)
    files = sorted(p for p in ROOT.rglob("*") if p.is_file() and p.suffix in {".css", ".js", ".html", ".webmanifest", ".png", ".svg"}
                   and not any(part.startswith(".") for part in p.relative_to(ROOT).parts) and p.name != "sw.js" and "tools" not in p.parts)
    h = hashlib.sha256()
    sw_body = re.sub(r"const VERSION = '[^']*';", "", (ROOT / "sw.js").read_text(encoding="utf-8"))
    h.update(sw_body.encode())   # sw.js 자체가 바뀌어도 새 버전
    for p in files:
        h.update(str(p.relative_to(ROOT)).encode())
        h.update(p.read_bytes())
    version = h.hexdigest()[:10]

    s = sw.read_text(encoding="utf-8")
    s2 = re.sub(r"const VERSION = '[^']*';", f"const VERSION = '{version}';", s, count=1)
    if s2 != s:
        sw.write_text(s2, encoding="utf-8")

    total = sum(p.stat().st_size for p in files)
    print(f"버전 {version} · 파일 {len(files)}개 · {total / 1024:.0f}KB")
    for rel, v in seen.items():
        print(f"  {rel:<34} ?v={v}  {(ROOT / rel).stat().st_size / 1024:6.1f}KB")
    return 0


if __name__ == "__main__":
    sys.exit(main())
