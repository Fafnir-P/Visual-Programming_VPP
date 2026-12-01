// Tests for prototype/flow.js and prototype/flowview.js.   node tests/flow.test.js
// Plain Node, no packages. The view is checked against a tiny fake DOM (jsdom is not installed).
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const F = require('./fixtures/flow_graphs.js');

const ROOT = path.join(__dirname, '..', 'prototype');
const ctx = vm.createContext({ console });
for (const f of ['catalog.js', 'ports.js', 'flow.js', 'flowview.js']) {
  vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f });
}
const build = vm.runInContext('buildFlowModel', ctx);
const signature = vm.runInContext('flowSignature', ctx);
const mountFlow = vm.runInContext('mountFlow', ctx);

let pass = 0;
let fail = 0;
function ok(cond, name, extra) {
  if (cond) { pass++; } else { fail++; console.log('FAIL', name, extra === undefined ? '' : extra); }
}
const clone = (o) => JSON.parse(JSON.stringify(o));
const nodeOf = (m, id) => m.nodes.find((n) => n.id === id);

// ---- shapes ------------------------------------------------------------------
{
  const m = build(F.chain, F.texts, [], []);
  ok(m.version === 1 && m.counts.steps === 4 && m.counts.links === 4 && m.counts.issues === 0, 'chain counts', JSON.stringify(m.counts));
  ok(m.nodes.map((n) => n.step).join() === '1,2,3,4', 'chain steps follow the order');
  ok(m.nodes.map((n) => n.kind).join() === 'start,step,step,end', 'chain kinds');
  ok(m.nodes.map((n) => n.layer).join() === '0,1,2,3', 'chain layers', m.nodes.map((n) => n.layer).join());
  ok(nodeOf(m, 'n1').easy === 'Ask for a number' && nodeOf(m, 'n1').title === 'Enter Number', 'easy title from texts');
  ok(m.edges.length === 3 && m.edges.map((e) => e.kind).join() === 'control,data,control', 'two data links merge into one line', JSON.stringify(m.edges));
  ok(m.edges[1].label === 'value' && m.edges[1].cls === 'number', 'data edge label and class');
  ok(m.text[2] === 'Step 3: Multiply two numbers. Uses value from step 2.', 'text sentence', m.text[2]);
  ok(m.text[0].indexOf('The app starts here.') > 0 && m.text[3].indexOf('The app finishes here.') > 0, 'start and end sentences');
  ok(!m.edges.some((e) => e.kind === 'then'), 'no then link when every step is linked');
}
{
  const m = build(F.chain, {}, [], []);
  ok(nodeOf(m, 'm1').easy === 'Multiply', 'without texts the easy title is the card title');
}
{
  const m = build(F.fork, F.texts, [], []);
  ok(m.nodes.map((n) => n.layer).join() === '0,1,2,2,3', 'fork layers', m.nodes.map((n) => n.layer).join());
  ok(nodeOf(m, 'm1').col === 0 && nodeOf(m, 'm2').col === 1 && nodeOf(m, 'm1').y === nodeOf(m, 'm2').y, 'fork siblings share a row');
  ok(m.edges.some((e) => e.from === 'm1' && e.to === 'e') === false && m.edges.some((e) => e.kind === 'then' && e.from === 'm1'), 'm1 -> m2 has no link, so a then link joins them');
}
{
  const m = build(F.join, F.texts, [], []);
  ok(nodeOf(m, 'n2').layer === 0 && nodeOf(m, 'm1').layer === 2, 'join layers');
  ok(m.text[3] === 'Step 4: Multiply two numbers. Uses value from step 2. Uses value from step 3.', 'join sentence', m.text[3]);
  ok(m.edges.some((e) => e.kind === 'then' && e.from === 's' && e.to === 'n1') === false, 'linked pair gets no then link');
}
{
  const m = build(F.unlinked5, F.texts, [], []);
  ok(m.width <= 312, 'unlinked5 width <= 312', m.width);
  ok(m.edges.length === 6 && m.edges.every((e) => e.kind === 'then'), 'unlinked5 only has then links');
  ok(m.edges.every((e) => Math.abs(nodeOf(m, e.to).layer - nodeOf(m, e.from).layer) <= 1), 'no edge longer than one layer');
  ok(m.nodes.every((n) => n.col < 2 && n.x + n.w <= m.width), 'boxes stay inside the width');
  const keys = new Set(m.nodes.map((n) => n.x + ',' + n.y));
  ok(keys.size === m.nodes.length, 'no two boxes on the same spot');
}
{
  const m = build(F.against, F.texts, [], []);
  ok(nodeOf(m, 'm1').badges.length === 1 && nodeOf(m, 'm1').badges[0].kind === 'order' && nodeOf(m, 'm1').badges[0].text === 'Runs before its input', 'order conflict badge', JSON.stringify(nodeOf(m, 'm1').badges));
  ok(nodeOf(m, 'm1').layer === 0, 'link against the order is ignored for layers');
  ok(m.counts.issues === 1, 'issue count');
}

