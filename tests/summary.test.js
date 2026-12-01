// Tests for prototype/summary.js.   node tests/summary.test.js
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const ai = require('../ai_summary.js');

const ctx = vm.createContext({ console });
['meter.js', 'summary.js'].forEach((f) => vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'prototype', f), 'utf8'), ctx, { filename: f }));
const run = (code) => vm.runInContext(code, ctx);
const call = (name, ...args) => { ctx.__a = args; return run(name + '(...__a)'); };

let pass = 0;
let fail = 0;
function ok(cond, name, extra) {
  if (cond) pass++; else { fail++; console.log('FAIL', name, extra === undefined ? '' : extra); }
}

const EASY = { 'App Start': 'Start', 'Enter Number': 'Ask for a number', Multiply: 'Multiply two numbers', 'Format Currency Value': 'Show as money', 'App End': 'Finish' };
const mk = (titles, edges) => ({
  nodes: titles.map((t, i) => ({ id: 'n' + (i + 1), title: t })),
  edges: edges.map(([a, b]) => ({ from: { node: 'n' + a, port: 'o' }, to: { node: 'n' + b, port: 'i' } }))
});
const g6 = mk(['App Start', 'Enter Number', 'Enter Number', 'Multiply', 'Format Currency Value', 'App End'], [[1, 2], [2, 4], [3, 4], [4, 5], [5, 6], [2, 4]]);

// input format
const inp = call('buildSummaryInput', g6, EASY);
ok(inp === 'Steps: 1 Start; 2 Ask for a number; 3 Ask for a number; 4 Multiply two numbers; 5 Show as money; 6 Finish\nLinks: 1>2; 2>4; 3>4; 4>5; 5>6', 'input format, duplicate link removed, sorted', inp);
ok(call('buildSummaryInput', g6, (t) => EASY[t]).includes('4 Multiply two numbers'), 'texts as function');
ok(call('buildSummaryInput', g6, { Multiply: { easy: 'Times' } }).includes('4 Times') && call('buildSummaryInput', g6, {}).includes('2 Enter Number'), 'object form and title fallback');
ok(call('buildSummaryInput', g6, () => { throw new Error('x'); }).includes('2 Enter Number'), 'a failing texts function falls back to titles');
ok(call('buildSummaryInput', { nodes: [], edges: [] }, EASY) === 'Steps: none', 'empty graph');
ok(call('buildSummaryInput', mk(['App Start'], []), EASY) === 'Steps: 1 Start\nLinks: none', 'no links');
ok(!call('buildSummaryInput', mk(['App Start', 'App End'], [[1, 9]]), EASY).includes('9'), 'link to unknown node ignored');

// 380 cap with 200 cards
const big = mk(Array.from({ length: 200 }, (_, i) => (i === 0 ? 'App Start' : i === 199 ? 'App End' : 'Enter Number')), Array.from({ length: 199 }, (_, i) => [i + 1, i + 2]));
const bt0 = process.hrtime.bigint();
const bigText = call('buildSummaryInput', big, EASY);
const bigFall = call('fallbackSentence', big, EASY);
const bms = Number(process.hrtime.bigint() - bt0) / 1e6;
ok(bigText.length <= 380 && !bigText.includes('Links:'), '200 cards: <= 380 chars, steps only', bigText.length);
ok(/; \.\.\. and \d+ more steps$/.test(bigText), '200 cards: "... and N more steps"');
const listed = (bigText.match(/\d+ (Start|Ask for a number)/g) || []).length;
ok(bigText.endsWith('and ' + (200 - listed) + ' more steps'), 'N more steps is exact', bigText.slice(-40));
ok(bms <= 5, 'build + fallback at 200 cards <= 5 ms (' + bms.toFixed(2) + ' ms)');
const longTitles = mk(Array.from({ length: 30 }, () => 'X'), []);
const lt = call('buildSummaryInput', longTitles, () => 'w'.repeat(500));
ok(lt.length <= 380, 'very long titles still capped', lt.length);
ok(call('buildSummaryInput', mk(['App Start'], []), () => 'w'.repeat(500)).length <= 380, 'single long title capped');
// token budget: at most about 190 estimated input tokens
ok(ctx.estimateTokens(bigText) + ctx.estimateTokens(run('SUMMARY_SYSTEM_TEXT')) <= 195, 'input <= about 190 tokens at 200 cards');
ok(run('SUMMARY_SYSTEM_TEXT') === ai.SUMMARY_SYSTEM, 'system text equals main-process text');

