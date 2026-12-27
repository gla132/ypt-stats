// 선행반 독해 교재 R9 — 본문은 파일에 없어요. 앱 퀴즈 카드의 '📥 독해 교재 불러오기'로 사용자가 파일(sunhaeng-r9.json)을 한 번 넣으면
// 그 기기 localStorage(yp-sunhaeng-r9)에만 저장되고, 그 뒤 독해 칸에 R9 단원이 열려요. v5data.js·boost.js 뒤에 불러요.
(function(){
let D=null;try{D=JSON.parse(localStorage.getItem("yp-sunhaeng-r9"))}catch(e){}
if(!D||!D.U||!Array.isArray(D.subs)||D.U.id!=="R9")return;
const P=window.PREUNITS;
if(P&&!P.some(u=>u.id==="R9"))P.push(D.U);
window.SUBS=window.SUBS||{};window.SUBS.R9=D.subs;
const b=(window.BOOKS||[]).find(x=>x.id==="cat-reading");
if(b&&b.units&&!b.units.includes("R9")){b.units.push("R9");b.scope=b.units.length+"단원"}
})();
