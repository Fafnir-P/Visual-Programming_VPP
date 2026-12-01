// ============================================================================
// ai_summary.js: one-sentence AI summary call (main process only)
// ============================================================================
// Required by main.js. No Electron import, so it can be tested in plain node with an injected `fetch`.
// The API key is passed in by main.js for each call; it is never returned, logged or put in an error.
// Errors leave this module as codes only: no_key, bad_request, timeout, http_<status>, offline,
// empty_reply, too_large, aborted.

const SUMMARY_SYSTEM = 'Write one plain English sentence, at most 30 words, that says what this program does for the person using it. No code, no lists, no quotes.';
const MAX_TEXT = 380;
const MAX_KEY_LENGTH = 4096;
const MAX_REPLY_BYTES = 64 * 1024;
const MAX_SENTENCE = 300;
const TIMEOUT_MS = 8000;
const RETRY_DELAY_MS = 1000;
const MAX_TOKENS = 60;

const REGION_RE = /^[a-z]{2}(-[a-z]+)+-\d{1,2}$/;
const MODEL_RE = /^[A-Za-z0-9._:/-]{3,128}$/;
const KEY_RE = /^[\x21-\x7E]+$/; // printable ASCII only: no spaces or line breaks can enter a header
const ARG_FIELDS = ['text', 'region', 'modelId'];

function validateSummaryArgs(a) {
  const bad = { ok: false, code: 'bad_request' };
  if (!a || typeof a !== 'object' || Array.isArray(a)) return bad;
  const keys = Object.keys(a);
  if (keys.length !== ARG_FIELDS.length || !keys.every((k) => ARG_FIELDS.includes(k))) return bad;
  if (typeof a.text !== 'string' || a.text.length < 1 || a.text.length > MAX_TEXT) return bad;
  if (typeof a.region !== 'string' || !REGION_RE.test(a.region)) return bad;
  if (typeof a.modelId !== 'string' || !MODEL_RE.test(a.modelId)) return bad;
  return { ok: true, args: { text: a.text, region: a.region, modelId: a.modelId } };
}

// For `ai:set-key`: a string of 0..4096 chars.
function validateKeyArg(k) {
  return typeof k === 'string' && k.length <= MAX_KEY_LENGTH;
}

function buildSummaryBody(text) {
  return {
    system: [{ text: SUMMARY_SYSTEM }],
    messages: [{ role: 'user', content: [{ text }] }],
    inferenceConfig: { maxTokens: MAX_TOKENS, temperature: 0 }
  };
}

// Only a validated region and an encoded model id enter the URL.
function buildSummaryUrl(region, modelId) {
  return 'https://bedrock-runtime.' + region + '.amazonaws.com/model/' + encodeURIComponent(modelId) + '/converse';
}

function sanitizeSentence(raw) {
  if (typeof raw !== 'string') return '';
  const line = raw.split(/\r?\n/).map((l) => l.trim()).find((l) => l) || '';
  let s = line.replace(/\s+/g, ' ').trim();
  s = s.replace(/^["'\u201c\u2018`]+/, '').replace(/["'\u201d\u2019`]+$/, '').trim();
  return s.slice(0, MAX_SENTENCE);
}

function parseSummaryReply(json) {
  let text;
  try {
    text = json.output.message.content[0].text;
  } catch (e) {
    text = '';
  }
  const sentence = sanitizeSentence(text);
  if (!sentence) return { ok: false, code: 'empty_reply' };
  const u = json && json.usage;
  const good = (n) => typeof n === 'number' && isFinite(n) && n >= 0;
  const usage = u && good(u.inputTokens) && good(u.outputTokens)
    ? { input: u.inputTokens, output: u.outputTokens }
    : null;
  return { ok: true, sentence, usage };
}

// Reads the body as a stream and stops at the cap.
async function readCapped(response, cap) {
  const len = Number(response.headers && response.headers.get && response.headers.get('content-length'));
  if (isFinite(len) && len > cap) return { tooLarge: true };
  const body = response.body;
  if (!body || typeof body.getReader !== 'function') {
    const buf = Buffer.from(await response.arrayBuffer());
    return buf.length > cap ? { tooLarge: true } : { text: buf.toString('utf8') };
  }
  const reader = body.getReader();
  const chunks = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > cap) {
      try { await reader.cancel(); } catch (e) { /* already closed */ }
      return { tooLarge: true };
    }
    chunks.push(Buffer.from(value));
  }
  return { text: Buffer.concat(chunks).toString('utf8') };
}

