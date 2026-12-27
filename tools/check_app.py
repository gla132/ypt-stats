"""앱 자동 검사 도구: 모든 페이지를 브라우저로 열어 보고 오류를 찾아요.

하는 일
  1) 이 폴더를 작은 웹 서버로 띄움
  2) 크롬(헤드리스)으로 ?demo 예시 데이터 화면을 열고, 페이지마다 이동
  3) 자바스크립트 오류 · 깨진 파일(404) · 화면 밖으로 넘친 칸을 모아서 보여 줌
  4) 화면 사진을 .tmp/check/ 에 저장 (다크·라이트, 아이폰 크기)
  오류가 하나라도 있으면 끝 코드 1 → GitHub 자동 검사에서 빨간불

처음 한 번:  pip install playwright && python -m playwright install chromium
사용법:      python tools/check_app.py           (사진까지)
            python tools/check_app.py --quick   (사진 없이 빨리)
"""
from __future__ import annotations

import functools
import http.server
import os
import socketserver
import sys
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / ".tmp" / "check"
PAGES = ["", "todo", "timetable", "study", "quiz", "mathq", "stats", "pattern", "calendar", "rank", "cheer", "goals", "settings"]   # 예전 주소(timetable·quiz 등)는 새 탭 토글로 감


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def serve() -> tuple[socketserver.TCPServer, int]:
    handler = functools.partial(Quiet, directory=str(ROOT))
    srv = socketserver.TCPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, srv.server_address[1]


def main() -> int:
    quick = "--quick" in sys.argv
    if not (ROOT / "demo.json").exists():
        print("demo.json 이 없어요. 먼저 python tools/make_demo.py 를 실행해 주세요.")
        return 1
    OUT.mkdir(parents=True, exist_ok=True)
    srv, port = serve()
    base = f"http://localhost:{port}/index.html?demo"
    problems: list[str] = []

    with sync_playwright() as p:
        exe = os.environ.get("CHROME_PATH")
        browser = p.chromium.launch(**({"executable_path": exe} if exe else {}))
        for theme in ["dark", "light"]:
            ctx = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=1 if quick else 2,
                                      locale="ko-KR", color_scheme=theme, service_workers="block")
            page = ctx.new_page()
            page.on("pageerror", lambda e: problems.append(f"[{theme}] 스크립트 오류: {e}"))
            page.on("console", lambda m: m.type == "error" and problems.append(f"[{theme}] 콘솔 오류: {m.text}"))
            page.on("response", lambda r: r.status >= 400 and "favicon" not in r.url and problems.append(f"[{theme}] 파일 없음 {r.status}: {r.url}"))
            page.goto(base)
            page.wait_for_function("document.body && !document.body.classList.contains('loading')", timeout=15000)
            page.evaluate(f"SET.theme = '{theme}'; saveSet(); applySet();")
            for h in PAGES:
                page.evaluate(f"location.hash = '{h}'")
                page.wait_for_timeout(1200)
                wide = page.evaluate("document.documentElement.scrollWidth - innerWidth")
                if wide > 2:
                    problems.append(f"[{theme}] #{h or '홈'} 화면이 옆으로 {wide}px 넘침")
                empty = page.evaluate("""[...document.querySelectorAll('.page:not([hidden]) section.card:not([hidden])')]
                    .filter(s => s.offsetHeight > 0 && s.innerText.trim().length < 2).length""")
                if empty:
                    problems.append(f"[{theme}] #{h or '홈'} 빈 카드 {empty}개")
                if not quick:
                    page.screenshot(path=str(OUT / f"{theme}-{h or 'home'}.png"), full_page=True)
            # 기간 바꾸기 · 회고 탭도 한 번씩 눌러 봄
            page.evaluate("location.hash = 'stats'")
            page.wait_for_timeout(500)
            page.evaluate("document.querySelector('.t5-cat button[data-cat=\"sum\"]').click()")   # 통계 카테고리: 이번 주 한 장·기간 버튼은 '한눈에'에 있음
            page.wait_for_timeout(300)
            for dd in ["1", "14", "30", "7"]:
                page.evaluate(f"document.querySelector('#seg button[data-d=\"{dd}\"]').click()")
                page.wait_for_timeout(300)
            for rv in ["day", "week", "month"]:
                page.evaluate("document.querySelectorAll('details.ux5-more').forEach(x => x.open = true)")   # 회고는 '자세히' 안
                page.click(f'#rvSeg button[data-rv="{rv}"]')
                page.wait_for_timeout(200)
            ctx.close()
        browser.close()
    srv.shutdown()

    if problems:
        print(f"문제 {len(problems)}개:")
        for x in dict.fromkeys(problems):
            print(" -", x)
        return 1
    print(f"문제 없음 ✓ ({len(PAGES)}개 화면 × 다크·라이트)" + ("" if quick else f" · 사진: {OUT}"))
    return 0


if __name__ == "__main__":
    sys.exit(main())
