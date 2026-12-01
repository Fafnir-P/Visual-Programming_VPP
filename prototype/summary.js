// ============================================================================
// SUMMARY: request text, code-built fallback sentence, cache, dialog box state
// ============================================================================
// Pure functions, no network, no DOM. The model call itself is made by main.js (ai_summary.js);
// the page never sees the key. Load after meter.js (uses estimateTokens).
//
// `graph` is the full graph from serializeGraph(): {nodes:[{id,title}], edges:[{from:{node},to:{node}}], order}.
// `texts` gives the easy title of a card: a function (title) -> string, or an object
// title -> string | {easy}. A missing title falls back to the card title.

const SUMMARY_MAX_TEXT = 380;
const SUMMARY_MAX_TITLE = 40;
const SUMMARY_RESERVED_OUTPUT = 60;
// Same text as SUMMARY_SYSTEM in ai_summary.js (a test compares them). Only used to estimate tokens.
const SUMMARY_SYSTEM_TEXT = 'Write one plain English sentence, at most 30 words, that says what this program does for the person using it. No code, no lists, no quotes.';

function summaryEasyTitle(title, texts) {
    let e;
    try {
        e = typeof texts === 'function' ? texts(title) : (texts ? texts[title] : undefined);
    } catch (err) {
        e = undefined;
    }
    if (e && typeof e === 'object') e = e.easy;
    return (typeof e === 'string' && e.trim() ? e : String(title)).replace(/\s+/g, ' ').trim();
}

function summarySteps(graph, texts) {
    const nodes = (graph && graph.nodes) || [];
    return nodes.map((n, i) => ({ id: n.id, n: i + 1, easy: summaryEasyTitle(n.title, texts) }));
}

function summaryLinks(graph, steps) {
    const num = new Map(steps.map((s) => [s.id, s.n]));
    const seen = new Set();
    const out = [];
    ((graph && graph.edges) || []).forEach((e) => {
        const a = num.get(e && e.from && e.from.node);
        const b = num.get(e && e.to && e.to.node);
        if (a === undefined || b === undefined) return;
        const key = a + '>' + b;
        if (!seen.has(key)) { seen.add(key); out.push([a, b]); }
    });
    out.sort((x, y) => x[0] - y[0] || x[1] - y[1]);
    return out.map((p) => p[0] + '>' + p[1]);
}

// Text of at most 380 chars. Full form: "Steps: ...\nLinks: ...". When that is too long: steps only,
// listed while they fit, then "... and N more steps".
function buildSummaryInput(graph, texts) {
    const steps = summarySteps(graph, texts);
    if (!steps.length) return 'Steps: none';
    const items = steps.map((s) => s.n + ' ' + s.easy.slice(0, SUMMARY_MAX_TITLE));
    const links = summaryLinks(graph, steps);
    const full = 'Steps: ' + items.join('; ') + '\nLinks: ' + (links.length ? links.join('; ') : 'none');
    if (full.length <= SUMMARY_MAX_TEXT) return full;
    const all = 'Steps: ' + items.join('; ');
    if (all.length <= SUMMARY_MAX_TEXT) return all;
    let text = 'Steps:';
    let used = 0;
    for (let i = 0; i < items.length; i++) {
        const more = items.length - i - 1;
        const tail = more > 0 ? '; ... and ' + more + ' more steps' : '';
        const next = text + (i ? '; ' : ' ') + items[i];
        if (next.length + tail.length > SUMMARY_MAX_TEXT && i > 0) break;
        text = next;
        used = i + 1;
    }
    const left = items.length - used;
    return left > 0 ? text + '; ... and ' + left + ' more steps' : text;
}

// Sentence built by code when there is no AI answer. Always shown with the label
// "Written by the app, not AI". Step 1 (App Start) is not named when there are 3 or more steps.
function fallbackSentence(graph, texts) {
    const steps = summarySteps(graph, texts);
    const n = steps.length;
    if (n === 0) return 'This program has no steps.';
    if (n === 1) return 'This program has 1 step: ' + steps[0].easy + '.';
    const head = 'This program has ' + n + ' steps. ';
    const names = n >= 3 ? steps.slice(1) : steps; // names[0] is where the story starts
    const last = names[names.length - 1].easy;
    if (names.length === 2) return head + 'It starts with ' + names[0].easy + ' and ends with ' + last + '.';
    if (names.length === 3) return head + 'It starts with ' + names[0].easy + ', then ' + names[1].easy + ', and ends with ' + last + '.';
    const more = names.length - 3;
    return head + 'It starts with ' + names[0].easy + ', then ' + names[1].easy + ' and ' + more + ' more step' + (more === 1 ? '' : 's') + ', and ends with ' + last + '.';
}

// "Sending one small request, about N tokens." N = estimate of input (system + text) + 60 reserved output.
function summaryTokenEstimate(text) {
    return estimateTokens(SUMMARY_SYSTEM_TEXT) + estimateTokens(text) + SUMMARY_RESERVED_OUTPUT;
}

function summaryTokenLine(text, hasKey) {
    return hasKey ? 'Sending one small request, about ' + summaryTokenEstimate(text) + ' tokens.' : 'Nothing is sent.';
}

// Cache by graph signature (same request text and model -> same sentence, no second call).
function createSummaryCache() {
    const map = new Map();
    const keyOf = (text, modelId) => String(modelId) + '\n' + text;
    return {
        get: (text, modelId) => map.get(keyOf(text, modelId)),
        set: (text, modelId, sentence) => { map.set(keyOf(text, modelId), sentence); },
        size: () => map.size
    };
}

const SUMMARY_FALLBACK_REASONS = {
    no_key: 'no API key',
    bad_request: 'the request was not valid',
    timeout: 'no answer in 8 s',
    offline: 'could not reach the model',
    empty_reply: 'the model gave no sentence',
    too_large: 'the answer was too big',
    aborted: 'cancelled'
};

function summaryFailReason(code) {
    if (SUMMARY_FALLBACK_REASONS[code]) return SUMMARY_FALLBACK_REASONS[code];
    return /^http_\d+$/.test(String(code)) ? 'the model said ' + String(code).slice(5) : 'no answer';
}

// What the dialog box shows. state: {hasKey, cached, status, sentence, fallback, code, modelId}
// status: 'idle' | 'asking' | 'done' | 'failed'. Continue is enabled once any sentence is shown.
function summaryBoxState(s) {
    const st = s || {};
    if (st.cached) return { text: st.cached, label: 'Written by AI (' + st.modelId + ')', continueEnabled: true };
    if (!st.hasKey) return { text: st.fallback || '', label: 'Written by the app, not AI', reason: summaryFailReason('no_key'), continueEnabled: true };
    if (st.status === 'done' && st.sentence) return { text: st.sentence, label: 'Written by AI (' + st.modelId + ')', continueEnabled: true };
    if (st.status === 'failed') return { text: st.fallback || '', label: 'Written by the app, not AI', reason: summaryFailReason(st.code), continueEnabled: true };
    return { text: 'Asking the model...', label: '', continueEnabled: false };
}
