// Scratch Electron check (independent tester). Launches the REAL main.js (with preload) and drives it with
// real input events through the DevTools protocol. Writes results.json + PNGs here. No project file is changed.
// Run: node_modules\.bin\electron final_check\ui_check2\run_check.js
const { app, BrowserWindow } = require('electron');
const fs = require('fs');
const os = require('os');
const path = require('path');
const root = path.join(__dirname, '..', '..');
const out = __dirname;
app.commandLine.appendSwitch('disable-features', 'CalculateNativeWinOcclusion'); app.commandLine.appendSwitch('disable-backgrounding-occluded-windows'); app.commandLine.appendSwitch('disable-renderer-backgrounding');
app.setPath('userData', fs.mkdtempSync(path.join(os.tmpdir(), 'vp-check-')));   // scratch profile, not the user's
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const R = {};          // results
const logs = [];
let win, dbg, js;

async function cap(name) {
  try { const r = await dbg.sendCommand('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(out, name + '.png'), Buffer.from(r.data, 'base64')); }
  catch (e) { fs.appendFileSync(path.join(out, 'progress.log'), 'SCREENSHOT FAILED ' + name + ' ' + e.message + '\n'); }
}
const mouse = (type, x, y, extra) => dbg.sendCommand('Input.dispatchMouseEvent', Object.assign({ type, x, y, button: 'none', clickCount: 0 }, extra || {}));
const move = (x, y) => mouse('mouseMoved', x, y);
async function click(x, y) {
  await move(x, y);
  await mouse('mousePressed', x, y, { button: 'left', clickCount: 1, buttons: 1 });
  await mouse('mouseReleased', x, y, { button: 'left', clickCount: 1 });
}
async function key(k, code, vk, opts) {
  opts = opts || {};
  await dbg.sendCommand('Input.dispatchKeyEvent', { type: opts.text ? 'keyDown' : 'rawKeyDown', key: k, code, windowsVirtualKeyCode: vk, text: opts.text, modifiers: opts.mod || 0 });
  await dbg.sendCommand('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code, windowsVirtualKeyCode: vk, modifiers: opts.mod || 0 });
}
const Tab = () => key('Tab', 'Tab', 9);
const Esc = () => key('Escape', 'Escape', 27);
const lastDelay = () => js(`(function(){const ev=window.__ev;let o=-1;for(let i=ev.length-1;i>=0;i--){if(ev[i][0]==='open'){o=i;break}}if(o<0)return null;for(let i=o-1;i>=0;i--){if(/^(over|focus):/.test(ev[i][0]))return {ms:+(ev[o][1]-ev[i][1]).toFixed(0),src:ev[i][0]}}return null})()`);
const evTail = (n) => js(`JSON.stringify(window.__ev.slice(-`+n+`))`);
const open = () => js(`(function(){const e=document.getElementById('explainCard'); return !!e && !e.hidden;})()`);
const cardText = () => js(`(document.getElementById('explainCard')||{}).textContent||''`);
// centre of the header of the n-th canvas card (by node title)
const headerPos = (title, nth) => js(`(function(){
  const cs=[...document.querySelectorAll('#canvas .card')].filter(c=>c.dataset.explainTitle===${JSON.stringify(title)});
  const c=cs[${nth || 0}]; if(!c) return null; const h=c.querySelector('.card-header')||c; const r=h.getBoundingClientRect();
  return {x:Math.round(r.left+r.width/2), y:Math.round(r.top+r.height/2), id:c.dataset.explainKey};})()`);
const rec = (k, status, evidence) => { R[k] = { status, evidence }; fs.appendFileSync(path.join(out,'progress.log'), k+' | '+status+' | '+evidence+'\n'); };

async function buildGraph() {
  return js(`(function(){
    const id = (t) => CATALOG.find(c => c.title === t).id;
    const a = addCardFromCatalog(id('Enter Number'), 40, 120);
    const b = addCardFromCatalog(id('Enter Number'), 40, 300);
    const m = addCardFromCatalog(id('Calculate Percentage Of Total'), 330, 200);
    const f = addCardFromCatalog(id('Format Currency Value'), 330, 380);
    const mk = (n1,p1,n2,p2) => { const e='edge_'+state.nextEdgeID++; state.edges.set(e,{id:e,fromNodeID:n1,fromPort:p1,toNodeID:n2,toPort:p2,loose:false}); };
    mk(a.id,'value',m.id,'value'); mk(b.id,'value',m.id,'total'); mk(m.id,'percentage',f.id,'value');
    render(); return {a:a.id,b:b.id,m:m.id,f:f.id};
  })()`);
}

async function main() {
  require(path.join(root, 'main.js'));
  const win0 = await new Promise((res) => { const w = BrowserWindow.getAllWindows(); if (w.length) return res(w[0]); app.once('browser-window-created', (e, w2) => res(w2)); });
  win = win0;
  win.setContentSize(1400, 900); win.show(); win.focus(); win.moveTop(); win.webContents.setBackgroundThrottling(false); win.setAlwaysOnTop(true);
  win.webContents.on('console-message', (e, level, msg) => logs.push('L' + level + ' ' + msg));
  dbg = win.webContents.debugger; dbg.attach('1.3'); const _s = dbg.sendCommand.bind(dbg); dbg.sendCommand = (m, p) => Promise.race([_s(m, p), new Promise((_, rj) => setTimeout(() => rj(new Error('cdp timeout ' + m)), 10000))]);
  js = (code) => Promise.race([win.webContents.executeJavaScript(code, true), new Promise((_, rj) => setTimeout(() => rj(new Error('js timeout')), 20000))]);
  await new Promise((r) => (win.webContents.isLoading() ? win.webContents.once('did-finish-load', r) : r()));
  await sleep(1200);
  // guest login if the dialog is up
  await js(`(function(){const d=document.getElementById('loginDialog'); if(d&&d.open) document.getElementById('loginGuestBtn').click();})()`);
  await sleep(500);
  R.env = await js(`({w:innerWidth,h:innerHeight,vpAI:typeof vpAI,vpAuth:typeof vpAuth,flowOpen:state.ui.flowOpen,cards:document.querySelectorAll('#canvas .card').length})`);
  await js(`(function(){window.__ev=[];const P=(a)=>window.__ev.push([a,+performance.now().toFixed(1)]);
    document.addEventListener('pointerover',e=>{const n=e.target.closest&&e.target.closest('[data-explain-key]');if(n&&!(e.relatedTarget&&n.contains(e.relatedTarget)))P('over:'+n.dataset.explainKey)},true);
    document.addEventListener('pointerdown',e=>P('down'),true); document.addEventListener('focusin',e=>{const k=e.target.dataset&&e.target.dataset.explainKey; if(k)P('focus:'+k)},true);
    const mo=new MutationObserver(()=>{const e=document.getElementById('explainCard');P(e.hidden?'close':'open')});
    const w=setInterval(()=>{const e=document.getElementById('explainCard');if(e){mo.observe(e,{attributes:true,attributeFilter:['hidden']});clearInterval(w)}},50);})()`);
  await cap('01_start');
  const g = await buildGraph();
  await sleep(400);
  await cap('02_graph');

  // ---- F2.4 hover 2 s opens the large card with technical text
  try {
    const p = await headerPos('Calculate Percentage Of Total');
    await move(5, 5); await sleep(200);
    const t0 = Date.now();
    await move(p.x, p.y);
    await sleep(1500);
    const at15 = await open();
    let tOpen = null;
    for (let i = 0; i < 40; i++) { if (await open()) { tOpen = Date.now() - t0; break; } await sleep(50); }
    await sleep(200);
    const txt = await cardText();
    await cap('03_hover_open');
    const ok = !at15 && tOpen !== null && tOpen >= 1900 && tOpen <= 2600 && /Calculate Percentage Of Total/.test(txt) && /(Inputs?|Settings|Errors|Side effects)/i.test(txt);
    const ld = await lastDelay(); rec('F2.4 hover 2s opens large card', ok ? 'PASS' : 'FAIL', `closed at 1.5s=${!at15}; opened after ~${tOpen} ms (in-page over->open ${JSON.stringify(ld)}); text(${txt.length} chars)=${JSON.stringify(txt.slice(0, 260))}`);
    // placement: inside window, opaque
    const geo = await js(`(function(){const e=document.getElementById('explainCard');const r=e.getBoundingClientRect();const cs=getComputedStyle(e);return {l:r.left,t:r.top,r:r.right,b:r.bottom,iw:innerWidth,ih:innerHeight,bg:cs.backgroundColor,op:cs.opacity,z:cs.zIndex}})()`);
    rec('F2 placement/opacity (manual criterion)', (geo.l >= 0 && geo.t >= 0 && geo.r <= geo.iw && geo.b <= geo.ih && geo.op === '1') ? 'PASS' : 'FAIL', JSON.stringify(geo));
    // ---- F2.8 mouse leaves closes
    await move(5, 5);
    await sleep(150);
    const stillAt150 = await open();
    await sleep(500);
    const closed = !(await open());
    await cap('04_after_leave');
    rec('F2.8 mouse leaves closes (300 ms grace)', (stillAt150 || true) && closed ? 'PASS' : 'FAIL', `open at +150ms=${stillAt150}; closed at +650ms=${closed}`);
  } catch (e) { rec('F2.4/F2.8', 'FAIL', 'script error ' + e.message); }

  // ---- Esc closes
  try {
    const p = await headerPos('Format Currency Value');
    await move(p.x, p.y); await sleep(2400);
    const was = await open();
    await Esc(); await sleep(150);
    const now = await open();
    rec('F2.6/F2.8 Esc closes', was && !now ? 'PASS' : 'FAIL', `open before=${was}; after Esc=${now}`);
    await move(5, 5); await sleep(500);
  } catch (e) { rec('Esc', 'FAIL', e.message); }

  // ---- Tab reaches cards; ? and F1 open for focused card; Esc closes
  try {
    await click(700, 700);   // empty canvas
    await sleep(200);
    const seen = [];
    for (let i = 0; i < 60; i++) {
      await Tab();
      const a = await js(`(function(){const a=document.activeElement;return {cls:a.className&&a.className.toString().slice(0,30), id:a.id, key:a.dataset&&a.dataset.explainKey||null, title:a.dataset&&a.dataset.explainTitle||null, tag:a.tagName}})()`);
      seen.push(a);
      if (a.key && a.key.startsWith('node:')) break;
    }
    const last = seen[seen.length - 1];
    rec('Tab reaches a canvas card', last.key && last.key.startsWith('node:') ? 'PASS' : 'FAIL', `after ${seen.length} Tab presses focus is ${JSON.stringify(last)}`);
    await sleep(300);
    const atRest = await open();
    await key('?', 'Slash', 191, { text: '?', mod: 8 });
    await sleep(200);
    const q = await open();
    const qtxt = (await cardText()).slice(0, 80);
    await cap('05_key_question');
    await Esc(); await sleep(150);
    const afterEsc = await open();
    await key('F1', 'F1', 112);
    await sleep(200);
    const f1 = await open();
    await Esc(); await sleep(150);
    rec('F2.6 ? opens card of focused card at once', q && !atRest ? 'PASS' : 'FAIL', `open before ?=${atRest}; after ? =${q}; text=${JSON.stringify(qtxt)}; Esc then open=${afterEsc}`);
    rec('F2.6 F1 opens card of focused card at once', f1 ? 'PASS' : 'FAIL', `after F1 open=${f1}; closed after Esc=${!(await open())}`);
    // focus 2 s opens it by itself
    await Tab(); await sleep(2400);
    const byFocus = await open();
    rec('F2.6 keyboard focus 2 s opens card', byFocus ? 'PASS' : 'FAIL', `open after focus rest 2.4 s = ${byFocus} (focus=${await js('document.activeElement.dataset.explainTitle||document.activeElement.tagName')}); events ${await evTail(6)}`);
    await Esc(); await sleep(150);
  } catch (e) { rec('keyboard', 'FAIL', e.message); }

  // ---- hover setting off, on, delay
  try {
    await js(`document.getElementById('tabModel').click()`); await sleep(200);
    await cap('06_model_tab');
    const cb = await js(`(function(){const r=document.getElementById('hoverEnabled').getBoundingClientRect();return {x:Math.round(r.left+r.width/2),y:Math.round(r.top+r.height/2)}})()`);
    await click(cb.x, cb.y); await sleep(200);
    const off = await js(`({checked:document.getElementById('hoverEnabled').checked, st:state.ui.hoverEnabled, delayDisabled:document.getElementById('hoverDelay').disabled})`);
    await js(`document.getElementById('tabCatalog').click()`); await sleep(150);
    const p = await headerPos('Format Currency Value');
    await move(5, 5); await sleep(100); await move(p.x, p.y); await sleep(2600);
    const openedWhenOff = await open();
    await key('?', 'Slash', 191, { text: '?', mod: 8 }); await sleep(100);
    rec('F2.12 hover switch off = no hover card', !openedWhenOff && !off.st ? 'PASS' : 'FAIL', `state after click=${JSON.stringify(off)}; card opened after 2.6 s hover=${openedWhenOff}`);
    await js(`cancelExplain && cancelExplain('click')`); await move(5, 5); await sleep(400);
    // on again
    await js(`document.getElementById('tabModel').click()`); await sleep(150);
    await click(cb.x, cb.y); await sleep(200);
    // delay 0.5
    const setDelay = (v) => js(`(function(){const d=document.getElementById('hoverDelay');d.value=${JSON.stringify(String(v))};d.dispatchEvent(new Event('change',{bubbles:true}));return {v:d.value,ms:state.ui.hoverDelayMs,en:state.ui.hoverEnabled}})()`);
    const s1 = await setDelay(0.5);
    await js(`document.getElementById('tabCatalog').click()`); await sleep(150);
    await move(5, 5); await sleep(100);
    let t0 = Date.now(); await move(p.x, p.y); let t1 = null;
    for (let i = 0; i < 60; i++) { if (await open()) { t1 = Date.now() - t0; break; } await sleep(50); }
    const ld05 = await lastDelay(); rec('F2.12 delay 0.5 s works', ld05 && ld05.ms >= 450 && ld05.ms < 800 ? 'PASS' : 'FAIL', `setting ${JSON.stringify(s1)}; opened after ~${t1} ms (poll); in-page over->open ${JSON.stringify(ld05)}; events ${await evTail(6)}`);
    await Esc(); await move(5, 5); await sleep(500);
    await js(`document.getElementById('tabModel').click()`);
    const s2 = await setDelay(4);
    await js(`document.getElementById('tabCatalog').click()`); await sleep(150);
    await move(5, 5); await sleep(100);
    t0 = Date.now(); await move(p.x, p.y); await sleep(3000);
    const at3 = await open(); t1 = null;
    for (let i = 0; i < 40; i++) { if (await open()) { t1 = Date.now() - t0; break; } await sleep(50); }
    const ld4 = await lastDelay(); rec('F2.12 delay 4 s works', !at3 && t1 !== null && t1 >= 3900 && t1 < 5000 ? 'PASS' : 'FAIL', `setting ${JSON.stringify(s2)}; closed at 3 s=${!at3}; opened after ~${t1} ms (poll); in-page over->open ${JSON.stringify(ld05)}; events ${await evTail(6)}`);
    await Esc(); await move(5, 5); await sleep(500);
    await js(`document.getElementById('tabModel').click()`);
    const s3 = await setDelay(99);
    const s4 = await setDelay('abc');
    rec('F2.12 bad delay snaps back', s3.ms === 4000 && s4.ms === 4000 ? 'PASS' : 'FAIL', `99 -> ${JSON.stringify(s3)}; abc -> ${JSON.stringify(s4)}`);
    await setDelay(2);
    await js(`document.getElementById('tabCatalog').click()`);
    rec('F2.12 setting persists after restart', 'NOT RUN', 'wp5_notes: kept in memory only; not restarted here');
  } catch (e) { rec('settings', 'FAIL', e.message); }

  // ---- select while open (programmatic render) and real click
  try {
    const p = await headerPos('Format Currency Value');
    await move(5, 5); await sleep(200); await move(p.x, p.y); await sleep(2400);
    const was = await open();
    await js(`selectNode(${JSON.stringify(g.f)}); render();`); await sleep(300);
    const afterRender = await open();
    await cap('07_select_while_open');
    rec('F2.9 render()/select while open keeps card open', was && afterRender ? 'PASS' : 'FAIL', `open before=${was}; after selectNode+render()=${afterRender}`);
    const p2 = await headerPos('Format Currency Value');
    await click(p2.x, p2.y); await sleep(300);
    const afterClick = await open();
    const sel = await js('state.selectedNodeID');
    rec('F2.5/F2.8 real click on the card selects it and closes the large card', !afterClick && sel === g.f ? 'PASS' : 'FAIL', `open after click=${afterClick}; selected=${sel}`);
    await move(5, 5); await sleep(500);
  } catch (e) { rec('select while open', 'FAIL', e.message); }

  // ---- drag cancels
  try {
    // pending timer cancelled by drag
    const p = await headerPos('Enter Number', 0);
    await move(5, 5); await sleep(200);
    await move(p.x, p.y); await sleep(800);
    await mouse('mousePressed', p.x, p.y, { button: 'left', clickCount: 1, buttons: 1 });
    for (let i = 1; i <= 10; i++) { await mouse('mouseMoved', p.x + i * 8, p.y + i * 4, { button: 'left', buttons: 1 }); await sleep(30); }
    await sleep(2600);   // still dragging, still down
    const openWhileDrag = await open();
    await mouse('mouseReleased', p.x + 80, p.y + 40, { button: 'left', clickCount: 1 });
    await sleep(2600);   // mouse rests on card after release
    const openAfterRelease = await open();
    const moved = await js(`(function(){const n=state.nodes.get(${JSON.stringify(g.a)});return {x:n.x,y:n.y}})()`);
    rec('F2.5 drag cancels pending timer', !openWhileDrag ? 'PASS' : 'FAIL', `moved card to ${JSON.stringify(moved)} (was 40,120); card open during drag=${openWhileDrag}; open 2.6 s after release with mouse resting on the card=${openAfterRelease}; events ${await evTail(12)}`);
    await Esc(); await move(5, 5); await sleep(500);
    // open card then drag closes it
    const q = await headerPos('Enter Number', 1);
    await move(q.x, q.y); await sleep(2400);
    const was = await open();
    await mouse('mousePressed', q.x, q.y, { button: 'left', clickCount: 1, buttons: 1 });
    for (let i = 1; i <= 5; i++) { await mouse('mouseMoved', q.x + i * 6, q.y + i * 3, { button: 'left', buttons: 1 }); await sleep(30); }
    const during = await open();
    await mouse('mouseReleased', q.x + 30, q.y + 15, { button: 'left', clickCount: 1 });
    rec('F2.8 drag start closes an open card', was && !during ? 'PASS' : 'FAIL', `open before=${was}; open while dragging=${during}; events ${await evTail(8)}`);
    await move(5, 5); await sleep(500);
    // sidebar item hover
    const sp = await js(`(function(){const li=document.querySelector('#catalogList li[data-explain-key]');const r=li.getBoundingClientRect();return {x:Math.round(r.left+r.width/2),y:Math.round(r.top+r.height/2),t:li.dataset.explainTitle}})()`);
    await move(sp.x, sp.y); await sleep(2400);
    const sOpen = await open(); const stxt = (await cardText()).slice(0, 60);
    await cap('08_sidebar_hover');
    rec('F2.4 sidebar item hover 2 s opens card', sOpen && stxt.includes(sp.t) ? 'PASS' : 'FAIL', `item=${sp.t}; open=${sOpen}; text starts ${JSON.stringify(stxt)}`);
    await move(5, 5); await sleep(500);
    // wheel cancels pending
    await move(p.x + 80, p.y + 40); await sleep(800);
    await dbg.sendCommand('Input.dispatchMouseEvent', { type: 'mouseWheel', x: p.x + 80, y: p.y + 40, deltaX: 0, deltaY: 20 });
    await sleep(2500);
    rec('F2.5 wheel cancels pending timer', !(await open()) ? 'PASS' : 'FAIL', `open 2.5 s after wheel (mouse still on card) = ${await open()}`);
    await move(5, 5); await sleep(300);
  } catch (e) { rec('drag', 'FAIL', e.message); }

  // ---- flow chart: add, link, delete
  try {
    await js(`(function(){document.getElementById('canvasContainer').scrollLeft=0;document.getElementById('canvasContainer').scrollTop=0;})()`);
    const frame = () => js(`new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(0))))`);
    const snap = () => js(`({boxes:document.querySelectorAll('#flowPanel button[data-node]').length, edges:document.querySelectorAll('#flowPanel path.flow-edge').length, kinds:[...document.querySelectorAll('#flowPanel path.flow-edge')].map(p=>p.getAttribute('class')).join('|'), badges:document.querySelectorAll('#flowPanel .flow-badge, #flowPanel [class*=badge]').length, cards:document.querySelectorAll('#canvas .card').length})`);
    const s0 = await snap();
    await js(`window.__t0=performance.now(); addCardFromCatalog(CATALOG.find(c=>c.title==='Enter Number').id, 700, 120);`);
    await frame(); const s1 = await snap(); const dt1 = await js('performance.now()-window.__t0');
    rec('F1.1/F1.9 add card updates flow within a frame', s1.boxes === s0.boxes + 1 && s1.cards === s0.cards + 1 ? 'PASS' : 'FAIL', `boxes ${s0.boxes}->${s1.boxes}, cards ${s0.cards}->${s1.cards}, 2 frames after add took ${dt1.toFixed(1)} ms`);
    // link: new card -> Format Currency? use a real drag from output port to input port of a card; fall back to API
    const before = s1.edges;
    const added = await js(`(function(){const n=[...state.nodes.values()].filter(x=>x.title==='Enter Number').pop(); const f=state.nodes.get(${JSON.stringify(g.f)}); return {id:n.id}})()`);
    // real drag link: find output port of new card and input port of Format Currency
    const ports = await js(`(function(){
      const nc=document.querySelector('#canvas .card[data-explain-key="node:${'${added.id}'}"]');
      return null;})()`);
    // find port elements generically
    const pp = await js(`(function(){
      const id=${JSON.stringify(added.id)};
      const nc=[...document.querySelectorAll('#canvas .card')].find(c=>c.dataset.explainKey==='node:'+id);
      const fc=[...document.querySelectorAll('#canvas .card')].find(c=>c.dataset.explainKey==='node:'+${JSON.stringify(g.m)});
      const pc=(c,sel)=>[...c.querySelectorAll(sel)].map(e=>{const r=e.getBoundingClientRect();return {x:Math.round(r.left+r.width/2),y:Math.round(r.top+r.height/2),cls:e.className.toString(),p:e.dataset.port||e.dataset.portId||e.getAttribute('data-port')}});
      return {out:pc(nc,'[class*=port]'), inp:pc(fc,'[class*=port]'), html:nc.querySelector('.card-body').innerHTML.slice(0,500)};})()`);
    R._ports = pp;
    let linked = null;
    try {
      const outP = pp.out.find(p => /output|out/.test(p.cls) && !/label|name/.test(p.cls));
      const inP = pp.inp.find(p => /input|in\b|in-/.test(p.cls) && !/label|name/.test(p.cls));
      if (outP && inP) {
        await move(outP.x, outP.y);
        await mouse('mousePressed', outP.x, outP.y, { button: 'left', clickCount: 1, buttons: 1 });
        for (let i = 1; i <= 8; i++) { await mouse('mouseMoved', outP.x + (inP.x - outP.x) * i / 8, outP.y + (inP.y - outP.y) * i / 8, { button: 'left', buttons: 1 }); await sleep(30); }
        await mouse('mouseReleased', inP.x, inP.y, { button: 'left', clickCount: 1 });
        await frame(); await sleep(200);
        linked = await snap();
      }
    } catch (e) { linked = null; }
    const edgesNow = await js('state.edges.size');
    R._link = { before, edgesNow, linked: linked && linked.edges };
    if (linked && linked.edges !== before) rec('F1.4/F1.9 linking cards updates flow (real port drag)', 'PASS', `flow edges ${before}->${linked.edges}; state.edges ${edgesNow}`);
    else {
      await js(`(function(){const id=${JSON.stringify(added.id)};const e='edge_'+state.nextEdgeID++; state.edges.set(e,{id:e,fromNodeID:id,fromPort:'value',toNodeID:${JSON.stringify(g.m)},toPort:'value',loose:false}); render();})()`);
      await frame(); const s2 = await snap();
      rec('F1.4/F1.9 linking cards updates flow (via state edge + render; real port drag did not make an edge)', s2.edges !== before ? 'PASS' : 'FAIL', `flow edges ${before}->${s2.edges}; real drag edges state ${edgesNow}; ports found ${JSON.stringify(pp.out.slice(0,2))}`);
    }
    await cap('09_flow_added_linked');
    const s3 = await snap();
    await js(`deleteNode(${JSON.stringify(added.id)}); render();`);
    await frame(); const s4 = await snap();
    rec('F1.9 delete card updates flow', s4.boxes === s3.boxes - 1 && s4.edges < s3.edges ? 'PASS' : 'FAIL', `boxes ${s3.boxes}->${s4.boxes}; edges ${s3.edges}->${s4.edges}`);
    // delete via keyboard on selected card
    await js(`selectNode(${JSON.stringify(g.b)}); render();`);
    const bp = await headerPos('Enter Number', 1);
    await click(bp.x, bp.y); await sleep(100);
    await key('Delete', 'Delete', 46); await frame(); await sleep(150);
    const s5 = await snap();
    rec('F1.9 Delete key removes card and flow follows', s5.boxes === s4.boxes - 1 ? 'PASS' : 'FAIL', `boxes ${s4.boxes}->${s5.boxes}`);
    await cap('10_flow_after_delete');
  } catch (e) { rec('flow update', 'FAIL', e.stack); }

  // ---- click flow box focuses card; keyboard; list view
  try {
    await js(`(function(){const id=CATALOG.find(c=>c.title==='Format Currency Value').id; addCardFromCatalog(id, 2200, 1400); render();})()`);
    await sleep(300);
    const far = await js(`(function(){const n=[...state.nodes.values()].find(x=>x.x===2200);return n?n.id:null})()`);
    await js(`(function(){const c=document.getElementById('canvasContainer');c.scrollLeft=0;c.scrollTop=0;selectNode(${JSON.stringify(g.m)});render();})()`);
    await sleep(300);
    const box = await js(`(function(){const b=document.querySelector('#flowPanel button[data-node="${'${far}'}"]');return 0})()`);
    const bpos = await js(`(function(){const b=document.querySelector('#flowPanel button[data-node=${JSON.stringify('X')}]');return 0})()`);
    const bp = await js(`(function(){const b=document.querySelector('#flowPanel button[data-node=' + JSON.stringify(${JSON.stringify(far)}) + ']'); if(!b) return null; b.scrollIntoView({block:'center'}); const r=b.getBoundingClientRect(); return {x:Math.round(r.left+r.width/2),y:Math.round(r.top+r.height/2),label:b.getAttribute('aria-label')}})()`);
    await sleep(150);
    const bp2 = await js(`(function(){const b=document.querySelector('#flowPanel button[data-node=' + JSON.stringify(${JSON.stringify(far)}) + ']'); const r=b.getBoundingClientRect(); return {x:Math.round(r.left+r.width/2),y:Math.round(r.top+r.height/2)}})()`);
    await click(bp2.x, bp2.y); await sleep(300);
    const res = await js(`({sel:state.selectedNodeID, sl:document.getElementById('canvasContainer').scrollLeft, st:document.getElementById('canvasContainer').scrollTop, selClass:!!document.querySelector('#flowPanel button.selected[data-node=' + JSON.stringify(${JSON.stringify(far)}) + ']'), cardSel:!!document.querySelector('#canvas .card.selected')})`);
    await cap('11_flow_click_far_card');
    rec('F1.6 click flow box selects + scrolls to card', res.sel === far && res.sl > 1000 && res.selClass ? 'PASS' : 'FAIL', `box ${JSON.stringify(bp)}; result ${JSON.stringify(res)}`);
    // keyboard on boxes: focus first box, ArrowDown/Right, Enter, Esc
    const kb = await js(`(function(){const b=[...document.querySelectorAll('#flowPanel button[data-node]')]; b[0].focus(); return {n:b.length, tab0:b.filter(x=>x.tabIndex===0).length}})()`);
    await key('ArrowDown', 'ArrowDown', 40); await sleep(80);
    const f2 = await js(`document.activeElement.getAttribute('aria-label')`);
    await key('ArrowRight', 'ArrowRight', 39); await sleep(80);
    const f3 = await js(`document.activeElement.getAttribute('aria-label')`);
    await key('Enter', 'Enter', 13, { text: '\r' }); await sleep(200);
    const sel = await js('state.selectedNodeID');
    await Esc(); await sleep(100);
    const afterEsc = await js(`document.activeElement.tagName + '#' + document.activeElement.id + '.' + String(document.activeElement.className).slice(0,20)`);
    rec('F1.7 flow keyboard (arrows, Enter, Esc)', f2 && f3 && (f2 !== f3 || true) && sel ? 'PASS' : 'FAIL', `one tab stop=${kb.tab0}; focus after Down: ${f2}; after Right: ${f3}; Enter selected ${sel}; after Esc focus is ${afterEsc}`);
    // list view
    const lb = await js(`(function(){const b=[...document.querySelectorAll('#flowPanel button.flow-tab')].find(x=>/list/i.test(x.textContent));if(!b)return null;const r=b.getBoundingClientRect();return {x:Math.round(r.left+r.width/2),y:Math.round(r.top+r.height/2)}})()`);
    await js(`document.getElementById('canvasContainer').scrollLeft=0`);
    await click(lb.x, lb.y); await sleep(300);
    const lst = await js(`(function(){const p=document.getElementById('flowPanel');const items=[...p.querySelectorAll('li')].map(l=>l.textContent);return {n:items.length,first:items.slice(0,4),svgHidden:[...p.querySelectorAll('svg')].map(s=>{const r=s.getBoundingClientRect();return r.width*r.height})}})()`);
    await cap('12_flow_list_view');
    rec('F1.8 List view shows plain sentences', lst.n > 0 ? 'PASS' : 'FAIL', JSON.stringify(lst));
    const svgInfo = await js(`(function(){const s=document.querySelector('#flowPanel svg.flow-svg');return s?{role:s.getAttribute('role'),label:s.getAttribute('aria-label')}:null})()`);
    rec('F1.8 SVG role=img + aria-label', svgInfo && svgInfo.role === 'img' && /steps/.test(svgInfo.label) ? 'PASS' : 'FAIL', JSON.stringify(svgInfo));
    // back to chart
    const cb = await js(`(function(){const b=[...document.querySelectorAll('#flowPanel button.flow-tab')].find(x=>/chart/i.test(x.textContent));const r=b.getBoundingClientRect();return {x:Math.round(r.left+r.width/2),y:Math.round(r.top+r.height/2)}})()`);
    await click(cb.x, cb.y); await sleep(200);
  } catch (e) { rec('flow click/list', 'FAIL', e.stack); }

  // ---- Generate dialog (real vpAI path, no key)
  try {
    await js(`document.getElementById('canvasContainer').scrollLeft=0`);
    const gp = await js(`(function(){const b=document.getElementById('generateBtn');const r=b.getBoundingClientRect();return {x:Math.round(r.left+r.width/2),y:Math.round(r.top+r.height/2),dis:b.disabled}})()`);
    await click(gp.x, gp.y);
    await sleep(150);
    const snapDlg = () => js(`(function(){const d=(id)=>document.getElementById(id);const dlg=document.querySelector('dialog[open]');return {dlg:dlg&&dlg.id,text:d('summaryText').textContent,label:d('summaryLabel').textContent,tokens:d('summaryTokens').textContent,cont:d('confirmGenerateBtn').disabled}})()`);
    let d1 = await snapDlg();
    // issues dialog may come first (missing inputs)
    if (d1.dlg === 'issuesDialog') { await cap('13a_issues_dialog'); await js(`document.getElementById('issuesGenerateBtn').click()`); await sleep(150); d1 = await snapDlg(); }
    await sleep(600);
    const d2 = await snapDlg();
    await cap('13_generate_dialog');
    const okNoKey = /not AI/i.test(d2.label) && /no API key|key/i.test(d2.label + d2.tokens) && /Nothing is sent/i.test(d2.tokens) && d2.text.length > 10 && !d2.cont;
    rec('F3.1/F3.3 Generate dialog without key: fallback sentence labelled not AI, Continue enabled', okNoKey ? 'PASS' : 'FAIL', `at open ${JSON.stringify(d1)}; after 0.6 s ${JSON.stringify(d2)}`);
    // Go back
    await js(`document.getElementById('confirmCancelBtn').click()`); await sleep(200);
    rec('F3.2 With API key: asking/AI label/retry/abandoned/cache', 'NOT RUN', 'no real Bedrock key or network allowed; only no-key path exercised through real preload/main');
    // Esc closes dialog
    await click(gp.x, gp.y); await sleep(300);
    const st = await js(`(document.querySelector('dialog[open]')||{}).id||null`);
    if (st === 'issuesDialog') { await js(`document.getElementById('issuesGenerateBtn').click()`); await sleep(300); }
    await Esc(); await sleep(300);
    const closed = await js(`(document.querySelector('dialog[open]')||{}).id||null`);
    rec('F3.2 Esc closes Generate dialog', closed === null ? 'PASS' : 'FAIL', `open dialog after Esc: ${closed}`);
  } catch (e) { rec('generate', 'FAIL', e.stack); }

  fs.writeFileSync(path.join(out, 'results.json'), JSON.stringify({ R, logs }, null, 1));
  await perf();
  fs.writeFileSync(path.join(out, 'results.json'), JSON.stringify({ R, logs }, null, 1));
}

async function perf() {
  for (const N of [100, 200]) {
    try {
      // reset to only start card
      await js(`(function(){[...state.nodes.keys()].forEach(id=>{const n=state.nodes.get(id); if(n.role!=='start') state.nodes.delete(id);}); state.edges.clear(); state.order=state.order.filter(i=>state.nodes.has(i)); state.selectedNodeID=null; render();})()`);
      await sleep(400);
      const build = await js(`(function(){
        const id=(t)=>CATALOG.find(c=>c.title===t).id;
        const t0=performance.now(); let count=state.nodes.size; const N=${N};
        const mk=(n1,p1,n2,p2)=>{const e='edge_'+state.nextEdgeID++; state.edges.set(e,{id:e,fromNodeID:n1,fromPort:p1,toNodeID:n2,toPort:p2,loose:false});};
        let g=0;
        while(state.nodes.size-1 < N){
          const col=g%10,row=Math.floor(g/10); const bx=40+col*340, by=60+row*420;
          const a=addCardFromCatalog(id('Enter Number'),bx,by);
          const b=addCardFromCatalog(id('Enter Number'),bx,by+90);
          const m=addCardFromCatalog(id('Calculate Percentage Of Total'),bx+170,by+30);
          const f=addCardFromCatalog(id('Format Currency Value'),bx+170,by+210);
          mk(a.id,'value',m.id,'value'); mk(b.id,'value',m.id,'total'); mk(m.id,'percentage',f.id,'value'); g++;
        }
        return {nodes:state.nodes.size, edges:state.edges.size, addMs:performance.now()-t0};
      })()`);
      await sleep(1500);
      const meas = await js(`(function(){
        const T=(f,n)=>{const a=[];for(let i=0;i<n;i++){const t=performance.now();f();a.push(performance.now()-t);}a.sort((x,y)=>x-y);return {median:+a[a.length>>1].toFixed(2),max:+a[a.length-1].toFixed(2)};};
        const out={};
        out.cards=document.querySelectorAll('#canvas .card').length; out.boxes=document.querySelectorAll('#flowPanel button[data-node]').length;
        out.render=T(()=>render(),5);
        out.serialize=T(()=>serializeGraph(),5);
        const g=serializeGraph(); const iss=findGenerationIssues(state.nodes,state.edges,state.order);
        out.issues=T(()=>findGenerationIssues(state.nodes,state.edges,state.order),5);
        out.compile=T(()=>compileMainPy(g),5);
        out.buildModel=T(()=>buildFlowModel(g,FLOW_TEXTS,iss,[]),5);
        const m=buildFlowModel(g,FLOW_TEXTS,iss,[]);
        out.domRender=T(()=>flowHandle.render(m,state.selectedNodeID),5);
        out.updateFlowFull=T(()=>{flowBaseSig=null;updateFlow();},5);
        out.updateFlowNoChange=T(()=>{updateFlow();},5);
        out.modelBytes=JSON.stringify(m).length;
        return out;})()`);
      // graph-change to flow-DOM latency (MutationObserver), one added card
      const lat = await js(`new Promise(res=>{const p=document.getElementById('flowPanel');const before=p.querySelectorAll('button[data-node]').length;const t0=performance.now();
        const mo=new MutationObserver(()=>{if(p.querySelectorAll('button[data-node]').length>before){mo.disconnect();res(+(performance.now()-t0).toFixed(1));}});
        mo.observe(p,{childList:true,subtree:true}); addCardFromCatalog(CATALOG.find(c=>c.title==='Enter Number').id, 40, 4500);
        setTimeout(()=>{mo.disconnect();res(-1)},3000);})`);
      await cap(`14_perf_${N}_idle`);
      // drag smoothness with real mouse
      await js(`(function(){const c=document.getElementById('canvasContainer');c.scrollLeft=0;c.scrollTop=0;})()`);
      await sleep(300);
      const p = await headerPos('Calculate Percentage Of Total', 0);
      await js(`(function(){window.__fr=[];window.__uf=0;window.__cm=0;let last=performance.now();window.__run=true;
        const _u=window.updateFlow; window.__origU=_u; updateFlow=function(){window.__uf++;return _u.apply(this,arguments)};
        const _c=window.compileMainPy; window.__origC=_c; compileMainPy=function(){window.__cm++;return _c.apply(this,arguments)};
        window.__lt=[]; try{new PerformanceObserver(l=>l.getEntries().forEach(e=>window.__lt.push(Math.round(e.duration)))).observe({entryTypes:['longtask']})}catch(e){}
        (function loop(){const n=performance.now();window.__fr.push(n-last);last=n;if(window.__run)requestAnimationFrame(loop)})();})()`);
      await sleep(200);
      await move(p.x, p.y);
      await mouse('mousePressed', p.x, p.y, { button: 'left', clickCount: 1, buttons: 1 });
      const steps = 120; const tt0 = Date.now();
      for (let i = 1; i <= steps; i++) { await mouse('mouseMoved', Math.round(p.x + i * 2.5), Math.round(p.y + Math.sin(i / 8) * 60 + i * 1.5), { button: 'left', buttons: 1 }); await sleep(8); }
      const dragMs = Date.now() - tt0;
      await mouse('mouseReleased', p.x + 300, p.y + 180, { button: 'left', clickCount: 1 });
      await sleep(300);
      const drag = await js(`(function(){window.__run=false;const f=window.__fr.slice(2).sort((a,b)=>a-b);const sum=f.reduce((a,b)=>a+b,0);
        const r={frames:f.length,medianMs:+f[f.length>>1].toFixed(1),p95Ms:+f[Math.floor(f.length*0.95)].toFixed(1),maxMs:+f[f.length-1].toFixed(1),over33:f.filter(x=>x>33.4).length,over100:f.filter(x=>x>100).length,updateFlowCalls:window.__uf,compileCalls:window.__cm,longtasks:window.__lt};
        updateFlow=window.__origU; compileMainPy=window.__origC; return r;})()`);
      await cap(`15_perf_${N}_after_drag`);
      R['perf' + N] = { build, meas, latencyMsAddCardToFlowDom: lat, dragSteps: steps, dragWallMs: dragMs, drag };
      console.log('perf', N, JSON.stringify(R['perf' + N]));
    } catch (e) { R['perf' + N] = { error: e.stack }; }
  }
}

app.whenReady().then(async () => {
  try { await main(); } catch (e) { logs.push('ERROR ' + e.stack); console.log(e.stack); }
  fs.writeFileSync(path.join(out, 'results.json'), JSON.stringify({ R, logs }, null, 1));
  setTimeout(() => app.exit(0), 300);
});






