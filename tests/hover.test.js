// Tests for prototype/explainview.js (WP3).   node tests/hover.test.js
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { EXPLAIN_FIXTURE, getExplainFixture } = require('./fixtures/explain_fixture.js');

const src = fs.readFileSync(path.join(__dirname, '..', 'prototype', 'explainview.js'), 'utf8');
const ctx = vm.createContext({ console });
vm.runInContext(src, ctx, { filename: 'explainview.js' });
const { createHoverController, placeExplainCard, explainSections, mountExplain } = ctx;

let pass = 0;
let fail = 0;
function ok(cond, name, extra) {
  if (cond) pass++; else { fail++; console.log('FAIL', name, extra === undefined ? '' : JSON.stringify(extra)); }
}

// ---- fake clock -------------------------------------------------------------
function clock() {
  let t = 0; let id = 0; const timers = new Map();
  return {
    setTimer(fn, ms) { id++; timers.set(id, { at: t + ms, fn }); return id; },
    clearTimer(i) { timers.delete(i); },
    advance(ms) {
      const end = t + ms;
      for (;;) {
        let next = null;
        for (const [i, v] of timers) if (v.at <= end && (!next || v.at < next[1].at)) next = [i, v];
        if (!next) break;
        timers.delete(next[0]); t = next[1].at; next[1].fn();
      }
      t = end;
    },
    count() { return timers.size; }
  };
}
function make(extra) {
  const c = clock(); const log = [];
  const h = createHoverController(Object.assign({
    delay: 2000, setTimer: c.setTimer, clearTimer: c.clearTimer,
    onOpen: (k, r, info) => log.push(['open', k, info]), onClose: (k, why) => log.push(['close', k, why])
  }, extra || {}));
  return { c, log, h };
}
const opens = (log) => log.filter((e) => e[0] === 'open').length;

