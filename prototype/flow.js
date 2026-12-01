// flow.js: the flow chart's data. Pure code, no DOM, no network, no AI (Visuallizer.md 3.1, 3.2).
//   buildFlowModel(graph, texts, issues, gaps) -> FlowModel      (same input -> same JSON, byte for byte)
//   flowSignature(graph, issues, gaps) -> string                 (cheap; ignores card positions)
// graph  = serializeGraph() shape: {nodes:[{id,title,role,settings,inputs,outputs}], edges:[{from:{node,port},to:{node,port}}], order:[id]}
// texts  = EXPLAIN-like map title -> {easy}; {} or missing entries fall back to the card title.
// issues = findGenerationIssues(...) result;  gaps = compileMainPy(graph).gaps
// shortcut: layers wrap at 2 boxes per row and crossings are not minimised; upgrade if the column gets wider.

const FLOW_BOX = { w: 136, h: 44, gapX: 16, gapY: 28, pad: 8, cols: 2 };

function flowClassLabel(cls) {
    try {
        if (typeof classInfo === 'function') {
            const info = classInfo(cls);
            if (info && info.label) return info.label;
        }
    } catch (e) { /* fall through to the plain class name */ }
    return cls || 'value';
}

function flowHash(text, seed) {
    let h = seed >>> 0;
    for (let i = 0; i < text.length; i++) {
        h ^= text.charCodeAt(i);
        h = Math.imul(h, 16777619) >>> 0;
    }
    return h.toString(16);
}

// Order ids + node settings + links + issue and gap kinds. Card x/y are not read, so dragging never changes it.
function flowSignature(graph, issues, gaps) {
    const parts = [];
    parts.push((graph.order || []).join(','));
    (graph.nodes || []).forEach(n => parts.push(n.id + '|' + n.title + '|' + JSON.stringify(n.settings || {})));
    (graph.edges || []).forEach(e => parts.push(e.from.node + '.' + e.from.port + '>' + e.to.node + '.' + e.to.port));
    (issues || []).forEach(i => parts.push('i:' + i.kind + '|' + (i.nodeID || '') + '|' + (i.portID || '')));
    (gaps || []).forEach(g => parts.push('g:' + (g.nodeIDs || []).join(',') + '|' + g.missing));
    const text = parts.join('\n');
    return text.length + '-' + flowHash(text, 2166136261) + flowHash(text, 33554467);
}

// Ports from serializeGraph() carry only an id: show it as words (line_total -> line total).
function flowPortLabel(s) { return String(s == null ? '' : s).replace(/_/g, ' ').trim(); }

// Cut at a word boundary and add "..." (full text stays in the List view).
function flowCut(s, max) {
    const t = String(s || '');
    if (t.length <= max) return t;
    const head = t.slice(0, max);
    const sp = head.lastIndexOf(' ');
    return (sp > 0 ? head.slice(0, sp) : head).replace(/[\s,;:.]+$/, '') + '...';
}

const FLOW_BADGE_RANK = { start_unlinked: 0, open_input: 1, order: 2, gap: 3 };