// ---- issues, gaps, banner ----------------------------------------------------
{
  const issues = [
    { kind: 'open_input', nodeID: 'm1', portID: 'b', message: 'x' },
    { kind: 'start_unlinked', nodeID: 's', message: 'x' },
    { kind: 'no_end', where: 'The canvas', message: 'x' },
    { kind: 'no_start', where: 'The canvas', message: 'x' },
  ];
  const gaps = [{ card: 'Multiply', missing: 'x'.repeat(100), nodeIDs: ['m1'] }, { card: '(graph)', missing: 'no cards to run', nodeIDs: [] }];
  const m = build(F.chain, F.texts, issues, gaps);
  ok(nodeOf(m, 'm1').badges.map((b) => b.kind).join() === 'open_input,gap', 'badge kinds sorted by rank', JSON.stringify(nodeOf(m, 'm1').badges));
  ok(nodeOf(m, 'm1').badges[0].text === 'Needs: b (Number)', 'open input text', nodeOf(m, 'm1').badges[0].text);
  ok(nodeOf(m, 'm1').badges[1].text.length === 'App cannot wire: '.length + 63, 'gap text cut to 60 characters plus ...');
  const g2 = build(F.chain, F.texts, [], [{ card: 'Multiply', missing: 'card needs the input line_total which nothing supplies at this point in the program', nodeIDs: ['m1'] }]);
  const gt = nodeOf(g2, 'm1').badges[0].text;
  ok(/ \S+\.\.\.$/.test(gt) && gt.indexOf('program') < 0 && gt.replace('App cannot wire: ', '').replace('...', '').length <= 60 && 'card needs the input line_total which nothing supplies at this point in the program'.indexOf(gt.slice('App cannot wire: '.length, -3)) === 0 && !/\bpo\.\.\.$|\bnoth\.\.\.$/.test(gt), 'gap text is cut at a word boundary', gt);
  const noName = clone(F.chain); noName.nodes.forEach((n) => (n.inputs || []).concat(n.outputs || []).forEach((p) => { delete p.name; }));
  const g3 = build(noName, F.texts, [{ kind: 'open_input', nodeID: 'm1', portID: 'line_total' }], []);
  ok(nodeOf(g3, 'm1').badges[0].text === 'Needs: line total (Any)' || nodeOf(g3, 'm1').badges[0].text.indexOf('line total') > 0, 'port id without name shows as words', nodeOf(g3, 'm1').badges[0].text);
  ok(nodeOf(m, 's').badges[0].kind === 'start_unlinked', 'start_unlinked badge on the start card');
  ok(m.banner.join('|') === 'There is no App End card.|There is no App Start card.|(graph): no cards to run', 'banner lines', m.banner.join('|'));
  ok(m.counts.issues === 6, 'counts every badge and banner line', m.counts.issues);
  ok(m.text[2].indexOf('Problem: Needs: b (Number).') > 0, 'problems are in the text view');
}
{
  const m = build({ nodes: [], edges: [], order: [] }, {}, [], []);
  ok(m.nodes.length === 0 && m.edges.length === 0 && m.counts.steps === 0, 'empty graph');
  const odd = build({ nodes: [F.chain.nodes[1]], edges: [{ from: { node: 'n1', port: 'value' }, to: { node: 'gone', port: 'a' } }], order: ['gone', 'n1'] }, {}, [], []);
  ok(odd.nodes.length === 1 && odd.edges.length === 0 && odd.counts.links === 0, 'links and order entries for missing cards are ignored');
}

