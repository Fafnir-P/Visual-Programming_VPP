// Scratch Electron run for WP5: loads prototype/index.html, builds a small graph, takes screenshots.
// Run: node_modules\.bin\electron final_check\ui_check\shot_main.js   (no project file is changed)
const { app, BrowserWindow } = require('electron');
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..', '..');
const out = __dirname;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const logs = [];

async function shoot(width, tag) {
  const win = new BrowserWindow({
    width, height: 800, show: true, useContentSize: true,
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true }
  });
  win.webContents.on('console-message', (e, level, msg) => logs.push(`[${width}] L${level} ${msg}`));
  win.webContents.debugger.attach('1.3');
  await win.loadFile(path.join(root, 'prototype', 'index.html'));
  await sleep(500);
  const js = (code) => win.webContents.executeJavaScript(code);
  const cap = async (name) => {
    const r = await win.webContents.debugger.sendCommand('Page.captureScreenshot', {format:'png'});
    fs.writeFileSync(path.join(out, `${tag}_${name}.png`), Buffer.from(r.data, 'base64'));
  };
  await cap('1_start');
  await js(`(function(){
    const id = (t) => CATALOG.find(c => c.title === t).id;
    const a = addCardFromCatalog(id('Enter Number'), 40, 200);
    const b = addCardFromCatalog(id('Enter Number'), 40, 380);
    const m = addCardFromCatalog(id('Calculate Percentage Of Total'), 330, 260);
    const f = addCardFromCatalog(id('Format Currency Value'), 330, 440);
    const mk = (n1,p1,n2,p2) => { const e='edge_'+state.nextEdgeID++; state.edges.set(e,{id:e,fromNodeID:n1,fromPort:p1,toNodeID:n2,toPort:p2,loose:false}); };
    mk(a.id,'value',m.id,'value'); mk(b.id,'value',m.id,'total'); mk(m.id,'percentage',f.id,'value');
    selectNode(f.id);
    return state.nodes.size;
  })()`);
  await sleep(600);
  await cap('2_graph');
  // hover the first Enter Number card for 2.3 s (dispatch real pointer events)
  await js(`(function(){
    const c = document.querySelector('#canvas .card[data-explain-key^="node:"]:nth-child(2)');
    c.dispatchEvent(new PointerEvent('pointerover', {bubbles:true, pointerType:'mouse'}));
    return c.dataset.explainTitle;
  })()`);
  await sleep(2400);
  logs.push('hover state ' + JSON.stringify(await js('JSON.stringify(explainHandle.controller.state || explainHandle.controller.getState && explainHandle.controller.getState())')));
  await cap('3_hover');
  const hv = await js(`(function(){const e=document.getElementById('explainCard'); return {hidden:e.hidden, text:e.textContent.slice(0,200)}})()`);
  await js(`document.getElementById('explainCard').querySelector('.ex-close').click()`);
  // Generate dialog (no key: app-written sentence)
  await js(`document.getElementById('generateBtn').click()`);
  await sleep(500);
  await cap('4_dialog');
  const dlg = await js(`({text:document.getElementById('summaryText').textContent, label:document.getElementById('summaryLabel').textContent, tokens:document.getElementById('summaryTokens').textContent, cont:document.getElementById('confirmGenerateBtn').disabled})`);
  const nodes = await js(`({cards: document.querySelectorAll('#canvas .card').length, flowBoxes: document.querySelectorAll('#flowPanel button').length, col: getComputedStyle(document.getElementById('rightColumn')).display, canvasW: document.getElementById('canvasContainer').getBoundingClientRect().width})`);
  fs.writeFileSync(path.join(out, `${tag}_info.json`), JSON.stringify({ hv, dlg, nodes }, null, 1));
  win.webContents.debugger.detach();
  win.destroy();
}

app.whenReady().then(async () => {
  try {
    const w = parseInt(process.env.SHOT_W || '1100', 10);
    await shoot(w, 'w' + w);
  } catch (e) { logs.push('ERROR ' + e.stack); }
  fs.writeFileSync(path.join(out, 'console.txt'), logs.join('\n'));
  app.quit();
});




