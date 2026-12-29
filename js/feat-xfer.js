// 홈 '💾 내 학습 자료': 한 번에 내려받기 · 한 번에 넣기. 설정 › 백업과 같은 기록(backupData)에 이 폰에 넣어 둔 개인 단어장(IndexedDB yp-vocpriv)을 더해 파일 하나로 옮김
// - 파일 {app:'ypt-stats', v:2, at, data:{...localStorage}, idb:{vocpriv:{sets:[...]}}} — 예전 백업 파일(v1)도 그대로 넣을 수 있고, 설정의 '불러오기'도 이 파일을 읽음
(() => {
  if (typeof renderHomeCard !== 'function' || typeof backupData !== 'function') return;
  const css = document.createElement('style');
  css.textContent = `.xf-two{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px}.xf-two .btn{min-height:48px;font-size:15px;font-weight:700}
.xf-shade{position:fixed;inset:0;background:rgba(0,0,0,.5);z-index:9998}.xf-sheet{position:fixed;left:0;right:0;bottom:0;z-index:9999;background:var(--card);color:var(--ink);border-top:1px solid var(--line);border-radius:18px 18px 0 0;padding:18px 16px calc(24px + env(safe-area-inset-bottom))}
.xf-sheet h3{margin:0 0 4px;font-size:17px}.xf-sheet .d{color:var(--mute);font-size:13px;margin:0 0 10px}.xf-row{display:flex;justify-content:space-between;padding:9px 0;border-top:1px solid var(--line);font-size:14px}.xf-row span:last-child{color:var(--good)}`;
  document.head.appendChild(css);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const toast = t => { const b = document.getElementById('xfMsg'); if (b) b.textContent = t; };
  async function xfBuild() {
    const B = backupData(); B.v = 2;
    try { const s = typeof vcPrivGet === 'function' ? await vcPrivGet() : null; if (s && Array.isArray(s.sets) && s.sets.length) B.idb = { vocpriv: s }; } catch (e) {}
    try { const a = await vcPrivReq('readonly', st => st.get('anto')); if (a && a.w) (B.idb = B.idb || {}).anto = a; } catch (e) {}
    try { const a = await vcPrivReq('readonly', st => st.get('etym')); if (a && a.w) (B.idb = B.idb || {}).etym = a; } catch (e) {}
    return B;
  }
  async function xfOut() {
    const B = await xfBuild(), json = JSON.stringify(B), day = (typeof data !== 'undefined' && data && data.period.end) || new Date().toISOString().slice(0, 10);
    const name = `공부통계-백업-${day}.json`, file = new File([json], name, { type: 'application/json' });
    try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: name }); if (typeof markBackup === 'function') markBackup(); toast('✓ 저장했어요. "파일"에 저장하면 돼요.'); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    if (typeof markBackup === 'function') markBackup();
    toast(`✓ ${name} 파일을 내려받았어요.`);
  }
  const antoN = a => a && ((a.w && typeof a.w === 'object') || (a.more && typeof a.more === 'object')) ? Object.keys(a.w || {}).length + Object.keys(a.more || {}).length : 0;
  const cnt = (o, pre) => Object.keys(o).filter(k => pre.some(p => k.startsWith(p))).length;
  function xfAsk(B) {
    const keys = Object.keys(B.data).filter(bkKey);
    let vocN = 0; try { const st = JSON.parse(B.data['yp-voc-st'] || '{}'); vocN = Object.values(st).reduce((a, m) => a + Object.keys(m).length, 0); } catch (e) {}
    const sets = B.idb && B.idb.vocpriv && B.idb.vocpriv.sets ? B.idb.vocpriv.sets.length : 0;
    const quiz = cnt(B.data, ['gq2-', 'mq-', 'tfq-', 'tfx-', 'tfb-']), plan = keys.filter(k => /books|plan|goal|todo|tt|score/.test(k)).length;
    const rows = [['어휘 아는·모르는 기록', vocN ? `${vocN.toLocaleString()}단어` : '없음'], ['이 폰에 넣어 둔 개인 단어장', sets ? `${sets}권` : '없음'], ['교재 반의어', antoN(B.idb && B.idb.anto) ? `${antoN(B.idb.anto).toLocaleString()}단어` : '없음'], ['퀴즈·오답 기록', quiz ? '포함' : '없음'], ['할 일·교재·목표', plan ? '포함' : '없음']];
    const el = document.createElement('div'); el.id = 'xfAsk';
    el.innerHTML = `<div class="xf-shade"></div><div class="xf-sheet" role="dialog" aria-modal="true"><h3>파일을 확인했어요</h3><p class="d">${esc(String(B.at || '').slice(0, 10))} 백업 · 이 폰의 같은 기록은 파일 내용으로 바뀌어요.</p>
      ${rows.map(r => `<div class="xf-row"><span>${r[0]}</span><span>${r[1] === '없음' ? '–' : '✓ ' + r[1]}</span></div>`).join('')}
      <div class="xf-two"><button class="btn" id="xfNo">취소</button><button class="btn primary" id="xfYes">넣기</button></div></div>`;
    document.body.appendChild(el);
    el.querySelector('#xfNo').onclick = el.querySelector('.xf-shade').onclick = () => el.remove();
    el.querySelector('#xfYes').onclick = async () => {
      keys.forEach(k => localStorage.setItem(k, String(B.data[k])));
      if (sets && typeof vcPrivReq === 'function') { try { await vcPrivReq('readwrite', st => st.put(B.idb.vocpriv, 'sets')); } catch (e) { toast('개인 단어장은 저장하지 못했어요.'); } }
      if (antoN(B.idb && B.idb.anto)) { try { await vcPrivReq('readwrite', st => st.put(B.idb.anto, 'anto')); } catch (e) { toast('반의어는 저장하지 못했어요.'); } }
      if (antoN(B.idb && B.idb.etym)) { try { await vcPrivReq('readwrite', st => st.put(B.idb.etym, 'etym')); } catch (e) { toast('교재 어원은 저장하지 못했어요.'); } }
      location.reload();
    };
  }
  // .zip 이면 안의 첫 .json 을 꺼냄(압축 방식 deflate, 크기가 파일 머리에 적힌 일반 zip)
  async function xfText(file) {
    const buf = new Uint8Array(await file.arrayBuffer());
    if (!(buf[0] === 0x50 && buf[1] === 0x4b)) return new TextDecoder().decode(buf);
    const dv = new DataView(buf.buffer), method = dv.getUint16(8, true), csz = dv.getUint32(18, true), nl = dv.getUint16(26, true), xl = dv.getUint16(28, true), at = 30 + nl + xl;
    const raw = buf.slice(at, at + csz);
    if (method === 0) return new TextDecoder().decode(raw);
    const out = new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw')));
    return await out.text();
  }
  // 교재 단어 음성 {id:'MD33000 빈출어', clips:{단어(소문자): MP3 base64}} → 이 폰 IndexedDB(yp-vocpriv)에 'vo|세트|단어' 마다 따로 저장(재생할 때 한 조각씩만 읽음). 공개 저장소·백업 파일에는 넣지 않음
  const voiceN = v => v && typeof v.id === 'string' && v.clips && typeof v.clips === 'object' ? Object.keys(v.clips).length : 0;
  // 묶음에는 음성이 한 세트(voice)나 여러 세트(voices: [..])로 들어 있을 수 있음
  const voiceList = B => (Array.isArray(B.voices) ? B.voices : [B.voice]).filter(v => voiceN(v));
  async function voicePut(v) {
    const db = await vcPrivDB();
    try {
      await new Promise((res, rej) => {
        const t = db.transaction('kv', 'readwrite'), st = t.objectStore('kv');
        for (const [w, b64] of Object.entries(v.clips)) {
          const bin = atob(b64), u = new Uint8Array(bin.length);
          for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
          st.put(u.buffer, `vo|${v.id}|${w}`);
        }
        st.put({ n: voiceN(v) }, `vo|${v.id}`);
        t.oncomplete = res; t.onerror = t.onabort = () => rej(t.error);
      });
    } finally { db.close(); }
  }
  // 사진으로 이어 붙이는 묶음은 이미 넣어 둔 단어를 지우지 않고 단어별로 합침(같은 단어는 새 것으로)
  async function xfMerge(key, nu) {
    let old = null; try { old = await vcPrivReq('readonly', st => st.get(key)); } catch (e) {}
    const m = { ...(old || {}), ...nu };
    for (const f of ['w', 'm', 'pre', 'nu', 'grp', 'src', 'more']) if (old && old[f] && nu[f] && typeof nu[f] === 'object') m[f] = { ...old[f], ...nu[f] };
    await vcPrivReq('readwrite', st => st.put(m, key));
  }
  // 개인 단어장도 이미 넣어 둔 것을 지우지 않고 id 별로 합침(같은 id 는 새 것으로)
  async function xfMergeSets(nu) {
    let old = null; try { old = await vcPrivGet(); } catch (e) {}
    const ids = new Set(nu.sets.map(x => x.id)), keep = old && Array.isArray(old.sets) ? old.sets.filter(x => x && !ids.has(x.id)) : [];
    await vcPrivReq('readwrite', st => st.put({ ...nu, sets: [...keep, ...nu.sets] }, 'sets'));
  }
  // 내 교재 묶음(kind ypt-my-books): 교재 자료만 이 폰(IndexedDB)에 넣음. 다른 기록은 건드리지 않음
  function xfAskBooks(B) {
    const an = antoN(B.anto), et = antoN(B.etym), sets = B.vocab && B.vocab.sets || [], words = sets.reduce((a, s) => a + s.ch.reduce((b, c) => b + c.w.length, 0), 0), vos = voiceList(B);
    const el = document.createElement('div'); el.id = 'xfAsk';
    el.innerHTML = `<div class="xf-shade"></div><div class="xf-sheet" role="dialog" aria-modal="true"><h3>교재 묶음을 확인했어요</h3><p class="d">이 폰에만 저장돼요. 학습 기록은 그대로 두고 교재 자료만 넣어요.</p>
      ${sets.length ? `<div class="xf-row"><span>개인 단어장</span><span>✓ ${sets.length}권 · ${words.toLocaleString()}단어</span></div>` : ''}${vos.map(v => `<div class="xf-row"><span>교재 단어 음성 (${esc(v.id)})</span><span>✓ ${voiceN(v).toLocaleString()}단어</span></div>`).join('')}${an ? `<div class="xf-row"><span>교재 반의어</span><span>✓ ${an.toLocaleString()}단어</span></div>` : ''}${et ? `<div class="xf-row"><span>교재 어원·동의어</span><span>✓ ${et.toLocaleString()}단어</span></div>` : ''}
      <div class="xf-two"><button class="btn" id="xfNo">취소</button><button class="btn primary" id="xfYes">넣기</button></div></div>`;
    document.body.appendChild(el);
    el.querySelector('#xfNo').onclick = el.querySelector('.xf-shade').onclick = () => el.remove();
    el.querySelector('#xfYes').onclick = async () => {
      try { if (sets.length) await xfMergeSets(B.vocab); if (an) await xfMerge('anto', B.anto); if (et) await xfMerge('etym', B.etym); for (const v of vos) await voicePut(v); } catch (e) { toast('이 폰에 저장하지 못했어요.'); el.remove(); return; }
      location.reload();
    };
  }
  function xfIn() {
    const f = document.createElement('input'); f.type = 'file'; f.accept = '.json,.zip,application/json,application/zip';
    f.onchange = async () => {
      const file = f.files && f.files[0]; if (!file) return;
      let B; try { B = JSON.parse(await xfText(file)); } catch (e) { console.error('xf', e); B = null; }
      if (B && B.kind === 'ypt-my-books' && typeof vcPrivOK === 'function' && (vcPrivOK(B.vocab) || antoN(B.anto) || antoN(B.etym) || voiceList(B).length)) { xfAskBooks(B); return; }
      if (!B || B.app !== 'ypt-stats' || typeof B.data !== 'object') { toast('이 앱의 백업 파일이 아니에요.'); return; }
      xfAsk(B);
    };
    f.click();
  }
  const last = () => { const at = localStorage.getItem('yp-backup-at'); return at ? `마지막 내려받기 ${at.slice(5)}` : '아직 내려받은 적이 없어요'; };
  const x0 = renderHomeCard;
  renderHomeCard = function (d) {
    x0.apply(this, arguments);
    try {
      const box = document.getElementById('homeBody'), hc = document.getElementById('homeCard'); if (!box || !hc || hc.hidden) return;
      box.querySelectorAll('.hc-xfer').forEach(x => x.remove());
      box.insertAdjacentHTML('beforeend', `<div class="hc-sec hc-xfer"><div class="hc-row"><span class="hc-k">💾 내 학습 자료</span><span>${last()}</span></div>
        <div class="xf-two"><button class="btn" id="xfOut">⬇ 한 번에 내려받기</button><button class="btn" id="xfIn">⬆ 한 번에 넣기</button></div><div class="d" id="xfMsg" style="color:var(--mute);font-size:12.5px;margin-top:6px"></div></div>`);
      document.getElementById('xfOut').onclick = xfOut; document.getElementById('xfIn').onclick = xfIn;
    } catch (e) { console.error(e); }
  };
})();
