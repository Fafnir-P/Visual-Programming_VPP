// flowview.js: draws a FlowModel (flow.js) inside one element. No fetch, no IPC, no model call.
//   mountFlow(el, handlers) -> { render(model, selectedID), destroy() }
//   handlers = { onSelect(nodeID), onCollapse?(collapsed) }
// Boxes are <button>s over one <svg> of lines. Text is set with textContent only.
// Rebuilds only when model.signature changes; otherwise only the selected box moves.

const FLOW_SVG_NS = 'http://www.w3.org/2000/svg';
let flowMountCount = 0;

function mountFlow(el, handlers) {
    handlers = handlers || {};
    const doc = el.ownerDocument || document;
    const uid = 'flow' + (++flowMountCount);
    let lastSignature = null;
    let lastModel = null;
    let selected = null;
    let view = 'chart';
    const boxes = new Map();      // nodeID -> button
    let stepIds = [];

    const make = (tag, cls, text) => {
        const e = doc.createElement(tag);
        if (cls) e.className = cls;
        if (text !== undefined) e.textContent = text;
        return e;
    };
    const svgEl = (tag, attrs) => {
        const e = doc.createElementNS(FLOW_SVG_NS, tag);
        Object.keys(attrs || {}).forEach(k => e.setAttribute(k, attrs[k]));
        return e;
    };

    el.classList.add('flow-root');
    const head = make('div', 'flow-head');
    head.appendChild(make('h2', 'flow-title', 'What your program does, step by step'));
    const chartBtn = make('button', 'flow-tab', 'Chart');
    const listBtn = make('button', 'flow-tab', 'List');
    const collapseBtn = make('button', 'flow-tab flow-collapse', 'Hide');
    [chartBtn, listBtn, collapseBtn].forEach(b => b.setAttribute('type', 'button'));
    head.appendChild(chartBtn);
    head.appendChild(listBtn);
    head.appendChild(collapseBtn);
    const bannerEl = make('div', 'flow-banner');
    bannerEl.setAttribute('role', 'status');
    const body = make('div', 'flow-body');
    const chartEl = make('div', 'flow-chart');
    const listEl = make('ol', 'flow-list');
    const emptyEl = make('p', 'flow-empty', 'Add cards to the canvas to see the steps here.');
    const legend = make('ul', 'flow-legend');
    ['Solid arrow: runs next', 'Coloured line: passes data', 'Dotted: then (run order)', 'Arrow keys follow step numbers']
        .forEach(t => legend.appendChild(make('li', '', t)));
    body.appendChild(chartEl);
    body.appendChild(listEl);
    body.appendChild(emptyEl);
    el.appendChild(head);
    el.appendChild(bannerEl);
    el.appendChild(body);
    el.appendChild(legend);

    function setView(next) {
        view = next;
        chartEl.hidden = view !== 'chart';
        listEl.hidden = view !== 'list';
        chartBtn.setAttribute('aria-pressed', String(view === 'chart'));
        listBtn.setAttribute('aria-pressed', String(view === 'list'));
    }
    chartBtn.addEventListener('click', () => setView('chart'));
    listBtn.addEventListener('click', () => setView('list'));
    let collapsed = false;
    collapseBtn.addEventListener('click', () => {
        collapsed = !collapsed;
        body.hidden = collapsed;
        legend.hidden = collapsed;
        bannerEl.hidden = collapsed;
        collapseBtn.textContent = collapsed ? 'Show' : 'Hide';
        if (handlers.onCollapse) handlers.onCollapse(collapsed);
    });
    setView('chart');

    function colourOf(cls) {
        try {
            if (typeof PORT_CLASSES !== 'undefined' && PORT_CLASSES[cls]) return PORT_CLASSES[cls].color;
        } catch (e) { /* use grey */ }
        return '#888888';
    }

    function edgePath(edge, byId, width) {
        const a = byId.get(edge.from), b = byId.get(edge.to);
        if (edge.kind === 'then') {          // short dotted rail on the left edge
            return 'M 4 ' + (a.y + a.h / 2) + ' L 4 ' + (b.y + b.h / 2);
        }
        const sx = a.x + a.w / 2, sy = a.y + a.h;
        const tx = b.x + b.w / 2, ty = b.y;
        if (ty > sy) {
            const my = (sy + ty) / 2;
            return 'M ' + sx + ' ' + sy + ' C ' + sx + ' ' + my + ' ' + tx + ' ' + my + ' ' + tx + ' ' + ty;
        }
        // Same row or upward (only a link against the run order): go around the right side.
        const rx = width - 3;
        return 'M ' + (a.x + a.w) + ' ' + (a.y + a.h / 2) + ' C ' + rx + ' ' + (a.y + a.h / 2) + ' ' + rx + ' ' +
            (b.y + b.h / 2) + ' ' + (b.x + b.w) + ' ' + (b.y + b.h / 2);
    }

    function build(model) {
        boxes.clear();
        chartEl.textContent = '';
        listEl.textContent = '';
        bannerEl.textContent = model.banner.join(' ');
        bannerEl.hidden = collapsed || model.banner.length === 0;
        emptyEl.hidden = model.nodes.length > 0;
        stepIds = model.nodes.map(n => n.id);

        const svg = svgEl('svg', { width: model.width, height: model.height, viewBox: '0 0 ' + model.width + ' ' + model.height });
        svg.setAttribute('class', 'flow-svg');
        svg.setAttribute('role', 'img');
        svg.setAttribute('aria-label', 'Flow chart: ' + model.counts.steps + ' steps, ' + model.counts.issues + ' problems');
        const defs = svgEl('defs');
        const classes = new Set(['dark']);
        model.edges.forEach(e => { if (e.kind === 'data') classes.add(e.cls); });
        classes.forEach(c => {
            const marker = svgEl('marker', { id: uid + '-' + c, markerWidth: 8, markerHeight: 8, refX: 7, refY: 4, orient: 'auto' });
            marker.appendChild(svgEl('path', { d: 'M 0 0 L 8 4 L 0 8 z', fill: c === 'dark' ? '#222222' : colourOf(c) }));
            defs.appendChild(marker);
        });
        svg.appendChild(defs);
        const byId = new Map();
        model.nodes.forEach(n => byId.set(n.id, n));
        model.edges.forEach(e => {
            const control = e.kind === 'control', data = e.kind === 'data';
            const key = control ? 'dark' : e.cls;
            const path = svgEl('path', {
                d: edgePath(e, byId, model.width), fill: 'none',
                stroke: control ? '#222222' : data ? colourOf(e.cls) : '#999999',
                'stroke-width': control ? 2 : 1,
                'marker-end': e.kind === 'then' ? '' : 'url(#' + uid + '-' + key + ')'
            });
            if (e.kind === 'then') path.setAttribute('stroke-dasharray', '2 3');
            path.setAttribute('class', 'flow-edge flow-' + e.kind);
            if (e.label) {
                const t = svgEl('title');
                t.textContent = e.label;
                path.appendChild(t);
            }
            svg.appendChild(path);
        });
        chartEl.appendChild(svg);
        chartEl.style.width = model.width + 'px';
        chartEl.style.height = model.height + 'px';

        model.nodes.forEach((n, i) => {
            const box = make('button', 'flow-box flow-' + n.kind);
            box.setAttribute('type', 'button');
            box.setAttribute('data-node', n.id);
            box.setAttribute('tabindex', i === 0 ? '0' : '-1');
            box.style.left = n.x + 'px';
            box.style.top = n.y + 'px';
            box.style.width = n.w + 'px';
            box.style.height = n.h + 'px';
            box.appendChild(make('span', 'flow-step', String(n.step)));
            box.appendChild(make('span', 'flow-name', n.easy));
            if (n.badges.length) {
                const extra = n.badges.length > 1 ? ' (+' + (n.badges.length - 1) + ')' : '';
                const bd = make('span', 'flow-badge', n.badges[0].text + extra);
                bd.setAttribute('title', n.badges.map(b => b.text).join('; '));
                box.appendChild(bd);
            }
            box.setAttribute('aria-label', 'Step ' + n.step + ': ' + n.easy + (n.badges.length ? '. Problem: ' + n.badges[0].text : ''));
            box.setAttribute('title', n.badges.length ? n.title + ' - ' + n.badges.map(b => b.text).join('; ') : n.title);
            box.addEventListener('click', () => { if (handlers.onSelect) handlers.onSelect(n.id); });
            box.addEventListener('keydown', ev => onBoxKey(ev, n.id));
            boxes.set(n.id, box);
            chartEl.appendChild(box);
        });

        model.text.forEach((line, i) => {
            const li = make('li', 'flow-item');
            const b = make('button', 'flow-item-btn', line);
            b.setAttribute('type', 'button');
            b.addEventListener('click', () => { if (handlers.onSelect) handlers.onSelect(model.nodes[i].id); });
            li.appendChild(b);
            listEl.appendChild(li);
        });
    }

    function onBoxKey(ev, id) {
        const i = stepIds.indexOf(id);
        let to = -1;
        if (ev.key === 'ArrowDown' || ev.key === 'ArrowRight') to = Math.min(i + 1, stepIds.length - 1);
        else if (ev.key === 'ArrowUp' || ev.key === 'ArrowLeft') to = Math.max(i - 1, 0);
        else if (ev.key === 'Escape') { boxes.get(id).blur(); return; }
        if (to < 0) return;
        if (ev.preventDefault) ev.preventDefault();
        boxes.forEach((b, k) => b.setAttribute('tabindex', k === stepIds[to] ? '0' : '-1'));
        boxes.get(stepIds[to]).focus();
    }

    function mark() {
        boxes.forEach((b, id) => {
            if (id === selected) b.classList.add('selected'); else b.classList.remove('selected');
        });
    }

    return {
        render(model, selectedID) {
            selected = selectedID === undefined ? null : selectedID;
            if (!lastModel || model.signature !== lastSignature) {
                build(model);
                lastSignature = model.signature;
                lastModel = model;
            }
            mark();
        },
        destroy() {
            el.textContent = '';
            el.classList.remove('flow-root');
            boxes.clear();
            lastModel = null;
            lastSignature = null;
        }
    };
}
