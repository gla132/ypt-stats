// 선행반 독해 교재 R9 — 본문은 이 파일에 없어요. 비공개 아티팩트의 sunhaeng-data.js(window.SUNHAENG_R9)가 있을 때만 독해 칸에 R9가 열려요.
// v5data.js·boost.js 뒤, sunhaeng-data.js 뒤에 불러요.
(function(){
let D=window.SUNHAENG_R9||null;if(!D)try{D=JSON.parse(localStorage.getItem("yp-sunhaeng-r9"))}catch(e){}
if(!D||!D.U||!Array.isArray(D.subs)||D.U.id!=="R9")return;
const P=window.PREUNITS;
if(P&&!P.some(u=>u.id==="R9"))P.push(D.U);
window.SUBS=window.SUBS||{};window.SUBS.R9=D.subs;
const b=(window.BOOKS||[]).find(x=>x.id==="cat-reading");
if(b&&b.units&&!b.units.includes("R9")){b.units.push("R9");b.scope=b.units.length+"단원"}
})();
