"""예전 기능이 그대로 되는지 확인하는 회귀 검사 (검수 스레드가 만든 것).

check_app.py가 '화면이 깨지지 않았나'를 본다면, 이건 '기능이 그대로 되나'를 눌러 보며 확인해요.
  1부 (17가지): 첫 실행 오류, 교재 자동 등록, 모든 탭 카드, 할 일 추가·완료 유지, 설정 찾기,
                밤낮 전환, 백업 저장·불러오기, 통계 기간, 인터넷 끊겨도 열림
  2부 (32가지): 화면 점검 1A·2B·3B·4A·6A (이번 주 한 장, 교재 한 줄, 할 일 줄 펼침, 편입 탭, 시각 글자)
하나라도 틀리면 끝 코드 1 → GitHub 자동 검사 빨간불.

사용법:  python tools/regress.py            (사진은 .tmp/regress/ 에)
컨테이너: CHROME_PATH=/opt/pw-browsers/chromium-1243/chrome-linux64/chrome python3 tools/regress.py
"""
import functools, http.server, json, os, socketserver, sys, tempfile, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
SHOT = ROOT / ".tmp" / "regress"
SHOT.mkdir(parents=True, exist_ok=True)
res = []
def ok(name, cond, extra=''):
    res.append((bool(cond), name, extra)); print(('✓ ' if cond else '✗ ') + name + (f'  ({extra})' if extra else ''))
okux = ok

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.TCPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(ROOT)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
BASE = f'http://localhost:{srv.server_address[1]}/index.html?demo'
TABS = ['', 'stats', 'todo', 'timetable', 'goals', 'pattern', 'calendar', 'rank', 'cheer', 'settings']

def ready(page):
    page.wait_for_function("document.body && !document.body.classList.contains('loading') && typeof data !== 'undefined' && data", timeout=20000)
    page.wait_for_timeout(600)
def ls(page, k):
    v = page.evaluate(f"localStorage.getItem('{k}')"); return json.loads(v) if v else None

