// Measurer E: summary request size/tokens (mock transport), flow timing. Edits no project file.
const fs = require('fs'), path = require('path'), vm = require('vm');
const { load, ROOT } = require(path.join('..', '..', 'tests', 'orderline_helper'));
const ai = require(path.join(ROOT, 'ai_summary.js'));
const F = require(path.join(ROOT, 'tests', 'fixtures', 'flow_graphs.js'));
const t = load();
for (const f of ['summary.js', 'flow.js']) vm.runInContext(fs.readFileSync(path.join(ROOT, 'prototype', f), 'utf8'), t.ctx, { filename: f });
const run = t.run;
// same as app.js FLOW_TEXTS
t.ctx.__easy = {}; run('CATALOG.forEach(c => { __easy[c.title] = { easy: c.easy || c.title }; })');
const TEXTS = t.ctx.__easy;
const est = (s) => Math.ceil(s.length / 4);
const SYS = ai.SUMMARY_SYSTEM;
const med = (a) => { const s = [...a].sort((x, y) => x - y); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const out = { tokensAreEstimates: 'chars/4', cases: {} };

function summaryCase(name, graph, texts) {
  t.ctx.__g = graph; t.ctx.__t = texts;
  const text = run('buildSummaryInput(__g, __t)');
  const body = JSON.stringify(ai.buildSummaryBody(text));
  const inTok = est(SYS) + est(text);
  const t0 = process.hrtime.bigint();
  for (let i = 0; i < 20; i++) { run('buildSummaryInput(__g, __t)'); run('fallbackSentence(__g, __t)'); }
  const ms = Number(process.hrtime.bigint() - t0) / 1e6 / 20;
  const c = { cards: graph.nodes.length, textChars: text.length, hasLinksLine: text.includes('\nLinks:'), bodyBytes: Buffer.byteLength(body), systemTokens: est(SYS), textTokens: est(text), inputTokens: inTok, outputExpected: 40, outputReserved: 60, tokensExpected: inTok + 40, tokensWorst: inTok + 60, buildInputPlusFallbackMs: +ms.toFixed(3), appDialogLine: run('summaryTokenLine(__x, true)'.replace('__x', JSON.stringify(text))), text };
  out.cases[name] = c; return c;
}
function graphFromFile(p) { const g = JSON.parse(fs.readFileSync(p, 'utf8')); t.setGraph(g); return run('serializeGraph()'); }
const g11 = graphFromFile(path.join(ROOT, 'final_check', 'orderline', 'graph.json'));
const g23 = graphFromFile(path.join(ROOT, 'final_check', 'card_way2', 'graph20.json'));
summaryCase('orderline_typical', g11, TEXTS);
summaryCase('graph23_typical', g23, TEXTS);
const LONG = (i) => 'Do the very long careful step number ' + i + ' now';
const mkG = (n) => ({ nodes: Array.from({ length: n }, (_, i) => ({ id: 'n' + (i + 1), title: 'T' + (i + 1) })), edges: Array.from({ length: n - 1 }, (_, i) => ({ from: { node: 'n' + (i + 1), port: 'o' }, to: { node: 'n' + (i + 2), port: 'i' } })) });
const longTexts = (title) => ({ easy: LONG(title.slice(1)).slice(0, 40).padEnd(40, 'x') });
const longT = {}; for (let i = 1; i <= 200; i++) longT['T' + i] = longTexts('T' + i);
summaryCase('cap_hit_11_cards_long_titles', mkG(11), longT);
summaryCase('cap_hit_20_cards_long_titles', mkG(20), longT);
summaryCase('large_200_cards_steps_only', mkG(200), longT);
const mid = {}; for (let i = 1; i <= 200; i++) mid['T' + i] = { easy: 'Step number ' + i };
summaryCase('large_200_cards_short_titles', mkG(200), mid);

// mock transport: counts calls, returns usage = our estimates
async function mock(label, failFirst) {
  let calls = 0, bytes = 0;
  const text = out.cases.orderline_typical.text;
  const fakeFetch = async (url, opts) => {
    calls++; bytes += Buffer.byteLength(opts.body);
    if (failFirst && calls === 1) return { ok: false, status: 503, body: null, text: async () => '' };
    const payload = JSON.stringify({ output: { message: { content: [{ text: 'This program turns a customer name, a quantity and a price into a total in dollars.' }] } }, usage: { inputTokens: est(SYS) + est(text), outputTokens: 20 } });
    const enc = new TextEncoder().encode(payload);
    return { ok: true, status: 200, body: new ReadableStream({ start(c) { c.enqueue(enc); c.close(); } }), text: async () => payload };
  };
  const svc = ai.createSummaryService({ fetch: fakeFetch, sleep: async () => {}, timeoutSignal: () => new AbortController().signal });
  const r = await svc.summary({ text, region: 'us-east-1', modelId: 'anthropic.claude-3-haiku-20240307-v1:0' }, 'MOCKKEY123');
  return { label, ok: r.ok, attempts: r.attempts, fetchCalls: calls, bytesSent: bytes, usage: r.usage, code: r.code, sentenceChars: r.sentence && r.sentence.length };
}
(async () => {
  out.mock = [await mock('normal', false), await mock('one 503 then ok (retry)', true)];
  // flow timing
  const ft = {};
  for (const [n, l] of [[100, 150], [200, 300]]) {
    const g = F.big(n, l); const tx = F.texts || {};
    t.ctx.__fg = g; t.ctx.__ft = tx;
    const times = [];
    for (let i = 0; i < 25; i++) { const s = process.hrtime.bigint(); run('buildFlowModel(__fg, __ft, [], [])'); times.push(Number(process.hrtime.bigint() - s) / 1e6); }
    const warm = times.slice(5);
    ft[n + '_cards_' + l + '_links'] = { medianMs: +med(warm).toFixed(3), maxMs: +Math.max(...warm).toFixed(3), runs: warm.length, budgetMs: n === 100 ? 8 : 20 };
  }
  // real graphs through flow
  for (const [nm, g] of [['orderline11', g11], ['graph23', g23]]) {
    t.ctx.__fg = g; t.ctx.__ft = TEXTS; const times = [];
    for (let i = 0; i < 25; i++) { const s = process.hrtime.bigint(); run('buildFlowModel(__fg, __ft, [], [])'); times.push(Number(process.hrtime.bigint() - s) / 1e6); }
    ft[nm] = { medianMs: +med(times.slice(5)).toFixed(3) };
  }
  out.flow = ft;
  // shares
  const base = { orderline: 762 + 220.5, big20: 830 + 691 };
  out.baselines = { orderline_in_plus_out_median: base.orderline, order_batch_20card_in_plus_out: base.big20, source: 'final_check/measure2_vibe.json' };
  const sh = (tok, b) => +(100 * tok / b).toFixed(1);
  const C = out.cases;
  out.shares = {
    orderline_typical_expected: sh(C.orderline_typical.tokensExpected, base.orderline),
    orderline_typical_worst_reserved: sh(C.orderline_typical.tokensWorst, base.orderline),
    orderline_typical_with_retry_worst: sh(2 * C.orderline_typical.tokensWorst, base.orderline),
    graph23_typical_expected_vs_big20: sh(C.graph23_typical.tokensExpected, base.big20),
    graph23_typical_worst_vs_big20: sh(C.graph23_typical.tokensWorst, base.big20),
    graph23_typical_retry_worst_vs_big20: sh(2 * C.graph23_typical.tokensWorst, base.big20),
    cap_hit_11_worst_vs_orderline: sh(C.cap_hit_11_cards_long_titles.tokensWorst, base.orderline),
    cap_hit_11_expected_vs_orderline: sh(C.cap_hit_11_cards_long_titles.tokensExpected, base.orderline),
    cap_hit_20_worst_vs_big20: sh(C.cap_hit_20_cards_long_titles.tokensWorst, base.big20),
    cap_hit_20_expected_vs_big20: sh(C.cap_hit_20_cards_long_titles.tokensExpected, base.big20),
    cap_hit_20_retry_worst_vs_big20: sh(2 * C.cap_hit_20_cards_long_titles.tokensWorst, base.big20),
    large200_worst_vs_big20: sh(C.large_200_cards_steps_only.tokensWorst, base.big20)
  };
  fs.writeFileSync(path.join(__dirname, 'result3.json'), JSON.stringify(out, null, 1));
  console.log(JSON.stringify(out, (k, v) => (k === 'text' ? undefined : v), 1));
})();
