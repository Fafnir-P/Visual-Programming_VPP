// ============================================================================
// METER: token estimate and generation wait time
// ============================================================================
// Pure functions, no network, no DOM. Two things are kept apart:
//   - "generation wait": time between startGeneration() and endGeneration() (the model call).
//   - "task completion time": first card placed -> preview accepted. NOT measured here (out of scope);
//     only the field names are reserved in TASK_TIME_FIELDS.
// Token numbers are never invented: with no usage recorded the summary says 'uncertain' and
// the token fields are null, not 0.

const TASK_TIME_FIELDS = ['firstCardPlacedAt', 'previewAcceptedAt'];

let meterState = { usage: [], waits: [], summaryWaits: [], startedAt: null };

function resetMeter() {
    meterState = { usage: [], waits: [], summaryWaits: [], startedAt: null };
}

// Estimate only: about 4 characters per token. Real counts come from the model reply.
function estimateTokens(text) {
    return Math.ceil(String(text === undefined || text === null ? '' : text).length / 4);
}

function startGeneration(now) {
    meterState.startedAt = now === undefined ? Date.now() : now;
}

function endGeneration(now) {
    if (meterState.startedAt === null) return null;
    const end = now === undefined ? Date.now() : now;
    const ms = Math.max(0, end - meterState.startedAt);
    meterState.waits.push(ms);
    meterState.startedAt = null;
    return ms;
}

// Wait time that is measured outside startGeneration/endGeneration (the summary call reports its own).
// 'generation' joins the same list endGeneration uses; 'summary' is kept apart.
function recordWait(purpose, ms) {
    if (typeof ms !== 'number' || !isFinite(ms) || ms < 0) return;
    (purpose === 'summary' ? meterState.summaryWaits : meterState.waits).push(ms);
}

// usage: {input, output, estimated, purpose, status}. purpose: 'generation' (default) or 'summary'.
// status: 'done' (default) or 'abandoned' (the user pressed Go back; the record is kept).
// usage numbers: estimated true -> 'estimate'; otherwise 'reported' (numbers
// from the model reply). A missing or non-numeric count makes the record 'uncertain'.
function recordUsage(usage) {
    const u = usage || {};
    const purpose = u.purpose === 'summary' ? 'summary' : 'generation';
    const status = u.status === 'abandoned' ? 'abandoned' : 'done';
    const good = (n) => typeof n === 'number' && isFinite(n) && n >= 0;
    if (!good(u.input) || !good(u.output)) {
        meterState.usage.push({ accounting: 'uncertain', input: null, output: null, purpose: purpose, status: status });
        return;
    }
    const rec = { accounting: u.estimated ? 'estimate' : 'reported', input: u.input, output: u.output, purpose: purpose, status: status };
    if (typeof u.note === 'string' && u.note) rec.note = u.note;
    meterState.usage.push(rec);
}

function sumRecords(recs, waits) {
    let accounting = 'uncertain';
    let input = null;
    let output = null;
    if (recs.length && recs.every((r) => r.accounting !== 'uncertain')) {
        accounting = recs.every((r) => r.accounting === 'reported') ? 'reported' : 'estimate';
        input = recs.reduce((a, r) => a + r.input, 0);
        output = recs.reduce((a, r) => a + r.output, 0);
    }
    return {
        input: input,
        output: output,
        calls: recs.length,
        abandoned: recs.filter((r) => r.status === 'abandoned').length,
        accounting: accounting,
        waitMs: waits.length ? waits.reduce((a, b) => a + b, 0) : null
    };
}

// The top-level fields describe generation only (as before). Summary numbers are in byPurpose.summary.
function summary() {
    const gen = meterState.usage.filter((r) => r.purpose !== 'summary');
    const sum = meterState.usage.filter((r) => r.purpose === 'summary');
    const g = sumRecords(gen, meterState.waits);
    const s = sumRecords(sum, meterState.summaryWaits);
    // allTokens: a purpose with no calls adds 0; a purpose with an uncertain call makes it null.
    let allTokens = null;
    if ((g.calls || s.calls) && (!g.calls || g.input !== null) && (!s.calls || s.input !== null)) {
        allTokens = (g.input === null ? 0 : g.input + g.output) + (s.input === null ? 0 : s.input + s.output);
    }
    return {
        inputTokens: g.input,
        outputTokens: g.output,
        totalTokens: g.input === null ? null : g.input + g.output,
        waitMs: g.waitMs,
        accounting: g.accounting,
        note: gen.length && gen.every((r) => r.note) ? gen[0].note : null,
        byPurpose: { summary: s, generation: g },
        allTokens: allTokens
    };
}