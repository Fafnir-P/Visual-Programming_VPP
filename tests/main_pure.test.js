// Tests for pure parts of main.js / app.js.   node tests/main_pure.test.js
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { createLockout } = require('../lockout.js');

let pass = 0;
let fail = 0;
function ok(cond, name) {
  if (cond) pass++; else { fail++; console.log('FAIL', name); }
}

// --- lockout ---
let t = 0;
const lock = createLockout(() => t);
for (let i = 0; i < 4; i++) lock.fail('ann');
ok(lock.remaining('ann') === 0, '4 failures: not locked');
lock.fail('ann');
ok(lock.remaining('ann') === 30000, '5th failure: locked 30 s');
ok(lock.remaining('bob') === 0, 'other name unaffected');
t += 30001;
ok(lock.remaining('ann') === 0, 'lock ends after 30 s');
for (let i = 0; i < 5; i++) lock.fail('ann');
ok(lock.remaining('ann') === 60000, 'second lockout is 60 s');
lock.success('ann');
for (let i = 0; i < 5; i++) lock.fail('ann');
ok(lock.remaining('ann') === 30000, 'success resets growth');

// --- will-navigate rule and Delete guard ---
const mainSrc = fs.readFileSync(path.join(__dirname, '..', 'main.js'), 'utf8');
ok(/function isAppUrl\(/.test(mainSrc), 'main.js has isAppUrl');
const appSrc = fs.readFileSync(path.join(__dirname, '..', 'prototype', 'app.js'), 'utf8');
const m = appSrc.match(/function isEditingTarget\(el\) \{[\s\S]*?\n\}/);
ok(!!m, 'app.js has isEditingTarget');
const ctx = vm.createContext({});
vm.runInContext(m[0], ctx);
const isEdit = (el) => vm.runInContext('isEditingTarget', ctx)(el);
const el = (tagName, extra = {}) => Object.assign({ tagName, isContentEditable: false, closest: () => null }, extra);
ok(isEdit(el('SELECT')) && isEdit(el('BUTTON')) && isEdit(el('INPUT')) && isEdit(el('TEXTAREA')), 'form controls block delete');
ok(isEdit(el('DIV', { isContentEditable: true })), 'contentEditable blocks delete');
ok(isEdit(el('DIV', { closest: (s) => (s === 'dialog' ? {} : null) })), 'inside dialog blocks delete');
ok(!isEdit(el('DIV')) && !isEdit(el('BODY')) && !isEdit(null), 'canvas/body allows delete');

// --- ai_summary.js (summary call): no network, fetch is injected ---
const ai = require('../ai_summary.js');
const KEY = 'sk-SECRET-KEY-12345';
const GOOD_ARGS = { text: 'Steps: 1 A\nLinks: none', region: 'us-east-1', modelId: 'anthropic.claude-3-haiku-20240307-v1:0' };
const okJson = (text, usage) => ({ output: { message: { content: [{ text }] } }, usage: usage === undefined ? { inputTokens: 90, outputTokens: 20 } : usage });
function streamOf(str, chunk) {
  const buf = Buffer.from(str);
  let at = 0;
  return { getReader: () => ({ read: async () => {
    if (at >= buf.length) return { done: true };
    const v = new Uint8Array(buf.subarray(at, at + (chunk || buf.length))); at += v.length; return { done: false, value: v };
  }, cancel: async () => { at = buf.length; } }) };
}
const resp = (status, body, headers) => ({ ok: status >= 200 && status < 300, status, headers: { get: (k) => (headers || {})[k.toLowerCase()] || null }, body: streamOf(typeof body === 'string' ? body : JSON.stringify(body), 1000) });
const named = (name) => { const e = new Error(name); e.name = name; return e; };
function mkService(script, extra) {
  const calls = [];
  const sleeps = [];
  let i = 0;
  const svc = ai.createSummaryService(Object.assign({
    fetch: async (url, opts) => { calls.push({ url, opts }); const s = script[Math.min(i++, script.length - 1)]; return typeof s === 'function' ? s(url, opts) : s; },
    sleep: async (ms) => { sleeps.push(ms); },
    now: (() => { let t = 0; return () => (t += 100); })()
  }, extra || {}));
  return { svc, calls, sleeps };
}

async function aiTests() {
  // validateSummaryArgs
  ok(ai.validateSummaryArgs(GOOD_ARGS).ok, 'args: good');
  const badArgs = [null, 'x', [], {}, Object.assign({}, GOOD_ARGS, { extra: 1 }), Object.assign({}, GOOD_ARGS, { text: '' }),
    Object.assign({}, GOOD_ARGS, { text: 'a'.repeat(601) }), Object.assign({}, GOOD_ARGS, { text: 5 }),
    Object.assign({}, GOOD_ARGS, { region: 'US-EAST-1' }), Object.assign({}, GOOD_ARGS, { region: 'evil.com/x-1' }),
    Object.assign({}, GOOD_ARGS, { region: 'us-east-1.evil.com' }), Object.assign({}, GOOD_ARGS, { modelId: 'a b' }),
    Object.assign({}, GOOD_ARGS, { modelId: 'ab' }), Object.assign({}, GOOD_ARGS, { modelId: 'a'.repeat(129) }),
    Object.assign({}, GOOD_ARGS, { modelId: '../x?y' }), { text: 'a', region: 'us-east-1' }, Object.assign({}, GOOD_ARGS, { key: KEY })];
  badArgs.forEach((a, n) => ok(ai.validateSummaryArgs(a).ok === false && ai.validateSummaryArgs(a).code === 'bad_request', 'args: bad #' + n));
  ok(ai.validateSummaryArgs(Object.assign({}, GOOD_ARGS, { text: 'a'.repeat(380) })).ok && !ai.validateSummaryArgs(Object.assign({}, GOOD_ARGS, { text: 'a'.repeat(381) })).ok, 'args: 380 chars allowed, 381 refused');
  ok(ai.validateKeyArg('') && ai.validateKeyArg('k'.repeat(4096)) && !ai.validateKeyArg('k'.repeat(4097)) && !ai.validateKeyArg(5) && !ai.validateKeyArg(null), 'ai:set-key: string of 0..4096');

  // body and URL
  const body = ai.buildSummaryBody('hello');
  ok(body.inferenceConfig.maxTokens === 60 && body.inferenceConfig.temperature === 0, 'body: maxTokens 60, temperature 0');
  ok(body.system[0].text === ai.SUMMARY_SYSTEM && body.messages[0].role === 'user' && body.messages[0].content[0].text === 'hello' && Object.keys(body).length === 3, 'body: fixed system text and shape');
  ok(ai.buildSummaryUrl('us-east-1', 'a.b:0/c') === 'https://bedrock-runtime.us-east-1.amazonaws.com/model/a.b%3A0%2Fc/converse', 'url: fixed host, encoded model id');

  // happy path
  let r = mkService([resp(200, okJson('  "It adds two numbers."\nsecond line  '))]);
  let out = await r.svc.summary(GOOD_ARGS, KEY);
  ok(out.ok && out.sentence === 'It adds two numbers.' && out.usage.input === 90 && out.usage.output === 20 && out.attempts === 1 && out.waitMs > 0, 'happy path', JSON.stringify(out));
  const o = r.calls[0].opts;
  ok(o.method === 'POST' && o.redirect === 'error' && o.headers.Authorization === 'Bearer ' + KEY && !!o.signal, 'request: POST, no redirects, bearer header, signal');
  ok(JSON.parse(o.body).inferenceConfig.maxTokens === 60 && !o.body.includes(KEY), 'request body has no key');
  ok(!JSON.stringify(out).includes(KEY), 'result has no key');

  // parse
  const pr = (j) => ai.parseSummaryReply(j);
  ok(pr(okJson('x'.repeat(500))).sentence.length === 300, 'parse: cut to 300');
  ok(pr(okJson('\n\n  Hello   there \n')).sentence === 'Hello there', 'parse: first non-empty line, spaces collapsed');
  ok(pr(okJson('\u201cQuoted.\u201d')).sentence === 'Quoted.', 'parse: curly quotes trimmed');
  ok(pr(okJson('')).code === 'empty_reply' && pr({}).code === 'empty_reply' && pr(null).code === 'empty_reply' && pr(okJson('  \n ')).code === 'empty_reply', 'parse: empty -> empty_reply');
  ok(pr(okJson('a', undefined)).usage.input === 90 && pr(okJson('a', null)).usage === null && pr(okJson('a', { inputTokens: 'x', outputTokens: 1 })).usage === null, 'parse: missing usage -> null');

  // bad inputs never call fetch
  r = mkService([resp(200, okJson('x'))]);
  ok((await r.svc.summary({ text: 'a' }, KEY)).code === 'bad_request' && r.calls.length === 0, 'bad args: no call');
  for (const k of ['', undefined, null, 'has space', 'line\nbreak', 'caf\u00e9']) {
    const x = await r.svc.summary(GOOD_ARGS, k);
    ok(x.ok === false && x.code === 'no_key', 'no usable key: ' + JSON.stringify(k));
  }
  ok(r.calls.length === 0, 'no key: no call');

  // retry decision table
  const T = ai.shouldRetry;
  ok(T({ kind: 'offline' }), 'retry: connection error only');
  ok(!T({ kind: 'http', status: 500 }) && !T({ kind: 'http', status: 503 }) && !T({ kind: 'http', status: 599 }), 'no retry: 5xx');
  ok(!T({ kind: 'http', status: 429 }) && !T({ kind: 'http', status: 400 }) && !T({ kind: 'http', status: 403 }) && !T({ kind: 'http', status: 404 }), 'no retry: 429 and other 4xx');
  ok(!T({ kind: 'timeout' }) && !T({ kind: 'abort' }) && !T(null), 'no retry: timeout, abort');

  // retry behaviour through the service
  r = mkService([() => { throw new TypeError('fetch failed'); }, resp(200, okJson('Fine.'))]);
  out = await r.svc.summary(GOOD_ARGS, KEY);
  ok(out.ok && out.attempts === 2 && r.calls.length === 2 && r.sleeps[0] === 1000, 'connection error -> one retry after 1 s, attempts 2', JSON.stringify(out));
  r = mkService([() => { throw new TypeError('x'); }, () => { throw new TypeError('x'); }, resp(200, okJson('never'))]);
  out = await r.svc.summary(GOOD_ARGS, KEY);
  ok(!out.ok && out.attempts === 2 && r.calls.length === 2, 'at most one retry', JSON.stringify(out));
  r = mkService([resp(503, 'x'), resp(200, okJson('never'))]);
  out = await r.svc.summary(GOOD_ARGS, KEY);
  ok(!out.ok && out.code === 'http_503' && out.attempts === 1 && r.calls.length === 1, '503: no retry', JSON.stringify(out));
  for (const [label, script, code] of [
    ['429', [resp(429, 'x')], 'http_429'], ['400', [resp(400, 'x')], 'http_400'], ['403', [resp(403, 'x')], 'http_403'],
    ['timeout', [() => { throw named('TimeoutError'); }], 'timeout'], ['AbortError', [() => { throw named('AbortError'); }], 'aborted']]) {
    r = mkService(script);
    out = await r.svc.summary(GOOD_ARGS, KEY);
    ok(!out.ok && out.code === code && out.attempts === 1 && r.calls.length === 1 && r.sleeps.length === 0, 'no retry: ' + label, JSON.stringify(out));
  }
  r = mkService([() => { throw new TypeError('fetch failed'); }, () => { throw new TypeError('fetch failed'); }]);
  out = await r.svc.summary(GOOD_ARGS, KEY);
  ok(!out.ok && out.code === 'offline' && out.attempts === 2, 'offline twice -> offline');

  // timeout is really 8 s and uses a real signal
  let asked = 0;
  r = mkService([(url, opts) => new Promise((_, rej) => opts.signal.addEventListener('abort', () => rej(opts.signal.reason)))], { timeoutSignal: (ms) => { asked = ms; const c = new AbortController(); setTimeout(() => c.abort(named('TimeoutError')), 20); return c.signal; } });
  out = await r.svc.summary(GOOD_ARGS, KEY);
  ok(asked === 8000 && out.code === 'timeout' && r.calls.length === 1, 'timeout 8 s, no retry after timeout', JSON.stringify(out));

  // user abort
  let release;
  r = mkService([(url, opts) => new Promise((_, rej) => opts.signal.addEventListener('abort', () => rej(opts.signal.reason)))]);
  const pending = r.svc.summary(GOOD_ARGS, KEY);
  await new Promise((res) => setImmediate(res));
  r.svc.abort();
  out = await pending;
  ok(!out.ok && out.code === 'aborted' && r.calls.length === 1 && r.sleeps.length === 0, 'abort -> aborted, no retry', JSON.stringify(out));
  ok(r.svc.abort().ok, 'abort with nothing running is fine');
  // a new call after an abort works (state cleared)
  r = mkService([resp(200, okJson('Ok.'))]);
  ok((await r.svc.summary(GOOD_ARGS, KEY)).ok, 'new call works after abort');

  // 64 KB cap
  const huge = 'x'.repeat(64 * 1024 + 1);
  r = mkService([resp(200, huge)]);
  ok((await r.svc.summary(GOOD_ARGS, KEY)).code === 'too_large', 'reply over 64 KB (stream) -> too_large');
  r = mkService([resp(200, okJson('s'), { 'content-length': String(64 * 1024 + 1) })]);
  ok((await r.svc.summary(GOOD_ARGS, KEY)).code === 'too_large', 'content-length over 64 KB -> too_large');
  r = mkService([{ ok: true, status: 200, headers: { get: () => null }, arrayBuffer: async () => new ArrayBuffer(64 * 1024 + 1) }]);
  ok((await r.svc.summary(GOOD_ARGS, KEY)).code === 'too_large', 'reply over 64 KB (no stream) -> too_large');
  let cancelled = false;
  const endless = { getReader: () => ({ read: async () => ({ done: false, value: new Uint8Array(40000) }), cancel: async () => { cancelled = true; } }) };
  r = mkService([{ ok: true, status: 200, headers: { get: () => null }, body: endless }]);
  ok((await r.svc.summary(GOOD_ARGS, KEY)).code === 'too_large' && cancelled, 'endless stream is cut and cancelled');
  const exact = JSON.stringify(okJson('ok')); 
  r = mkService([resp(200, exact + ' '.repeat(64 * 1024 - exact.length))]);
  ok((await r.svc.summary(GOOD_ARGS, KEY)).ok, 'reply of exactly 64 KB is accepted');
  r = mkService([resp(200, 'not json')]);
  ok((await r.svc.summary(GOOD_ARGS, KEY)).code === 'empty_reply', 'not JSON -> empty_reply');
  r = mkService([resp(200, okJson(''))]);
  ok((await r.svc.summary(GOOD_ARGS, KEY)).code === 'empty_reply', 'empty sentence -> empty_reply');

  // the key never appears in any result or console call, even when errors carry it
  const logged = [];
  const realLog = { log: console.log, error: console.error, warn: console.warn, info: console.info };
  ['log', 'error', 'warn', 'info'].forEach((k) => { console[k] = (...a) => logged.push(a.join(' ')); });
  const results = [];
  const leaky = (msg) => () => { throw new Error(msg + ' ' + KEY); };
  const scripts = [[resp(200, okJson('A.'))], [resp(401, { message: 'bad key ' + KEY })], [resp(500, 'boom ' + KEY), resp(500, 'boom ' + KEY)],
    [leaky('connect failed')], [() => { const e = named('TimeoutError'); e.message = KEY; throw e; }], [resp(200, 'junk ' + KEY)], [resp(200, okJson(KEY))]];
  for (const s of scripts) { results.push(await mkService(s).svc.summary(GOOD_ARGS, KEY)); }
  Object.assign(console, realLog);
  const all = JSON.stringify(results);
  // The last script puts the key in the model's own reply; that is model output, not a leak path, so only check it is the only hit.
  const hits = results.filter((x) => JSON.stringify(x).includes(KEY)).length;
  ok(hits === 1 && results[6].ok, 'key never in an error result (only a model reply could echo it)');
  ok(results.slice(0, 6).every((x) => x.ok || /^(http_\d+|offline|timeout|empty_reply|too_large|aborted)$/.test(x.code)), 'errors are codes only');
  ok(!logged.some((l) => l.includes(KEY)) && logged.length === 0, 'nothing written to the console');
  ok(!/console\./.test(fs.readFileSync(path.join(__dirname, '..', 'ai_summary.js'), 'utf8')), 'ai_summary.js has no console call');

  // main.js wiring (source checks; main.js needs Electron)
  const hasHandle = (ch) => new RegExp("handle\\('" + ch + "'").test(mainSrc);
  ok(hasHandle('ai:set-key') && hasHandle('ai:summary') && hasHandle('ai:summary-abort'), 'main.js registers the three ai channels through handle()');
  ok(/handle\('ai:summary', \(args\) => summaryService\.summary\(args, aiKey\)\)/.test(mainSrc), 'ai:summary takes only args; key comes from main memory');
  ok(!/ipcMain\.handle\('ai:/.test(mainSrc), 'no ai channel bypasses handle()');
  ok(/handle\('ai:set-key', \(k\) => \{[\s\S]*?return \{ ok: true \};/.test(mainSrc), 'ai:set-key returns only ok');
  ok(!/return[^;\n]*aiKey/.test(mainSrc) && !/console\.[a-z]+\([^)]*aiKey/.test(mainSrc), 'aiKey is never returned or logged');
  ok(!/\bfetch\(/.test(mainSrc), 'main.js itself makes no fetch call');
  const pre = fs.readFileSync(path.join(__dirname, '..', 'preload.js'), 'utf8');
  ok(/exposeInMainWorld\('vpAI'/.test(pre) && /'ai:set-key'/.test(pre) && /'ai:summary'/.test(pre) && /'ai:summary-abort'/.test(pre), 'preload exposes vpAI with the three channels');
  ok(!/summary:\s*\([^)]*key/i.test(pre) && (pre.match(/ai:/g) || []).length === 3, 'preload: summary() has no key argument; only 3 ai channels');
  const rendererSrc = ['summary.js', 'meter.js'].map((f) => fs.readFileSync(path.join(__dirname, '..', 'prototype', f), 'utf8')).join('\n');
  ok(!/fetch\(|XMLHttpRequest/.test(rendererSrc), 'WP4 renderer files make no network call');
}

aiTests().then(() => {
  console.log(pass + ' passed, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
}, (e) => {
  console.log('FAIL aiTests threw', e && e.stack);
  process.exit(1);
});