function buildFlowModel(graph, texts, issues, gaps) {
    texts = texts || {};
    issues = issues || [];
    gaps = gaps || [];
    const nodes = graph.nodes || [];
    const byId = new Map();
    nodes.forEach(n => byId.set(n.id, n));

    // Run order: graph.order first, then any card the order does not list.
    const seq = [];
    const seen = new Set();
    (graph.order || []).forEach(id => { if (byId.has(id) && !seen.has(id)) { seen.add(id); seq.push(id); } });
    nodes.forEach(n => { if (!seen.has(n.id)) { seen.add(n.id); seq.push(n.id); } });
    const step = new Map();
    seq.forEach((id, i) => step.set(id, i + 1));

    // Links: merge two links between the same pair and kind into one line.
    const merged = new Map();
    const conflictNodes = new Set();
    const linked = new Set();        // "a|b" for any link in either direction
    const incoming = new Map();      // node -> [merged edge] (control and data), for layers
    let linkCount = 0;
    (graph.edges || []).forEach(e => {
        const a = byId.get(e.from.node);
        const b = byId.get(e.to.node);
        if (!a || !b) return;
        linkCount++;
        const out = (a.outputs || []).find(p => p.id === e.from.port);
        const inp = (b.inputs || []).find(p => p.id === e.to.port);
        const control = e.from.port.charAt(0) === '_' || e.to.port.charAt(0) === '_' ||
            (out && out.class === 'control') || (inp && inp.class === 'control');
        const kind = control ? 'control' : 'data';
        const key = a.id + '|' + b.id + '|' + kind;
        let m = merged.get(key);
        if (!m) {
            m = { from: a.id, to: b.id, kind: kind, cls: control ? 'control' : ((out && out.class) || 'any'), labels: [] };
            merged.set(key, m);
        }
        if (!control) {
            const label = flowPortLabel((out && (out.name || out.id)) || e.from.port);
            if (m.labels.indexOf(label) === -1) m.labels.push(label);
        }
        linked.add(a.id + '|' + b.id);
        linked.add(b.id + '|' + a.id);
        if (step.get(a.id) > step.get(b.id)) conflictNodes.add(b.id);
    });
    const edges = Array.from(merged.values()).sort((x, y) =>
        (step.get(x.from) - step.get(y.from)) || (step.get(x.to) - step.get(y.to)) || (x.kind < y.kind ? -1 : x.kind > y.kind ? 1 : 0));
    edges.forEach(m => {
        if (!incoming.has(m.to)) incoming.set(m.to, []);
        incoming.get(m.to).push(m);
    });

    // Layers: 0 without an incoming link, else 1 + the deepest source; links against the run order are ignored.
    const layerOf = new Map();
    seq.forEach(id => {
        let layer = 0;
        (incoming.get(id) || []).forEach(m => {
            if (step.get(m.from) < step.get(id)) layer = Math.max(layer, layerOf.get(m.from) + 1);
        });
        layerOf.set(id, Math.min(layer, seq.length));
    });
    const layers = [];
    seq.forEach(id => {
        const l = layerOf.get(id);
        while (layers.length <= l) layers.push([]);
        layers[l].push(id);   // seq is already in step order
    });

    // Boxes: 2 per row, rows stack top to bottom, layers one after another.
    const B = FLOW_BOX;
    const pos = new Map();
    let row = 0;
    let maxCols = 1;
    layers.forEach(list => {
        list.forEach((id, i) => {
            const col = i % B.cols;
            const r = row + Math.floor(i / B.cols);
            maxCols = Math.max(maxCols, col + 1);
            pos.set(id, { col: col, x: B.pad + col * (B.w + B.gapX), y: B.pad + r * (B.h + B.gapY) });
        });
        row += Math.ceil(list.length / B.cols);
    });

    // Badges and banner
    const badges = new Map();
    const banner = [];
    const addBadge = (id, kind, text) => {
        if (!byId.has(id)) return;
        if (!badges.has(id)) badges.set(id, []);
        const list = badges.get(id);
        if (!list.some(b => b.kind === kind && b.text === text)) list.push({ kind: kind, text: text });
    };
    issues.forEach(i => {
        if (i.kind === 'no_start') banner.push('There is no App Start card.');
        else if (i.kind === 'no_end') banner.push('There is no App End card.');
        else if (i.kind === 'start_unlinked') addBadge(i.nodeID, 'start_unlinked', 'Nothing starts from here');
        else if (i.kind === 'open_input') {
            const node = byId.get(i.nodeID);
            const p = node && (node.inputs || []).find(x => x.id === i.portID);
            const name = flowPortLabel((p && (p.name || p.id)) || i.portID) || 'input';
            addBadge(i.nodeID, 'open_input', 'Needs: ' + name + ' (' + flowClassLabel(p && p.class) + ')');
        }
    });
    conflictNodes.forEach(id => addBadge(id, 'order', 'Runs before its input'));
    gaps.forEach(g => {
        const text = 'App cannot wire: ' + flowCut(g.missing, 60);
        if (g.nodeIDs && g.nodeIDs.length) g.nodeIDs.forEach(id => addBadge(id, 'gap', text));
        else banner.push(String(g.card || 'Program') + ': ' + flowCut(g.missing, 60));
    });

    // Steps that follow only from the run order get a "then" link.
    let endHasControlIn = new Set();
    edges.forEach(m => { if (m.kind === 'control') endHasControlIn.add(m.to); });
    for (let i = 0; i + 1 < seq.length; i++) {
        const a = seq[i], b = seq[i + 1];
        if (linked.has(a + '|' + b)) continue;
        if (byId.get(b).role === 'end' && endHasControlIn.has(b)) continue;
        edges.push({ from: a, to: b, kind: 'then', cls: 'then', labels: [] });
    }

    // Plain sentences (the List view)
    const dataIn = new Map();
    edges.forEach(m => {
        if (m.kind !== 'data') return;
        if (!dataIn.has(m.to)) dataIn.set(m.to, []);
        dataIn.get(m.to).push(m);
    });
    const outNodes = [];
    const text = [];
    let issueCount = banner.length;
    seq.forEach(id => {
        const n = byId.get(id);
        const t = texts[n.title];
        const easy = (t && t.easy) || n.title;
        const kind = n.role === 'start' ? 'start' : n.role === 'end' ? 'end' : n.role === 'trigger' ? 'trigger' : 'step';
        const p = pos.get(id);
        const list = (badges.get(id) || []).slice().sort((x, y) => FLOW_BADGE_RANK[x.kind] - FLOW_BADGE_RANK[y.kind]);
        issueCount += list.length;
        outNodes.push({ id: id, step: step.get(id), title: n.title, easy: easy, kind: kind, layer: layerOf.get(id), col: p.col,
            x: p.x, y: p.y, w: B.w, h: B.h, badges: list });
        let line = 'Step ' + step.get(id) + ': ' + easy + '.';
        if (kind === 'start') line += ' The app starts here.';
        if (kind === 'end') line += ' The app finishes here.';
        (dataIn.get(id) || []).forEach(m => {
            line += ' Uses ' + (m.labels.join(', ') || 'a value') + ' from step ' + step.get(m.from) + '.';
        });
        list.forEach(b => { line += ' Problem: ' + b.text + '.'; });
        text.push(line);
    });

    return {
        version: 1,
        signature: flowSignature(graph, issues, gaps),
        banner: banner,
        nodes: outNodes,
        edges: edges.map(m => ({ from: m.from, to: m.to, kind: m.kind, cls: m.cls, label: m.labels.join(', ') })),
        width: B.pad + maxCols * (B.w + B.gapX),
        height: B.pad + row * (B.h + B.gapY),
        text: text,
        counts: { steps: seq.length, links: linkCount, issues: issueCount }
    };
}