// ---- timing ---------------------------------------------------------------------
{
  const { c, log, h } = make();
  h.enter('cat:1', { left: 0 });
  c.advance(1999);
  ok(opens(log) === 0, 'not open at 1999 ms');
  c.advance(1);
  ok(opens(log) === 1 && log[0][1] === 'cat:1' && h.isOpen(), 'opens at exactly 2000 ms');
}
for (const reason of ['pointerdown', 'dragstart', 'wheel', 'scroll', 'key', 'blur', 'dialog']) {
  const { c, log, h } = make();
  h.enter('node:a'); c.advance(1500); h.cancel(reason); c.advance(5000);
  ok(opens(log) === 0 && c.count() === 0, 'cancel ' + reason + ' stops the timer');
}
{
  const { c, log, h } = make();
  h.enter('node:a'); c.advance(1000); h.leave('node:a'); c.advance(5000);
  ok(opens(log) === 0, 'leave before 2000 ms never opens');
}
{
  const { c, log, h } = make();
  h.enter('node:a'); c.advance(1500); h.key('x'); c.advance(1000);
  ok(opens(log) === 0, 'any other key press cancels the pending open');
}
{ // repeated enter on same key does not restart the timer; another key does
  const { c, log, h } = make();
  h.enter('node:a'); c.advance(1500); h.enter('node:a'); c.advance(500);
  ok(opens(log) === 1, 'repeat enter of same key keeps the original timer');
  const m = make();
  m.h.enter('node:a'); m.c.advance(1500); m.h.enter('node:b'); m.c.advance(1500);
  ok(opens(m.log) === 0, 'switching key restarts the timer');
  m.c.advance(500);
  ok(opens(m.log) === 1 && m.log[0][1] === 'node:b', 'new key opens 2000 ms after the switch');
}
{ // focus
  const { c, log, h } = make();
  h.focus('cat:7'); c.advance(1999); ok(opens(log) === 0, 'focus: not at 1999');
  c.advance(1); ok(opens(log) === 1, 'focus 2000 ms opens');
  h.blur('cat:7'); ok(!h.isOpen(), 'blur closes a focus-opened card');
}
{ // ? and F1 open at once
  const { log, h } = make();
  h.enter('node:a', { left: 1 });
  ok(h.key('?') === true && opens(log) === 1, '? opens at once on the hovered card');
  const m = make();
  m.h.focus('cat:2');
  ok(m.h.key('F1') === true && opens(m.log) === 1, 'F1 opens at once on the focused card');
  const n = make();
  ok(n.h.key('?') === false && opens(n.log) === 0, '? with no known card does nothing');
  const p = make();
  ok(p.h.key('?', 'node:z') === true && p.log[0][1] === 'node:z', '? with explicit key');
}
// ---- Esc, grace -----------------------------------------------------------------
{
  const { c, log, h } = make();
  h.enter('node:a'); c.advance(2000);
  ok(h.key('Escape') === true && !h.isOpen() && log[1][2] === 'escape', 'Esc closes and reports handled');
  ok(h.key('Escape') === false, 'Esc when closed is not handled');
}
{
  const { c, h, log } = make();
  h.enter('node:a'); c.advance(2000); h.leave('node:a');
  c.advance(299); ok(h.isOpen(), 'grace: open at 299 ms after leave');
  c.advance(1); ok(!h.isOpen() && log[1][2] === 'leave', 'grace: closes at 300 ms');
  const m = make();
  m.h.enter('node:a'); m.c.advance(2000); m.h.leave('node:a'); m.c.advance(100); m.h.enterCard(); m.c.advance(1000);
  ok(m.h.isOpen(), 'moving onto the card keeps it open');
  m.h.leaveCard(); m.c.advance(300);
  ok(!m.h.isOpen(), 'leaving the card closes after grace');
  const k = make();
  k.h.enter('node:a'); k.c.advance(2000); k.h.leave('node:a'); k.c.advance(200); k.h.enter('node:a'); k.c.advance(1000);
  ok(k.h.isOpen(), 're-entering the source inside grace keeps it open');
}
{ // closing reasons
  for (const reason of ['pointerdown', 'dragstart', 'dialog']) {
    const { c, h } = make();
    h.enter('node:a'); c.advance(2000); h.cancel(reason);
    ok(!h.isOpen(), 'open card closes on ' + reason);
  }
  const { c, h } = make();
  h.enter('node:a'); c.advance(2000); h.cancel('wheel');
  ok(h.isOpen(), 'wheel does not close an open card');
}
// ---- long press, rebuild, settings --------------------------------------------
{
  const { c, log, h } = make();
  h.press('node:a'); c.advance(699); ok(opens(log) === 0, 'long press: not at 699');
  c.advance(1); ok(opens(log) === 1, 'long press 700 ms opens');
  const m = make();
  m.h.press('node:a'); m.c.advance(300); m.h.release('node:a'); m.c.advance(1000);
  ok(opens(m.log) === 0, 'releasing early cancels the long press');
}
{ // key survives a rebuild: same key, new element/rect
  const { c, log, h } = make();
  h.enter('node:5', { left: 1 }); c.advance(1000);
  h.leave('node:5'); h.enter('node:5', { left: 99 }); // render() replaced the element
  c.advance(2000);
  ok(opens(log) === 1 && log[0][1] === 'node:5', 'same key after a rebuild still opens once');
  h.enter('node:5', { left: 3 }); // open card, pointer over the new element
  c.advance(5000);
  ok(h.isOpen() && opens(log) === 1, 'an open card stays open and is not re-opened after a rebuild');
}
{ // source removed before the timer fires
  let alive = true;
  const { c, log, h } = make({ exists: () => alive });
  h.enter('node:a'); alive = false; c.advance(2000);
  ok(opens(log) === 0, 'timer re-checks that the source exists');
}
{ // delay is a setting; 0 disables
  let d = 500;
  const { c, log, h } = make({ delay: () => d });
  h.enter('node:a'); c.advance(500); ok(opens(log) === 1, 'delay from a setting (500 ms)');
  h.closeNow(); d = 0;
  h.enter('node:b'); c.advance(10000); ok(opens(log) === 1 && c.count() === 0, 'delay 0 disables hover');
  ok(h.key('?', 'node:b') === true, '? still works when hover delay is off');
  const m = make({ reducedMotion: () => true });
  m.h.enter('node:a'); m.c.advance(2000);
  ok(m.log[0][2].reducedMotion === true, 'reduced-motion flag is passed to onOpen');
}
{ const { c, log, h } = make(); h.enter('node:a'); c.advance(2000); h.destroy(); ok(!h.isOpen() && log[1][2] === 'destroy', 'destroy closes'); }
{ // per-event cost
  const { c, h } = make();
  const t0 = process.hrtime.bigint();
  for (let i = 0; i < 1000; i++) { h.enter('node:' + (i % 7), { left: i }); h.leave('node:' + (i % 7)); }
  const per = Number(process.hrtime.bigint() - t0) / 1e6 / 2000;
  ok(per <= 1, 'handler cost per event <= 1 ms', per);
  c.advance(10);
}