// Retry decision table. Only a connection error (no reply at all) is retried, once.
// A timeout, a user abort, and every HTTP status (429, 4xx, 5xx) are never retried.
function shouldRetry(failure) {
  if (!failure) return false;
  if (failure.kind === 'timeout' || failure.kind === 'abort') return false;
  if (failure.kind === 'offline') return true;
  return false;
}

function failureCode(f) {
  if (f.kind === 'http') return 'http_' + f.status;
  if (f.kind === 'timeout') return 'timeout';
  if (f.kind === 'abort') return 'aborted';
  return 'offline';
}

// deps: { fetch, now, sleep, timeoutSignal } are injectable for tests.
function createSummaryService(deps) {
  const d = deps || {};
  const doFetch = d.fetch || ((...a) => fetch(...a));
  const now = d.now || (() => Date.now());
  const sleep = d.sleep || ((ms) => new Promise((r) => setTimeout(r, ms)));
  const timeoutSignal = d.timeoutSignal || ((ms) => AbortSignal.timeout(ms));
  let current = null; // { controller, userAborted }

  function abort() {
    if (current) {
      current.userAborted = true;
      current.controller.abort();
    }
    return { ok: true };
  }

  // One attempt. Returns { ok:true, json } or { ok:false, failure } or { ok:false, code } (final).
  async function attempt(url, key, body, run) {
    const signal = AbortSignal.any([run.controller.signal, timeoutSignal(TIMEOUT_MS)]);
    try {
      const res = await doFetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key },
        body: JSON.stringify(body),
        redirect: 'error',
        signal
      });
      if (!res.ok) return { failure: { kind: 'http', status: res.status } };
      const got = await readCapped(res, MAX_REPLY_BYTES);
      if (got.tooLarge) return { final: 'too_large' };
      try {
        return { json: JSON.parse(got.text) };
      } catch (e) {
        return { final: 'empty_reply' };
      }
    } catch (err) {
      if (run.userAborted) return { failure: { kind: 'abort' } };
      const name = err && err.name;
      if (name === 'TimeoutError') return { failure: { kind: 'timeout' } };
      if (name === 'AbortError') return { failure: { kind: 'abort' } };
      return { failure: { kind: 'offline' } };
    }
  }

  async function summary(rawArgs, key) {
    const v = validateSummaryArgs(rawArgs);
    if (!v.ok) return { ok: false, code: 'bad_request' };
    if (typeof key !== 'string' || !KEY_RE.test(key)) return { ok: false, code: 'no_key' };
    if (current) abort(); // a newer call replaces the older one
    const run = { controller: new AbortController(), userAborted: false };
    current = run;
    const url = buildSummaryUrl(v.args.region, v.args.modelId);
    const body = buildSummaryBody(v.args.text);
    const started = now();
    let attempts = 0;
    try {
      for (;;) {
        attempts++;
        const r = await attempt(url, key, body, run);
        const waitMs = Math.max(0, now() - started);
        if (r.json) {
          const p = parseSummaryReply(r.json);
          return p.ok ? { ok: true, sentence: p.sentence, usage: p.usage, waitMs, attempts } : { ok: false, code: p.code, waitMs, attempts };
        }
        if (r.final) return { ok: false, code: r.final, waitMs, attempts };
        if (attempts < 2 && shouldRetry(r.failure)) {
          await sleep(RETRY_DELAY_MS);
          if (run.userAborted) return { ok: false, code: 'aborted', waitMs: Math.max(0, now() - started), attempts };
          continue;
        }
        return { ok: false, code: failureCode(r.failure), waitMs, attempts };
      }
    } finally {
      if (current === run) current = null;
    }
  }

  return { summary, abort };
}

module.exports = {
  SUMMARY_SYSTEM, MAX_TEXT, MAX_KEY_LENGTH, MAX_REPLY_BYTES, MAX_SENTENCE, TIMEOUT_MS, RETRY_DELAY_MS, MAX_TOKENS,
  validateSummaryArgs, validateKeyArg, buildSummaryBody, buildSummaryUrl, sanitizeSentence, parseSummaryReply,
  readCapped, shouldRetry, createSummaryService
};