def part_regress(p, br):
    # ---------- A. 기본 흐름 (서비스워커 막음, 새 저장소) ----------
    ctx = br.new_context(viewport={'width': 390, 'height': 844}, locale='ko-KR', service_workers='block', accept_downloads=True)
    page = ctx.new_page(); errs = []
    page.on('pageerror', lambda e: errs.append(str(e)))
    page.goto(BASE); ready(page)
    ok('1 첫 실행 오류 없음', not errs, '; '.join(errs[:3]))
    # 교재 자동 등록
    books = ls(page, 'yp-books') or []
    ok('2 교재 5권 자동 등록', len(books) >= 5, f'{len(books)}권')
    ok('2 다음 수학 교재 대기열', ls(page, 'yp-books-queue') is not None)
    page.reload(); ready(page)
    ok('2 새로고침해도 교재 안 겹침', len(ls(page, 'yp-books') or []) == len(books))
    # 탭 이동
    bad = []
    for h in TABS:
        page.evaluate(f"location.hash='{h}'"); page.wait_for_timeout(400)
        vis = page.evaluate("[...document.querySelectorAll('.card, #setBody > *')].filter(s=>s.offsetHeight>0 && s.getClientRects().length && s.innerText.trim().length>2).length")
        if vis == 0: bad.append(h or 'home')
    ok('3 모든 탭에 카드가 보임', not bad, ','.join(bad))
    # 할 일 빠른 추가 → 체크 → 새로고침 유지
    page.evaluate("location.hash='todo'"); page.wait_for_timeout(600)
    page.click('#t5Plus'); page.click('[data-t5m="qaRow"]')   # 12-27 D안: 적는 칸은 더하기 메뉴에서 열기
    page.fill('#qaIn', '검수용 할 일'); page.press('#qaIn', 'Enter'); page.wait_for_timeout(500)
    plan = ls(page, 'yp-plan') or {}
    day = next((d for d, v in plan.items() if any(x['title'] == '검수용 할 일' for x in v)), None)
    ok('4 할 일 빠른 추가 저장', day is not None)
    shown = page.evaluate("document.body.innerText.includes('검수용 할 일')")
    ok('4 추가한 할 일이 화면에 보임', shown)
    page.evaluate("""(()=>{const p=JSON.parse(localStorage.getItem('yp-plan'));for(const d in p)p[d].forEach(x=>{if(x.title==='검수용 할 일')x.done=true});localStorage.setItem('yp-plan',JSON.stringify(p));})()""")
    page.reload(); ready(page)
    plan = ls(page, 'yp-plan') or {}
    ok('4 완료 표시 새로고침 뒤 유지', any(x.get('done') for v in plan.values() for x in v if x['title'] == '검수용 할 일'))
    page.evaluate("location.hash=document.getElementById('page-study')?'study':'todo'"); page.wait_for_timeout(500)   # 5탭 구조(2026-12-08)부터 교재 진도표는 📚 진도 탭
    ok('5 수학 다음 교재 안내 문구', page.evaluate("document.body.textContent.includes('다음 수학 교재')"))   # 잠긴 교재 안내가 접힌 칸(details) 안에 있어도 잡히게
    # 설정 찾기
    page.evaluate("location.hash='settings'"); page.wait_for_timeout(600)
    page.fill('#setFind', '백업'); page.wait_for_timeout(400)
    ok('6 설정 찾기 "백업" 결과 있음', page.evaluate("$('setFindNone').hidden"))
    page.fill('#setFind', 'ㅋㅋㅋ없는말'); page.wait_for_timeout(400)
    ok('6 설정 찾기 없는 말 → 없음 안내', not page.evaluate("$('setFindNone').hidden"))
    page.fill('#setFind', '')
    # 밤낮(테마) 전환
    bg = lambda: page.evaluate("getComputedStyle(document.body).backgroundColor")
    page.evaluate("SET.theme='dark';saveSet();applySet()"); page.wait_for_timeout(200); d1 = bg()
    page.evaluate("SET.theme='light';saveSet();applySet()"); page.wait_for_timeout(200); l1 = bg()
    ok('7 다크·밝은 화면 바뀜', d1 != l1, f'{d1} / {l1}')
    # 백업 저장 → 지우기 → 불러오기
    page.evaluate("navigator.canShare = undefined")
    page.evaluate("location.hash='settings'"); page.wait_for_timeout(400)
    page.evaluate("document.querySelectorAll('#setBody .t5-fold').forEach(g=>g.classList.add('t5-open'))")   # 설정 묶음 접기(5탭 구조)면 펼치고 누름
    with page.expect_download() as dl: page.click('#bkOut')
    f = Path(tempfile.mkdtemp()) / 'b.json'; dl.value.save_as(f)
    bj = json.loads(f.read_text())
    ok('8 백업 파일에 할 일·교재 포함', 'yp-plan' in json.dumps(bj) and 'yp-books' in json.dumps(bj))
    ok('8 백업에 열품타 키 없음', 'yp-key' not in json.dumps(bj))
    page.evaluate("localStorage.removeItem('yp-plan')")
    page.once('dialog', lambda d: d.accept())
    page.set_input_files('#bkFile', str(f)); page.wait_for_selector('#bkYes', timeout=5000)
    page.click('#bkYes'); page.wait_for_timeout(1000); ready(page)
    ok('8 백업 불러오기로 할 일 복구', bool(ls(page, 'yp-plan')))
    # 통계 기간·회고 탭
    page.evaluate("location.hash='stats'"); page.wait_for_timeout(500)
    for dd in ['1', '14', '30', '7']: page.evaluate(f"document.querySelector('#seg button[data-d=\"{dd}\"]').click()"); page.wait_for_timeout(250)
    ok('9 통계 기간 바꿔도 오류 없음', not errs, '; '.join(errs[:3]))
    ctx.close()
    # ---------- B. 오프라인 (서비스워커 켬) ----------
    ctx = br.new_context(viewport={'width': 390, 'height': 844}, locale='ko-KR')
    page = ctx.new_page(); errs2 = []; page.on('pageerror', lambda e: errs2.append(str(e)))
    page.goto(BASE); ready(page)
    page.evaluate("navigator.serviceWorker.ready"); page.wait_for_timeout(3000)
    page.reload(); ready(page)
    ctl = page.evaluate("!!navigator.serviceWorker.controller")
    ctx.set_offline(True); page.reload()
    try: ready(page); off = True
    except Exception: off = False
    ok('10 인터넷 끊겨도 앱 열림', ctl and off and not errs2, f'sw={ctl} errs={errs2[:2]}')
    ctx.close()

