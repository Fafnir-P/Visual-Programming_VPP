// Real Bedrock test of the one-sentence summary. node final_check/bedrock_real_test.js
// Reads the key from C:\Users\Leyang\bedrock_key.txt.txt at run time, in memory only. Never prints or writes it.
// Max 3 real calls: tries each model id in order, stops at the first success.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const os = require('os');
const ai = require('../ai_summary.js');

const root = path.join(__dirname, '..');
const ctx = vm.createContext({ console });
['catalog.js', 'models.js', 'meter.js', 'summary.js'].forEach((f) =>
  vm.runInContext(fs.readFileSync(path.join(root, 'prototype', f), 'utf8') + '\n', ctx, { filename: f }));
const run = (code) => vm.runInContext(code, ctx);

const key = fs.readFileSync(path.join(os.homedir(), 'bedrock_key.txt.txt'), 'utf8').trim();
const mask = (s) => String(s).split(key).join('***');

const g = JSON.parse(fs.readFileSync(path.join(__dirname, 'orderline', 'graph.json'), 'utf8'));
const graph = {
  nodes: g.nodes.map((n) => ({ id: n.id, title: n.title })),
  edges: g.edges.map((e) => ({ from: { node: e[0], port: e[1] }, to: { node: e[2], port: e[3] } }))
};
ctx.__g = graph;
const text = run('buildSummaryInput(__g, FLOW_TEXTS_FOR_TEST)'.replace('FLOW_TEXTS_FOR_TEST',
  '(function(){var m={};CATALOG.forEach(function(c){m[c.title]={easy:c.easy||c.title};});return m;})()'));

// Same resolve step the app uses: Auto region, model from the catalog.
const ids = (process.argv[2] ? process.argv[2].split(',') : ['anthropic.claude-haiku-5-5', 'anthropic.claude-sonnet-5-5']);
const targets = ids.map((id) => {
  ctx.__s = { region: 'auto', customRegion: '', modelId: id, customModel: '' };
  return run('resolveBedrockTarget(__s)');
});

(async () => {
  const svc = ai.createSummaryService();
  const out = { input_text: text, input_chars: text.length, est_input_tokens: run('estimateTokens(SUMMARY_SYSTEM_TEXT)') + run('estimateTokens')(text), calls: [] };
  out.est_total_with_60_reserved = run('summaryTokenEstimate')(text);
  for (const t of targets.slice(0, 3)) {
    if (t.error) { out.calls.push({ model: t.modelId, error: t.error }); continue; }
    const t0 = Date.now();
    const r = await svc.summary({ text, region: t.region, modelId: t.modelId }, key);
    out.calls.push({ model: t.modelId, region: t.region, route: t.route, ms: Date.now() - t0, result: r });
    if (r.ok) break;
  }
  console.log(mask(JSON.stringify(out, null, 2)));
})().catch((e) => console.log('script error:', mask(e && e.message)));