// ---- placement -------------------------------------------------------------------
const canvas = { left: 320, top: 50, width: 800, height: 700 };
const card = { width: 520, height: 300 };
const noOverlap = (a, b) => a.left + a.width <= b.left || b.left + b.width <= a.left || a.top + a.height <= b.top || b.top + b.height <= a.top;
{
  const sidebar = { left: 0, top: 200, width: 300, height: 40 };
  const p = placeExplainCard(sidebar, canvas, card, { viewportHeight: 800 });
  ok(p.side === 'right' && p.left >= 720 && p.left + p.width <= 1120 - 1, 'sidebar source: card in right half of canvas', p);
  const left = { left: 400, top: 100, width: 150, height: 90 };
  const q = placeExplainCard(left, canvas, card, { viewportHeight: 800 });
  ok(q.side === 'right' && noOverlap(q, left), 'left-half canvas card: card on the right, no overlap', q);
  const right = { left: 900, top: 120, width: 150, height: 90 };
  const r = placeExplainCard(right, canvas, card, { viewportHeight: 800 });
  ok(r.side === 'left' && noOverlap(r, right) && r.left >= canvas.left, 'right-half source: card on the left, no overlap', r);
  const low = { left: 400, top: 700, width: 150, height: 90 };
  const s = placeExplainCard(low, canvas, { width: 520, height: 600 }, { viewportHeight: 800 });
  ok(s.top + s.height <= 800 && s.top >= 0, 'top is clamped into the viewport', s);
  ok(s.height <= 560, 'height capped at 70% of viewport', s);
  const wide = placeExplainCard(sidebar, canvas, { width: 900, height: 100 }, { viewportHeight: 800 });
  ok(wide.width <= 520, 'width capped at 520', wide);
  const a = placeExplainCard(left, canvas, card, { viewportHeight: 800 });
  ok(JSON.stringify(a) === JSON.stringify(q), 'placement is deterministic');
}

// ---- content ---------------------------------------------------------------------
{
  const titles = Object.keys(EXPLAIN_FIXTURE);
  ok(titles.length === 5, 'fixture has 5 cards');
  const t0 = process.hrtime.bigint();
  for (let i = 0; i < 200; i++) explainSections(getExplainFixture('Multiply'));
  const per = Number(process.hrtime.bigint() - t0) / 1e6 / 200;
  ok(per <= 5, 'content build <= 5 ms', per);
  const m = explainSections(getExplainFixture('Multiply'));
  const names = m.sections.map((s) => s.name);
  ok(m.heading === 'Multiply' && names.includes('Inputs') && names.includes('Outputs') && names.includes('Can go wrong'), 'Multiply sections', names);
  ok(!names.includes('Settings'), 'empty Settings section is hidden');
  const f = explainSections(getExplainFixture('Format Currency Value'));
  ok(f.sub.includes('Show as money') && f.sub.includes('Backend Processing / Formatting'), 'sub line has easy name and category/group', f.sub);
  const e = explainSections(getExplainFixture('Enter Number'));
  const st = e.sections.find((s) => s.name === 'Settings').lines.map((l) => l.text);
  ok(st[0] === 'name (default qty), required' && st[1] === 'default (default 1)', 'settings lines', st);
  const inp = m.sections.find((s) => s.name === 'Inputs').lines[0];
  ok(inp.text === 'a: Number, blue' && inp.colour === 'blue', 'port line', inp);
  const out = explainSections(getExplainFixture('App Start')).sections.find((s) => s.name === 'Outputs').lines[0].text;
  ok(out === 'event: Event, orange, optional, several links', 'optional and several flags shown', out);
  ok(explainSections(null) === null, 'null view gives null');
  ok(explainSections({ title: 'X' }).sections.length === 0, 'minimal view has no sections');
}