def part_ux5(br):
    ok = okux
    for theme in ['dark','light']:
        pg=br.new_page(viewport={"width":390,"height":844},device_scale_factor=2,color_scheme=theme,locale='ko-KR')
        errs=[];pg.on("pageerror",lambda e:errs.append(str(e)))
        pg.goto(BASE);pg.wait_for_timeout(2500)
        E=pg.evaluate
        if theme=='dark':
            ok('6A 새로고침 버튼 숨김', E("getComputedStyle(document.getElementById('refresh')).display")=='none')
            ok('6A 시각 글자 누를 수 있음', E("document.getElementById('updated').getAttribute('role')")=='button')
            E("window.__ld=0; const b=document.getElementById('refresh'); const o=b.onclick; b.onclick=()=>{window.__ld++;}; document.getElementById('updated').click(); b.onclick=o")
            ok('6A 시각 누르면 새로고침 불림', E("window.__ld")==1)
        pg.screenshot(path=f"{SHOT}/{theme}-home.png")
        # 1A
        E("location.hash='#stats'");pg.wait_for_timeout(900)
        if theme=='dark':
            ok('1A 이번 주 한 장', E("!!document.querySelector('#reportBody > .ux5-week')"))
            ok('1A 자세히 접힘', E("document.querySelector('#reportBody > details.ux5-more').open")==False)
            ok('1A 위 칸 최근 7일', '최근 7일' in E("document.getElementById('kTotal').parentNode.querySelector('.k').textContent"))
            h=E("document.documentElement.scrollHeight"); print('  통계 길이',h); ok('1A 통계 길이 줄어듦(<3000)', h<3000)
            E("document.querySelector('#rvSeg button[data-rv=month]') && document.querySelector('.ux5-more summary').click()");pg.wait_for_timeout(300)
            E("document.querySelector('#rvSeg button[data-rv=month]').click()");pg.wait_for_timeout(500)
            ok('1A 회고 이번 달 눌러도 자세히 열린 채', E("document.querySelector('#reportBody > details.ux5-more').open")==True)
            E("document.querySelector('#rvSeg button[data-rv=week]').click()");pg.wait_for_timeout(300)
            E("document.querySelector('.ux5-more summary').click()");pg.wait_for_timeout(300)
            E("document.querySelector('#seg button[data-d=\"1\"]').click()");pg.wait_for_timeout(700)
            ok('1A 오늘 고르면 오늘 리포트 그대로', E("!document.querySelector('#reportBody > .ux5-week') && document.getElementById('reportTitle').textContent.includes('오늘')"))
            ok('1A 오늘이면 이름표 오늘', '오늘' in E("document.getElementById('kTotal').parentNode.querySelector('.k').textContent"))
            E("document.querySelector('#seg button[data-d=\"7\"]').click()");pg.wait_for_timeout(700)
        E("scrollTo(0,0)");pg.screenshot(path=f"{SHOT}/{theme}-stats.png")
        # 2B
        E("location.hash='#study'");pg.wait_for_timeout(900)
        if theme=='dark':
            n=E("document.querySelectorAll('#bookBody > .book.ux5-bk:not(.ux5-open)').length"); ok(f'2B 교재 {n}권 접힘', n>=4)
            d0=E("document.querySelector('#bookBody > .book .bk-top').textContent")
            E("document.querySelector('#bookBody > .book .ux5-plus').click()");pg.wait_for_timeout(600)
            d1=E("document.querySelector('#bookBody > .book .bk-top').textContent")
            ok('2B 한 줄 +1 누르면 늘어남', d0!=d1 and '1/' in d1); print('  ',d0.split('·')[0][-12:],'->',d1.split('·')[0][-12:])
            E("document.querySelector('#bookBody > .book .bk-top b').click()");pg.wait_for_timeout(300)
            ok('2B 이름 누르면 펼침', E("document.querySelector('#bookBody > .book').classList.contains('ux5-open')"))
            ok('2B 오늘 분량 끝 이름', E("[...document.querySelectorAll('#bookBody [data-bn]')].some(b=>b.textContent.includes('오늘 분량 끝'))"))
            E("document.querySelector('#bookBody > .book [data-bundo]').click()");pg.wait_for_timeout(600)
            ok('2B 되돌리기 후에도 펼친 채', E("document.querySelector('#bookBody > .book').classList.contains('ux5-open')"))
        E("scrollTo(0,0)");pg.screenshot(path=f"{SHOT}/{theme}-study.png")
        # 3B
        E("location.hash='#todo'");pg.wait_for_timeout(900)
        if theme=='dark':
            ok('3B 체크 칸 이름표', E("[...document.querySelectorAll('#todayBody .ti-row input')].every(c=>c.getAttribute('aria-label'))"))
            ok('3B 홈 체크 칸 이름표', E("[...document.querySelectorAll('#homeBody input[type=checkbox]')].every(c=>c.getAttribute('aria-label'))"))
            ok('3B 📌 숨김', E("getComputedStyle(document.querySelector('#todayBody .ti-row .tpin')).display")=='none')
            E("(()=>{const s=[...document.querySelectorAll('.hp-sec')].find(s=>s.querySelectorAll('.hp-body > .ti-row').length>1);document.querySelector(`.hp-tabs button[data-k=\"${s.dataset.k}\"]`).click()})()");pg.wait_for_timeout(300)   # 12-27 파트 탭: 2줄 이상인 파트를 골라 검사
            pg.locator('#todayBody .hp-sec.open .hp-body > .ti-row .ux5-nm').nth(1).click(); pg.wait_for_timeout(300)
            ok('3B 줄 누르면 펼침(체크 안 됨)', E("(()=>{const r=document.querySelectorAll('#todayBody .hp-sec.open .hp-body > .ti-row')[1];return r.classList.contains('ux5-open')&&!r.querySelector('input').checked})()"))
            ok('3B 펼치면 📌 보임', E("getComputedStyle(document.querySelectorAll('#todayBody .hp-sec.open .hp-body > .ti-row')[1].querySelector('.tpin')).display")!='none')
            pg.screenshot(path=f"{SHOT}/dark-todo-open.png")
            E("(()=>{const c=document.querySelectorAll('#todayBody .hp-sec.open .hp-body > .ti-row')[0].querySelector('input');c.click()})()");pg.wait_for_timeout(800)
            ok('3B 체크 칸 누르면 체크', E("[...document.querySelectorAll('#todayBody .hp-sec.open .hp-body > .ti-row')].some(r=>r.classList.contains('done'))"))
            ok('3B 다시 그려도 펼친 줄 유지', E("[...document.querySelectorAll('#todayBody .hp-sec.open .hp-body > .ti-row.ux5-open')].length")==1)
            sm=E("[...document.querySelectorAll('#todayBody .hp-sec.open .hp-body > .ti-row input')].filter(c=>c.offsetParent&&c.getBoundingClientRect().height<26).length"); ok('3B 체크 칸 26px', sm==0)
        E("scrollTo(0,0)");pg.screenshot(path=f"{SHOT}/{theme}-todo.png")
        # 4A (12-27: 편입 탭 없앰 → 홈 진도 카드·학습 기출·기록 점수)
        E("location.hash=''");pg.wait_for_timeout(900)
        if theme=='dark':
            ok('편입 탭 없음(아래 탭 4개)', E("document.querySelectorAll('#tabbar button').length")==4 and not E("!!document.querySelector('#tabbar [data-tab=goals]')"))
            ok('홈 진도 상황 카드·막대 4개 이상', E("document.querySelectorAll('#pgCard .pg-row').length")>=4)
            ok('편입 단계 카드는 화면에 안 보임', E("document.getElementById('rmStage').offsetHeight")==0)
            ok('홈 칩: 목표 %·디데이', '%' in E("document.querySelector('#pgChips').textContent") and 'D-' in E("document.querySelector('#pgChips').textContent"))
            ok('디데이 계획은 처음엔 접힘', E("document.getElementById('pgPlan').hidden")==True)
            E("document.getElementById('pgPlanBtn').click()");pg.wait_for_timeout(400)
            ok('디데이 계획 누르면 목표·플래너 펼침', E("document.getElementById('pgPlan').hidden")==False and E("document.getElementById('goalCard').offsetHeight")>0 and E("document.getElementById('ddayCard').offsetHeight")>0)
            E("document.getElementById('pgPlanBtn').click()");pg.wait_for_timeout(300)
            ok('목표 학교·기출 체크표는 학습 › 기출', E("!!document.querySelector('#page-study > #rmSchools[data-sub=past]') && !!document.querySelector('#page-study > #rmPast[data-sub=past]')"))
            ok('점수는 기록 › 📒 공부', E("!!document.querySelector('#page-stats > #secScore[data-sub=learn]')"))
            E("location.hash='#goals'");pg.wait_for_timeout(900)
            ok('옛 #goals 주소는 홈으로 + 디데이 계획 열림', E("location.hash")in('','#') and E("document.getElementById('pgPlan').hidden")==False)
            E("location.hash='#stats'");pg.wait_for_timeout(600)
            E("document.querySelector('#prSub [data-prper]').click()");pg.wait_for_timeout(300)
            ok('기록 통계 기간은 📊 공부 분석 날짜를 눌러 고름', E("document.querySelectorAll('#sheetBody [data-d]').length")>=2 and E("document.getElementById('seg').offsetHeight")==0)
            E("closeSheet()");pg.wait_for_timeout(300)
            E("location.hash=''");pg.wait_for_timeout(600)
        E("scrollTo(0,0)");pg.screenshot(path=f"{SHOT}/{theme}-home2.png")
        ok(f'[{theme}] 스크립트 오류 없음', not errs); errs and print(errs)
        pg.close()

with sync_playwright() as p:
    exe = os.environ.get('CHROME_PATH')
    br = p.chromium.launch(**({'executable_path': exe} if exe else {}))
    print('— 1부: 예전 기능 —'); part_regress(p, br)
    print('— 2부: 화면 점검 —'); part_ux5(br)
    br.close()
srv.shutdown()
fail = [r for r in res if not r[0]]
print(f"\n{len(res) - len(fail)}/{len(res)} 통과")
sys.exit(1 if fail else 0)
