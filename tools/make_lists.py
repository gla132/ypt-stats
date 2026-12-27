"""학습기 파일에서 앱이 쓰는 작은 목록 파일을 만드는 도구 (앱이 시작할 때 큰 학습기 파일을 받지 않게).

만드는 것
  quiz/catmap.json     도서 → 과목 칸 (📒 퀴즈 기록, js/learn-stats.js)
  quiz/idiomlist.json  숙어 3권 단원 요약(items) + 숙어·어휘 도서 이름·단원(books) + 어휘 칸 요약(vitems)
                       → js/feat-roadmap.js 어휘·숙어 카드. 예전엔 앱이 v5data.js(629KB)·idioms.js(91KB)를 받아 읽었음
  mathquiz/ids.json    수학 공식 ID·과목·묶음 목록 → js/feat-mathnote.js·feat-list.js (예전엔 mathquiz/index.html 86KB를 받아 읽었음)
node 가 있어야 함. sync_quiz.py·sync_mathquiz.py 가 부르고, 혼자 돌려도 됨:  python tools/make_lists.py
"""
from __future__ import annotations

import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
QUIZ, MATH = ROOT / "quiz", ROOT / "mathquiz"

LOAD = r"""global.window={};const fs=require('fs'),p=process.argv[1];for(const f of fs.readdirSync(p).filter(f=>f.endsWith('.js')).sort()){try{eval(fs.readFileSync(p+'/'+f,'utf8'))}catch(e){}}"""
CATMAP = LOAD + r"""
const c=b=>b.cat||(b.subject==='숙어'?'어휘·숙어':'문법');const o={};(window.BOOKS||[]).forEach(b=>o[b.id]=[c(b),b.title||b.id]);console.log(JSON.stringify(o))"""
# feat-roadmap.js 가 예전에 앱 안에서 하던 계산을 그대로 여기서 미리 함
IDIOMS = LOAD + r"""
const U={};(window.PREUNITS||[]).forEach(u=>U[u.id]=u);
const isV=b=>b.subject!=='숙어'&&b.cat==='어휘·숙어';
const ub={},books={};(window.BOOKS||[]).filter(b=>b.subject==='숙어'||isV(b)).forEach(b=>{books[b.id]={t:b.title||b.id,units:b.units||[],v:isV(b)?1:0};if(b.subject==='숙어')(b.units||[]).forEach(u=>ub[u]=b.id)});
const items=[];(window.PREUNITS||[]).forEach(u=>{if(!ub[u.id])return;(u.sum||[]).forEach(([e,k])=>items.push({e,k,u:u.id,b:ub[u.id],un:u.name||''}))});
const vitems=[];Object.entries(books).filter(([,b])=>b.v).forEach(([id,b])=>b.units.forEach(u=>{const n=U[u];if(!n||/문맥/.test(n.name||''))return;(n.sum||[]).forEach(([e,k])=>vitems.push({e,k,u,un:n.name||'',b:id,t:'v'}))}));
console.log(JSON.stringify({units:Object.keys(ub).length,items,books,vitems}))"""


def node(js: str, arg: Path) -> str:
    return subprocess.run(["node", "-e", js, str(arg)], capture_output=True, text=True, timeout=60).stdout.strip()


def write(path: Path, out: str) -> bool:
    if not out.startswith("{"):
        return False
    old = path.read_text(encoding="utf-8").strip() if path.exists() else ""
    if old != out:
        path.write_text(out + "\n", encoding="utf-8")
    return True


def quiz_lists() -> None:
    try:
        if not write(QUIZ / "catmap.json", node(CATMAP, QUIZ)):
            print("  (과목 칸 표는 못 만듦)")
        if not write(QUIZ / "idiomlist.json", node(IDIOMS, QUIZ)):
            print("  (숙어·어휘 목록 표는 못 만듦)")
    except Exception as e:  # node 없으면 예전 표 그대로
        print("  (목록 표는 못 만듦:", e, ")")


def math_ids() -> None:
    """공식 ID + 과목·묶음 목록 → js/feat-list.js·feat-mathnote.js 가 씀."""
    f = MATH / "index.html"
    if not f.exists():
        return
    m = f.read_text(encoding="utf-8").split('<script type="application/json" id="data">', 1)
    if len(m) < 2:
        print("  (수학 공식 목록은 못 만듦)")
        return
    books = json.loads(m[1].split("</script>", 1)[0])["books"]
    ids = [x["id"] for b in books for c in b["chapters"] for x in c["items"]]
    toc = [[b["id"], b["name"], [[c["no"], c["name"], c["c"], len(c["items"])] for c in b["chapters"]]] for b in books]
    write(MATH / "ids.json", json.dumps({"ids": ids, "books": toc}, ensure_ascii=False, separators=(",", ":")))


if __name__ == "__main__":
    quiz_lists()
    math_ids()
    print("목록:", ", ".join(f"{p.relative_to(ROOT)} {p.stat().st_size / 1024:.1f}KB" for p in [QUIZ / "catmap.json", QUIZ / "idiomlist.json", MATH / "ids.json"] if p.exists()))
    sys.exit(0)