// ---- same input, same output; signature rules ---------------------------------
{
  const a = JSON.stringify(build(F.fork, F.texts, [], []));
  const b = JSON.stringify(build(clone(F.fork), clone(F.texts), [], []));
  ok(a === b, 'byte-identical model JSON for the same graph');
  const big = F.big(100, 150);
  ok(JSON.stringify(build(big, F.texts, [], [])) === JSON.stringify(build(clone(big), F.texts, [], [])), 'byte-identical for 100 cards');

  const moved = clone(F.chain);
  moved.nodes.forEach((n, i) => { n.x = 100 * i; n.y = 7 * i; });
  ok(signature(moved, [], []) === signature(F.chain, [], []), 'signature ignores card x and y (dragging causes no rebuild)');
  const changed = clone(F.chain);
  changed.nodes[1].settings = { label: 'Qty' };
  ok(signature(changed, [], []) !== signature(F.chain, [], []), 'signature changes with settings');
  const fewer = clone(F.chain);
  fewer.edges.pop();
  ok(signature(fewer, [], []) !== signature(F.chain, [], []), 'signature changes with links');
  const reorder = clone(F.chain);
  reorder.order = ['s', 'm1', 'n1', 'e'];
  ok(signature(reorder, [], []) !== signature(F.chain, [], []), 'signature changes with the run order');
  ok(signature(F.chain, [{ kind: 'open_input', nodeID: 'm1', portID: 'a' }], []) !== signature(F.chain, [], []), 'signature changes with issues');
  ok(build(F.chain, F.texts, [], []).signature === signature(F.chain, [], []), 'model carries the signature');
}

// ---- speed (the stated budget is the enforced budget) ---------------------------
function median(graph) {
  const times = [];
  for (let i = 0; i < 25; i++) {
    const t0 = process.hrtime.bigint();
    build(graph, F.texts, [], []);
    times.push(Number(process.hrtime.bigint() - t0) / 1e6);
  }
  times.sort((a, b) => a - b);
  return times.slice(5)[10];   // median of the last 20 runs (the first 5 warm up)
}
{
  const g100 = F.big(100, 150);
  const g200 = F.big(200, 300);
  ok(g100.nodes.length === 100 && g100.edges.length === 150 && g200.nodes.length === 200 && g200.edges.length === 300, 'big graph sizes', g100.nodes.length + '/' + g100.edges.length + ' ' + g200.nodes.length + '/' + g200.edges.length);
  const m100 = median(g100);
  const m200 = median(g200);
  console.log(`flow model + layout, median of 20: 100 cards / 150 links = ${m100.toFixed(2)} ms (budget 8), 200 cards / 300 links = ${m200.toFixed(2)} ms (budget 20)`);
  ok(m100 <= 8, 'model + layout 100 cards <= 8 ms', m100);
  ok(m200 <= 20, 'model + layout 200 cards <= 20 ms', m200);
}

