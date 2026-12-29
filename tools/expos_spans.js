// 예문마다 형광펜 칠해지는 자리(앱 vcHlRegex와 똑같은 코드)를 뽑는다. 사용: node tools/expos_spans.js 출력.json [비공개묶음.json]
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'feat-vocab.js'), 'utf8');
const a = src.indexOf('const vcHlRe = new Map()'), b = src.indexOf('let vcEp = null');
const pbPath = process.argv[3]; const pb = pbPath ? JSON.parse(fs.readFileSync(pbPath, 'utf8')) : null;
const root = path.join(__dirname, '..', 'vocab');
const W = JSON.parse(fs.readFileSync(path.join(root, 'words.json'), 'utf8')), MK = JSON.parse(fs.readFileSync(path.join(root, 'mkex.json'), 'utf8'));
const bk = pb ? pb.etym : { w: {} };
const H0 = new Function('vcBkRef', 'const vcEsc = x => String(x); const vcBk = vcBkRef;\n' + src.slice(a, b) + '\nreturn { vcHlRegex, vcPos };')({ w: {} });
const H2 = new Function('vcBkRef', 'const vcEsc = x => String(x); const vcBk = vcBkRef;\n' + src.slice(a, b) + '\nreturn { vcHlRegex, vcPos };')(bk);
const cards = new Map(); const addc = (t, d) => { const k = String(t).toLowerCase().trim(); if (!cards.has(k)) cards.set(k, { t, d }); };
for (const s of W.sets) for (const c of s.ch) for (const w of c.w) addc(w[0], w[1]);
if (pb) for (const s of pb.vocab.sets) { if (s.ch) for (const c of s.ch) for (const w of c.w) addc(w[0], w[1]); else if (s.w) for (const w of s.w) addc(w[0], w[1]); }
const rd = new Map(); for (const f of W.read) for (const s of f.s) { const k = String(s[0]).toLowerCase(); if (!rd.has(k)) rd.set(k, s); }
const out = [], vocabKeys = [...cards.keys()];
for (const [k, c] of cards) {
  const re = H2.vcHlRegex(c.t), b0 = bk.w[k], cp = H2.vcPos(c), cpp = H0.vcPos(c), ex = [];
  if (b0 && b0.ex) b0.ex.forEach(x => ex.push(['교재', x[0]]));
  if (b0 && b0.fq) b0.fq.slice(0, 2).forEach(x => ex.push(['기출', x[0]]));
  if (rd.has(k)) ex.push(['독해', rd.get(k)[2]]);
  (MK[k] || []).forEach(x => ex.push(['만든', x[0]]));
  for (const [s0, en] of ex) {
    if (!en) continue; const spans = [];
    if (re) { re.lastIndex = 0; let m; while ((m = re.exec(en))) { if (!m[0]) { re.lastIndex++; continue; } spans.push([m.index, m.index + m[0].length]); } }
    out.push({ t: c.t, k, src: s0, en, cp, cpp, spans });
  }
}
fs.writeFileSync(process.argv[2], JSON.stringify(out)); console.log(cards.size + ' cards, ' + out.length + ' examples, ' + out.filter(e => !e.spans.length).length + ' without highlight');