// ---- source rules ----------------------------------------------------------------
ok(!/\b(fetch|XMLHttpRequest|vpAI|ipcRenderer|localStorage|sessionStorage)\b/.test(src), 'no network, IPC or storage in explainview.js');
ok(!/innerHTML|insertAdjacentHTML|document\.write/.test(src), 'no HTML string injection in explainview.js');

// ---- DOM smoke test with a tiny fake DOM -------------------------------------------
class El {
  constructor(tag) {
    this.tagName = tag.toUpperCase(); this.children = []; this.attrs = {}; this.listeners = {}; this.hidden = false;
    this.style = {}; this._text = ''; this.parentNode = null; this.id = ''; this.className = '';
    const set = new Set();
    this.classList = { add: (c) => set.add(c), remove: (c) => set.delete(c), contains: (c) => set.has(c), toggle: (c, on) => (on ? set.add(c) : set.delete(c)) };
    this.rect = { left: 0, top: 0, width: 100, height: 40 };
  }
  set textContent(v) { this._text = v; this.children = []; }
  get textContent() { return this._text; }
  appendChild(c) { c.parentNode = this; this.children.push(c); return c; }
  removeChild(c) { this.children = this.children.filter((x) => x !== c); c.parentNode = null; }
  setAttribute(k, v) { this.attrs[k] = v; }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  removeAttribute(k) { delete this.attrs[k]; }
  addEventListener(t, f) { (this.listeners[t] = this.listeners[t] || []).push(f); }
  removeEventListener(t, f) { this.listeners[t] = (this.listeners[t] || []).filter((x) => x !== f); }
  fire(t, ev) { (this.listeners[t] || []).slice().forEach((f) => f(ev)); }
  contains(n) { if (n === this) return true; return this.children.some((c) => c.contains(n)); }
  all() { return this.children.reduce((a, c) => a.concat([c], c.all()), []); }
  querySelectorAll() { return this.all().filter((n) => 'data-explain-key' in n.attrs); }
  closest() { let n = this; while (n) { if ('data-explain-key' in n.attrs) return n; n = n.parentNode; } return null; }
  getBoundingClientRect() { return this.rect; }
  get offsetWidth() { return 520; }
  get scrollHeight() { return 300; }
}
{
  const doc = new El('doc'); doc.createElement = (t) => new El(t);
  const rootEl = new El('div'); rootEl.rect = { left: 320, top: 50, width: 800, height: 700 };
  const list = new El('ul'); rootEl.appendChild(list);
  const makeItem = (key, title) => { const li = new El('li'); li.setAttribute('data-explain-key', key); li.setAttribute('data-explain-title', title); li.rect = { left: 400, top: 100, width: 150, height: 90 }; return li; };
  const c = clock();
  let settings = { hoverDelayMs: 2000 };
  const m = mountExplain(rootEl, {
    document: doc, window: { innerHeight: 800, addEventListener() {}, removeEventListener() {} },
    getExplain: getExplainFixture, getSettings: () => settings, setTimer: c.setTimer, clearTimer: c.clearTimer
  });
  m.wire([list]);
  let item = makeItem('node:1', 'Multiply'); list.appendChild(item);
  const card = m.element;
  ok(card.id === 'explainCard' && card.hidden === true && card.getAttribute('role') === 'region' && card.getAttribute('aria-labelledby') === 'explainTitle', 'card element created hidden with ARIA');
  doc.fire('keydown', { key: 'a', target: item, preventDefault() {} });
  list.fire('pointerover', { target: item, relatedTarget: null });
  c.advance(1999); ok(card.hidden === true, 'DOM: hidden at 1999 ms');
  c.advance(1);
  ok(card.hidden === false && card.classList.contains('open') && item.getAttribute('aria-describedby') === 'explainCard', 'DOM: opens at 2000 ms, source gets aria-describedby');
  ok(card.children.some((n) => n.tagName === 'H2' && n.textContent === 'Multiply'), 'DOM: heading shows technical name');
  ok(card.style.left !== undefined && parseInt(card.style.left, 10) >= 720, 'DOM: card placed on the right of a left-half source', card.style);
  // render() replaces the element: same key, new node. Card must not close.
  list.removeChild(item); item = makeItem('node:1', 'Multiply'); list.appendChild(item);
  list.fire('pointerover', { target: item, relatedTarget: null });
  c.advance(3000);
  ok(card.hidden === false, 'DOM: stays open after the source element is rebuilt');
  // a render removes the old element: its pointerout/focusout must not close the open card
  list.removeChild(item); item.isConnected = false;
  list.fire('pointerover', { target: item, relatedTarget: null });
  item = makeItem('node:1', 'Multiply'); list.appendChild(item);
  list.fire('pointerover', { target: item, relatedTarget: null });
  m.handleKey({ key: '?', target: item, preventDefault() {} });
  const oldItem = new El('li'); oldItem.setAttribute('data-explain-key', 'node:1'); oldItem.isConnected = false;
  list.fire('pointerout', { target: oldItem, relatedTarget: null });
  list.fire('focusout', { target: oldItem, relatedTarget: null });
  c.advance(5000);
  ok(card.hidden === false, 'DOM: pointerout/focusout of a disconnected element does not close the card');
  ok(card.getAttribute('aria-live') === null, 'DOM: card has no aria-live');
  m.handleKey({ key: 'Escape', target: item, preventDefault() {} });
  ok(m.handleKey({ key: '?', target: item, preventDefault() {} }) === true, 'DOM: ? reopens');
  ok(m.handleKey({ key: 'Escape', target: item, preventDefault() {} }) === true && card.hidden === true && !('aria-describedby' in item.attrs), 'DOM: Esc closes and clears aria-describedby');
  ok(m.handleKey({ key: '?', target: item, preventDefault() {} }) === true && card.hidden === false, 'DOM: ? on a source opens at once');
  doc.fire('pointerdown', { target: rootEl });
  ok(card.hidden === true, 'DOM: pointerdown elsewhere closes');
  // F2.5: mouse press/drag focuses the card but must not start the 2 s timer; Tab focus still does
  doc.fire('pointerup', { target: item });
  doc.fire('pointerdown', { target: item, pointerType: 'mouse' });
  list.fire('focusin', { target: item });
  c.advance(5000);
  ok(card.hidden === true && !m.controller.hasPending(), 'DOM: focus from a mouse press does not open the card');
  doc.fire('dragstart', { target: item });
  list.fire('focusin', { target: item });
  c.advance(5000);
  ok(card.hidden === true, 'DOM: focus during a drag does not open the card');
  doc.fire('pointerup', { target: item });
  list.fire('focusin', { target: item });
  c.advance(1999); ok(card.hidden === true, 'DOM: keyboard focus waits 2 s');
  c.advance(1); ok(card.hidden === false, 'DOM: keyboard focus after a click still opens at 2000 ms');
  m.handleKey({ key: 'Escape', target: item, preventDefault() {} });
  // inputs: typing "?" in a text box must not open the card
  const input = new El('input');
  ok(m.handleKey({ key: '?', target: input, preventDefault() {} }) === false && card.hidden === true, 'DOM: ? typed in an input is ignored');
  // setting off
  settings = { hoverEnabled: false };
  list.fire('pointerover', { target: item, relatedTarget: null }); c.advance(5000);
  ok(card.hidden === true, 'DOM: hoverEnabled=false disables hover');
  settings = { hoverDelayMs: 0 };
  list.fire('pointerout', { target: item, relatedTarget: null });
  list.fire('pointerover', { target: item, relatedTarget: null }); c.advance(5000);
  ok(card.hidden === true, 'DOM: hoverDelayMs=0 disables hover');
  // text from getExplain is set as text, never markup
  const evil = { title: '<img src=x onerror=alert(1)>', purpose: '<b>x</b>', inputs: [], outputs: [] };
  const m2 = mountExplain(rootEl, { document: doc, window: { innerHeight: 800, addEventListener() {}, removeEventListener() {} }, getExplain: () => evil, getSettings: () => ({}), setTimer: c.setTimer, clearTimer: c.clearTimer });
  m2.wire([list]);
  m2.handleKey({ key: '?', target: item, preventDefault() {} });
  ok(m2.element.children.some((n) => n.tagName === 'H2' && n.textContent === evil.title), 'DOM: untrusted text goes in as textContent');
  m2.destroy(); m.destroy();
  ok(rootEl.children.indexOf(card) === -1 && (doc.listeners.pointerdown || []).length === 0, 'DOM: destroy removes element and document listeners');
}

console.log('hover tests: ' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