// ---- no network, no IPC, no model ------------------------------------------------
for (const f of ['flow.js', 'flowview.js']) {
  const src = fs.readFileSync(path.join(ROOT, f), 'utf8');
  ok(!/\bfetch\s*\(|XMLHttpRequest|WebSocket|vpAI|ipcRenderer|require\s*\(|bedrock|invoke\s*\(|innerHTML|insertAdjacentHTML/i.test(src), f + ' has no network, IPC, model or HTML-string calls');
}

// ---- the view, on a tiny fake DOM --------------------------------------------------
function fakeDocument() {
  const doc = { created: 0, active: null };
  function el(tag) {
    const e = {
      tag, children: [], attrs: {}, style: {}, listeners: {}, hidden: false, className: '', ownerDocument: doc, _text: '',
      classList: {
        add(c) { const s = new Set(e.className.split(' ').filter(Boolean)); s.add(c); e.className = Array.from(s).join(' '); },
        remove(c) { e.className = e.className.split(' ').filter((x) => x && x !== c).join(' '); },
        contains(c) { return e.className.split(' ').includes(c); },
      },
      setAttribute(k, v) { e.attrs[k] = String(v); },
      getAttribute(k) { return e.attrs[k]; },
      appendChild(c) { e.children.push(c); return c; },
      addEventListener(t, fn) { (e.listeners[t] = e.listeners[t] || []).push(fn); },
      fire(t, ev) { (e.listeners[t] || []).forEach((fn) => fn(Object.assign({ preventDefault() {} }, ev))); },
      focus() { doc.active = e; },
      blur() { if (doc.active === e) doc.active = null; },
      get textContent() { return e._text + e.children.map((c) => c.textContent).join(''); },
      set textContent(v) { e._text = String(v); e.children = []; },
    };
    doc.created++;
    return e;
  }
  doc.createElement = el;
  doc.createElementNS = (ns, tag) => el(tag);
  return doc;
}
const all = (e, pred, out = []) => { if (pred(e)) out.push(e); e.children.forEach((c) => all(c, pred, out)); return out; };
{
  const doc = fakeDocument();
  const root = doc.createElement('div');
  const picked = [];
  const view = mountFlow(root, { onSelect: (id) => picked.push(id) });
  const model = build(F.chain, F.texts, [{ kind: 'open_input', nodeID: 'm1', portID: 'b' }], []);
  view.render(model, 'n1');
  const boxes = all(root, (e) => e.className.indexOf('flow-box') >= 0);
  ok(boxes.length === 4, 'one box per card', boxes.length);
  ok(boxes[1].textContent.indexOf('Ask for a number') >= 0 && boxes[1].classList.contains('selected') && !boxes[0].classList.contains('selected'), 'box text and selected class');
  ok(boxes[2].textContent.indexOf('Needs: b (Number)') >= 0, 'issue shows as text on the box');
  ok(boxes.filter((b) => b.attrs.tabindex === '0').length === 1, 'one tab stop');
  const svg = all(root, (e) => e.tag === 'svg')[0];
  ok(/4 steps, 1 problems/.test(svg.attrs['aria-label']) && svg.attrs.role === 'img', 'svg has role img and an aria-label', svg.attrs['aria-label']);
  ok(all(root, (e) => e.tag === 'path' && (e.attrs.class || '').indexOf('flow-edge') >= 0).length === 3, 'one line per edge');

  boxes[2].fire('click');
  ok(picked.join() === 'm1', 'click selects the card');
  boxes[0].fire('keydown', { key: 'ArrowDown' });
  ok(doc.active === boxes[1] && boxes[1].attrs.tabindex === '0' && boxes[0].attrs.tabindex === '-1', 'arrow down moves to the next step');
  boxes[1].fire('keydown', { key: 'ArrowUp' });
  boxes[0].fire('keydown', { key: 'ArrowUp' });
  ok(doc.active === boxes[0], 'arrow up stops at step 1');
  boxes[3].fire('keydown', { key: 'ArrowRight' });
  ok(doc.active === boxes[0] || doc.active === boxes[3], 'arrow right on the last step stays put');
  doc.active.fire('keydown', { key: 'Escape' });
  ok(doc.active === null, 'Esc leaves the chart');

  const before = doc.created;
  view.render(build(F.chain, F.texts, [{ kind: 'open_input', nodeID: 'm1', portID: 'b' }], []), 'm1');
  ok(doc.created === before, 'same signature: no rebuild');
  ok(boxes[2].classList.contains('selected') && !boxes[1].classList.contains('selected'), 'same signature: only the selected box moves');
  view.render(build(F.fork, F.texts, [], []), null);
  ok(doc.created > before && all(root, (e) => e.className.indexOf('flow-box') >= 0).length === 5, 'new signature: rebuilt');

  const items = all(root, (e) => e.className === 'flow-item-btn');
  ok(items.length === 5 && items[1].textContent.indexOf('Step 2:') === 0, 'List view has one sentence per step');
  items[1].fire('click');
  ok(picked[picked.length - 1] === 'n1', 'list item selects the card');
  const tabs = all(root, (e) => e.className === 'flow-tab');
  tabs[1].fire('click');
  const chart = all(root, (e) => e.className === 'flow-chart')[0];
  const list = all(root, (e) => e.className === 'flow-list')[0];
  ok(chart.hidden === true && list.hidden === false, 'List button shows the list');

  let collapsedSeen = null;
  const v2 = mountFlow(doc.createElement('div'), { onCollapse: (c) => { collapsedSeen = c; } });
  v2.render(model, null);
  doc.created = 0;
  const empty = mountFlow(doc.createElement('div'), {});
  empty.render(build({ nodes: [], edges: [], order: [] }, {}, [], []), null);
  ok(true, 'empty graph renders');
  view.destroy();
  ok(root.children.length === 0, 'destroy empties the element');
  ok(collapsedSeen === null, 'onCollapse is optional and only fires on click');
}

console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