// fallback sentence
const f = (titles) => call('fallbackSentence', mk(titles, []), EASY);
ok(f([]) === 'This program has no steps.', 'fallback 0');
ok(f(['App Start']) === 'This program has 1 step: Start.', 'fallback 1');
ok(f(['Enter Number', 'Multiply']) === 'This program has 2 steps. It starts with Ask for a number and ends with Multiply two numbers.', 'fallback 2');
ok(f(['App Start', 'Enter Number', 'App End']) === 'This program has 3 steps. It starts with Ask for a number and ends with Finish.', 'fallback 3');
ok(f(['App Start', 'Enter Number', 'Multiply', 'App End']) === 'This program has 4 steps. It starts with Ask for a number, then Multiply two numbers, and ends with Finish.', 'fallback 4');
const f6 = call('fallbackSentence', g6, EASY);
ok(f6 === 'This program has 6 steps. It starts with Ask for a number, then Ask for a number and 2 more steps, and ends with Finish.', 'fallback 6', f6);
const f10 = f(Array.from({ length: 10 }, () => 'Enter Number'));
ok(/^This program has 10 steps\. It starts with .*then .* and 6 more steps, and ends with/.test(f10), 'fallback 10', f10);
ok(bigFall.length > 0 && bigFall.includes('200 steps'), 'fallback 200');

// token line
ok(call('summaryTokenLine', 'x', false) === 'Nothing is sent.', 'no key: Nothing is sent.');
const line = call('summaryTokenLine', inp, true);
const est = ctx.estimateTokens(ai.SUMMARY_SYSTEM) + ctx.estimateTokens(inp) + 60;
ok(line === 'Sending one small request, about ' + est + ' tokens.' && est <= 260, 'token line = system + text + 60', line);

// cache
const cache = run('createSummaryCache()');
ok(cache.get(inp, 'm1') === undefined, 'cache miss');
cache.set(inp, 'm1', 'A sentence.');
ok(cache.get(inp, 'm1') === 'A sentence.' && cache.get(inp, 'm2') === undefined && cache.get(inp + ' ', 'm1') === undefined, 'cache hit only for same text and model');

// box state
const box = (s) => call('summaryBoxState', s);
let b = box({ hasKey: false, fallback: 'FB' });
ok(b.text === 'FB' && b.label === 'Written by the app, not AI' && b.reason === 'no API key' && b.continueEnabled, 'box: no key');
b = box({ hasKey: true, status: 'asking' });
ok(b.text === 'Asking the model...' && !b.continueEnabled, 'box: asking disables Continue');
b = box({ hasKey: true, status: 'idle' });
ok(!b.continueEnabled, 'box: idle disables Continue');
b = box({ hasKey: true, status: 'done', sentence: 'S.', modelId: 'm1' });
ok(b.text === 'S.' && b.label === 'Written by AI (m1)' && b.continueEnabled, 'box: AI sentence');
b = box({ hasKey: true, status: 'failed', code: 'timeout', fallback: 'FB' });
ok(b.label === 'Written by the app, not AI' && b.reason === 'no answer in 8 s' && b.continueEnabled && b.text === 'FB', 'box: timeout -> fallback');
b = box({ hasKey: true, status: 'failed', code: 'http_503', fallback: 'FB' });
ok(b.reason === 'the model said 503', 'box: http reason');
b = box({ hasKey: true, status: 'asking', cached: 'C.', modelId: 'm1' });
ok(b.text === 'C.' && b.continueEnabled && b.label === 'Written by AI (m1)', 'box: cached');

// the page makes no network call and holds no key for the summary
const src = fs.readFileSync(path.join(__dirname, '..', 'prototype', 'summary.js'), 'utf8');
ok(!/fetch\(|XMLHttpRequest|ipcRenderer|vpAI|apiKey/.test(src), 'summary.js: no network, IPC or key');

// stale key after login/register/logout: syncAIKey must hand the key to main every time
{
  const appSrc = fs.readFileSync(path.join(__dirname, '..', 'prototype', 'app.js'), 'utf8');
  const m = appSrc.match(/function syncAIKey\(\) \{[\s\S]*?\n\}/);
  ok(!!m && !/lastSentKey/.test(appSrc), 'app.js: syncAIKey has no last-sent-key skip');
  if (m) {
    const calls = [];
    const c2 = vm.createContext({ bedrockState: { apiKey: 'K' }, window: { vpAI: { setKey: (k) => { calls.push(k); return Promise.resolve(); } } } });
    vm.runInContext(m[0] + ';this.sync = syncAIKey;', c2);
    c2.sync(); c2.sync();   // same key twice, as after a login that cleared main's copy
    ok(calls.length === 2 && calls[0] === 'K' && calls[1] === 'K', 'syncAIKey sends the same key again every time', calls.join());
  }
}

// order line size with 40-char titles: cap hit, total estimate (input + 60 reserved output) <= 195
const ol = call('buildSummaryInput', mk(Array.from({ length: 11 }, () => 'X'), [[1, 2]]), () => 'w'.repeat(40));
ok(ol.length <= 380 && call('summaryTokenEstimate', ol) <= 195, 'order-line size, long titles: <= 380 chars, <= 195 tokens', call('summaryTokenEstimate', ol));

console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
