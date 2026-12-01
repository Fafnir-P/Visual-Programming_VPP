// ============================================================================
// EXPLAIN VIEW (WP3): 2 s hover card with the professional explanation of a card.
// Visuallizer.md section 3.7. No network, storage or model work happens here.
//
// Globals: createHoverController, placeExplainCard, explainSections, mountExplain.
//
// Markup contract for WP5: a source element (sidebar item or canvas card) carries
//   data-explain-key="cat:<catalogID>" or "node:<nodeID>"   (never a DOM reference)
//   data-explain-title="<technical card title>"             (the getExplain argument)
// Key hooks for WP5's handleKeyDown: handle = mountExplain(...); handle.handleKey(event)
//   returns true when it used the key (Esc while open, ? or F1 on a known card).
//   Drag/press hooks: handle.cancel('dragstart'), handle.cancel('pointerdown').
// ============================================================================
(function (root) {
    'use strict';

    var DEFAULTS = { delay: 2000, longPress: 700, grace: 300 };
    // Reasons that also close an open card. Others (wheel, scroll, key) only stop a pending timer.
    var CLOSING = { pointerdown: 1, dragstart: 1, dialog: 1, blur: 1, click: 1, escape: 1, close: 1 };

    // ---- Pure hover state machine ------------------------------------------
    // o: { delay (ms or function; 0 = off), longPress, grace, setTimer(fn, ms), clearTimer(id),
    //      onOpen(key, rect, info), onClose(key, reason), exists(key), reducedMotion() }
    function createHoverController(o) {
        o = o || {};
        var setT = o.setTimer || function (f, ms) { return setTimeout(f, ms); };
        var clearT = o.clearTimer || function (id) { clearTimeout(id); };
        var longPressMs = o.longPress === undefined ? DEFAULTS.longPress : o.longPress;
        var graceMs = o.grace === undefined ? DEFAULTS.grace : o.grace;
        var pending = null;   // { key, rect, timer }
        var graceTimer = null;
        var openKey = null;
        var overCard = false;
        var current = null;   // { key, rect }: last hovered or focused source, for ? and F1

        function delayMs() {
            var d = typeof o.delay === 'function' ? o.delay() : (o.delay === undefined ? DEFAULTS.delay : o.delay);
            return typeof d === 'number' && d > 0 ? d : 0;
        }
        function clearPending() { if (pending) { clearT(pending.timer); pending = null; } }
        function clearGrace() { if (graceTimer !== null) { clearT(graceTimer); graceTimer = null; } }
        function startGrace() {
            clearGrace();
            graceTimer = setT(function () {
                graceTimer = null;
                if (!overCard) doClose('leave');
            }, graceMs);
        }
        function doClose(reason) {
            if (openKey === null) return;
            var k = openKey;
            openKey = null;
            overCard = false;
            clearGrace();
            if (o.onClose) o.onClose(k, reason);
        }
        function doOpen(key, rect) {
            clearPending();
            clearGrace();
            if (openKey === key) return;
            if (openKey !== null) doClose('switch');
            openKey = key;
            if (o.onOpen) o.onOpen(key, rect, { reducedMotion: !!(o.reducedMotion && o.reducedMotion()) });
        }
        function schedule(key, rect, ms) {
            clearPending();
            var p = { key: key, rect: rect, timer: null };
            p.timer = setT(function () {
                if (pending !== p) return;
                pending = null;
                if (o.exists && !o.exists(key)) return;   // source gone: never open
                doOpen(key, rect);
            }, ms);
            pending = p;
        }
        function begin(key, rect) {
            current = { key: key, rect: rect };
            var d = delayMs();
            if (!d) return;
            if (openKey === key) { clearGrace(); return; }
            if (pending && pending.key === key) { pending.rect = rect || pending.rect; return; }
            if (openKey !== null) doClose('switch');
            schedule(key, rect, d);
        }
        function end(key) {
            if (pending && pending.key === key) clearPending();
            if (current && current.key === key) current = null;
            if (openKey === key && !overCard) startGrace();
        }

        return {
            enter: begin,
            leave: end,
            focus: begin,
            blur: function (key) {
                if (pending && pending.key === key) clearPending();
                if (current && current.key === key) current = null;
                if (openKey === key && !overCard) doClose('blur');
            },
            enterCard: function () { overCard = true; clearGrace(); },
            leaveCard: function () { overCard = false; if (openKey !== null) startGrace(); },
            cancel: function (reason) {
                clearPending();
                if (CLOSING[reason]) doClose(reason);
            },
            // Touch: hold for longPress ms; release or move stops it.
            press: function (key, rect) {
                current = { key: key, rect: rect };
                if (!(delayMs() > 0)) return;
                schedule(key, rect, longPressMs);
            },
            release: function (key) { if (pending && pending.key === key) clearPending(); },
            // Returns true when the key was used (Esc while open, ? or F1 with a known source).
            key: function (name, key, rect) {
                if (name === 'Escape' || name === 'Esc') {
                    clearPending();
                    if (openKey === null) return false;
                    doClose('escape');
                    return true;
                }
                if (name === '?' || name === 'F1') {
                    var k = key !== undefined && key !== null ? key : (current ? current.key : null);
                    if (k === null) return false;
                    doOpen(k, rect || (current && current.key === k ? current.rect : undefined));
                    return true;
                }
                clearPending();   // any other key stops a pending open
                return false;
            },
            closeNow: function (reason) { clearPending(); doClose(reason || 'close'); },
            isOpen: function () { return openKey !== null; },
            openKey: function () { return openKey; },
            hasPending: function () { return pending !== null; },
            destroy: function () { clearPending(); clearGrace(); doClose('destroy'); }
        };
    }

    // ---- Pure placement ------------------------------------------------------
    // Rects are { left, top, width, height }. Returns { left, top, width, height, side }.
    // Source in the left half of the canvas (or left of it, e.g. the sidebar): card goes in the right half.
    // Otherwise it goes in the left half. Top follows the source and is clamped to the viewport.
    // shortcut: if a half is narrower than minWidth the card shrinks to minWidth and may overlap the source.
    function placeExplainCard(sourceRect, canvasRect, cardSize, opts) {
        opts = opts || {};
        var maxW = opts.maxWidth || 520;
        var minW = opts.minWidth || 240;
        var gap = opts.gap === undefined ? 12 : opts.gap;
        var vh = opts.viewportHeight || (canvasRect.top + canvasRect.height);
        var vtop = opts.viewportTop || 0;
        var maxH = Math.floor(vh * 0.7);
        var cX = canvasRect.left + canvasRect.width / 2;
        var sCenter = sourceRect.left + sourceRect.width / 2;
        var side = sCenter < cX ? 'right' : 'left';
        var cardW = Math.min(maxW, cardSize.width || maxW);
        var cardH = Math.min(maxH, cardSize.height || maxH);
        var left;
        if (side === 'right') {
            var from = Math.max(cX, sourceRect.left + sourceRect.width + gap);
            var room = canvasRect.left + canvasRect.width - gap - from;
            cardW = Math.max(minW, Math.min(cardW, room));
            left = from;
            if (left + cardW > canvasRect.left + canvasRect.width) left = Math.max(canvasRect.left, canvasRect.left + canvasRect.width - cardW);
        } else {
            var to = Math.min(cX, sourceRect.left - gap);
            var room2 = to - (canvasRect.left + gap);
            cardW = Math.max(minW, Math.min(cardW, room2));
            left = Math.max(canvasRect.left, to - cardW);
        }
        var top = Math.min(sourceRect.top, vtop + vh - cardH - gap);
        top = Math.max(vtop + gap, top);
        return { left: Math.round(left), top: Math.round(top), width: Math.round(cardW), height: Math.round(cardH), side: side };
    }

    // ---- Pure content: ExplainView -> plain section data -----------------------
    function portLine(p) {
        var bits = [p.label || p.cls || ''];
        if (p.colour) bits.push(p.colour);
        if (p.required === false) bits.push('optional');
        if (p.several) bits.push('several links');
        return { text: p.name + ': ' + bits.filter(Boolean).join(', '), colour: p.colour || '' };
    }
    function explainSections(v) {
        if (!v) return null;
        var sections = [];
        function add(name, lines) { if (lines && lines.length) sections.push({ name: name, lines: lines }); }
        add('What it does', v.purpose ? [{ text: v.purpose }] : []);
        add('Inputs', (v.inputs || []).map(portLine));
        add('Outputs', (v.outputs || []).map(portLine));
        add('Settings', (v.settings || []).map(function (s) {
            return { text: s.name + (s.default !== undefined && s.default !== '' ? ' (default ' + s.default + ')' : '') + (s.required ? ', required' : '') };
        }));
        add('Can go wrong', (v.errors || []).map(function (e) { return { text: e }; }));
        add('Side effects', (v.effects || []).map(function (e) { return { text: e }; }));
        var run = [];
        if (v.phase) run.push({ text: 'Runs: ' + v.phase });
        if (typeof v.idempotent === 'boolean') run.push({ text: v.idempotent ? 'Safe to run twice' : 'Running twice changes the result' });
        add('When it runs', run);
        return {
            heading: v.title || '',
            sub: [v.easy, [v.category, v.group].filter(Boolean).join(' / ')].filter(Boolean).join(' - '),
            sections: sections
        };
    }

    // ---- DOM layer (thin; checked by hand in Electron, smoke-tested with a fake DOM) ----
    function fillCard(doc, el, content, titleId) {
        var closeBtn = el.__close;
        el.textContent = '';
        el.appendChild(closeBtn);
        var h = doc.createElement('h2');
        h.id = titleId;
        h.textContent = content.heading;
        el.appendChild(h);
        if (content.sub) {
            var sub = doc.createElement('p');
            sub.className = 'ex-easy';
            sub.textContent = content.sub;
            el.appendChild(sub);
        }
        content.sections.forEach(function (s) {
            var h3 = doc.createElement('h3');
            h3.textContent = s.name;
            el.appendChild(h3);
            if (s.lines.length === 1 && s.name === 'What it does') {
                var p = doc.createElement('p');
                p.textContent = s.lines[0].text;
                el.appendChild(p);
                return;
            }
            var ul = doc.createElement('ul');
            s.lines.forEach(function (l) {
                var li = doc.createElement('li');
                if (l.colour) {
                    var dot = doc.createElement('span');
                    dot.className = 'ex-dot';
                    dot.style.background = l.colour;
                    li.appendChild(dot);
                }
                var t = doc.createElement('span');
                t.textContent = l.text;
                li.appendChild(t);
                ul.appendChild(li);
            });
            el.appendChild(ul);
        });
    }

    // mountExplain(rootEl, { getExplain(title), getSettings() -> {hoverDelayMs, hoverEnabled}, document, window,
    //                        getCanvasRect(), setTimer, clearTimer, bindKeys })
    //   -> { wire(containers), destroy(), handleKey(event), cancel(reason), controller, element }
    function mountExplain(rootEl, opts) {
        opts = opts || {};
        var doc = opts.document || rootEl.ownerDocument || root.document;
        var win = opts.window || root;
        var getExplain = opts.getExplain;
        var getSettings = opts.getSettings || function () { return {}; };
        var titles = {};          // key -> technical title, updated on every enter or focus
        var containers = [];
        var listeners = [];       // [target, type, fn, capture]
        var openSource = null;    // element that got aria-describedby

        var el = doc.createElement('section');
        el.id = 'explainCard';
        el.setAttribute('role', 'region');
        el.setAttribute('aria-labelledby', 'explainTitle');
        el.hidden = true;
        var closeBtn = doc.createElement('button');
        closeBtn.className = 'ex-close';
        closeBtn.setAttribute('type', 'button');
        closeBtn.setAttribute('aria-label', 'Close explanation');
        closeBtn.textContent = '\u00d7';
        el.__close = closeBtn;
        el.appendChild(closeBtn);
        rootEl.appendChild(el);

        function listen(target, type, fn, capture) {
            target.addEventListener(type, fn, !!capture);
            listeners.push([target, type, fn, !!capture]);
        }
        function delay() {
            var s = getSettings() || {};
            if (s.hoverEnabled === false) return 0;
            var d = s.hoverDelayMs;
            return typeof d === 'number' ? d : DEFAULTS.delay;
        }
        function findSource(key) {
            for (var i = 0; i < containers.length; i++) {
                var nodes = containers[i].querySelectorAll ? containers[i].querySelectorAll('[data-explain-key]') : [];
                for (var j = 0; j < nodes.length; j++) {
                    if (nodes[j].getAttribute('data-explain-key') === key) return nodes[j];
                }
            }
            return null;
        }
        function reduced() {
            return !!(win.matchMedia && win.matchMedia('(prefers-reduced-motion: reduce)').matches);
        }

        var controller = createHoverController({
            delay: delay,
            setTimer: opts.setTimer,
            clearTimer: opts.clearTimer,
            reducedMotion: reduced,
            exists: function (key) { return !!findSource(key); },
            onOpen: function (key, rect, info) {
                var view = getExplain ? getExplain(titles[key]) : null;
                var content = explainSections(view);
                if (!content) { controller.closeNow('empty'); return; }
                fillCard(doc, el, content, 'explainTitle');
                el.classList.toggle('reduced-motion', !!info.reducedMotion);
                el.hidden = false;
                var src = findSource(key);
                var srcRect = (src && src.getBoundingClientRect) ? src.getBoundingClientRect() : rect;
                if (srcRect) {
                    var canvasRect = opts.getCanvasRect ? opts.getCanvasRect() : rootEl.getBoundingClientRect();
                    var pos = placeExplainCard(srcRect, canvasRect,
                        { width: el.offsetWidth || 520, height: el.scrollHeight || el.offsetHeight || 400 },
                        { viewportHeight: win.innerHeight || canvasRect.top + canvasRect.height });
                    el.style.left = pos.left + 'px';
                    el.style.top = pos.top + 'px';
                    el.style.width = pos.width + 'px';
                    el.style.maxHeight = pos.height + 'px';
                }
                if (openSource && openSource.removeAttribute) openSource.removeAttribute('aria-describedby');
                openSource = src;
                if (src) src.setAttribute('aria-describedby', 'explainCard');
                el.classList.add('open');
            },
            onClose: function () {
                el.classList.remove('open');
                el.hidden = true;
                if (openSource && openSource.removeAttribute) openSource.removeAttribute('aria-describedby');
                openSource = null;
            }
        });

        function keyOf(target) {
            var n = target && target.closest ? target.closest('[data-explain-key]') : null;
            if (!n) return null;
            var key = n.getAttribute('data-explain-key');
            titles[key] = n.getAttribute('data-explain-title') || titles[key];
            return { key: key, node: n };
        }
        function rectOf(n) { return n.getBoundingClientRect ? n.getBoundingClientRect() : undefined; }
        function inside(node, other) { return !!(node && other && node.contains && node.contains(other)); }

        function onOver(e) {
            var hit = keyOf(e.target);
            if (!hit) return;
            if (e.relatedTarget && inside(hit.node, e.relatedTarget)) return;   // moved within the same source
            if (e.pointerType === 'touch') return;
            controller.enter(hit.key, rectOf(hit.node));
        }
        function onOut(e) {
            if (e.target && e.target.isConnected === false) return;   // render() removed it: not a real pointer exit
            var hit = keyOf(e.target);
            if (!hit) return;
            if (e.relatedTarget && inside(hit.node, e.relatedTarget)) return;
            controller.leave(hit.key);
        }
        // True from pointerdown to pointerup/cancel/key: a focusin in that window comes from the mouse, not Tab.
        var pointerHeld = false;
        function onFocusIn(e) {
            if (pointerHeld) return;   // mouse press or drag focuses the card; only keyboard focus opens the explain card
            var hit = keyOf(e.target); if (hit) controller.focus(hit.key, rectOf(hit.node));
        }
        function onFocusOut(e) { if (e.target && e.target.isConnected === false) return; var hit = keyOf(e.target); if (hit) controller.blur(hit.key); }
        function onPointerDown(e) {
            if (e.target && el.contains && el.contains(e.target)) return;   // reading the card is not a click elsewhere
            pointerHeld = true;
            var hit = keyOf(e.target);
            if (e.pointerType === 'touch' && hit) { controller.press(hit.key, rectOf(hit.node)); return; }
            controller.cancel('pointerdown');
        }
        function onPointerUp(e) { pointerHeld = false; var hit = keyOf(e.target); if (hit) controller.release(hit.key); }

        function typingTarget(t) {
            if (!t) return false;
            var tag = (t.tagName || '').toUpperCase();
            return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || !!t.isContentEditable;
        }
        function handleKey(e) {
            pointerHeld = false;
            if (typingTarget(e.target) && e.key !== 'Escape') { controller.cancel('key'); return false; }
            var hit = keyOf(e.target);
            var used = controller.key(e.key, hit ? hit.key : undefined, hit ? rectOf(hit.node) : undefined);
            if (used && e.preventDefault) e.preventDefault();
            return used;
        }

        el.__close.addEventListener('click', function () { controller.closeNow('close'); });
        el.addEventListener('pointerenter', function () { controller.enterCard(); });
        el.addEventListener('pointerleave', function () { controller.leaveCard(); });

        listen(doc, 'pointerdown', onPointerDown, true);
        listen(doc, 'pointerup', onPointerUp, true);
        listen(doc, 'pointercancel', onPointerUp, true);
        listen(doc, 'wheel', function () { controller.cancel('wheel'); }, true);
        listen(doc, 'scroll', function (e) { if (e.target !== el) controller.cancel('scroll'); }, true);
        listen(doc, 'dragstart', function () { pointerHeld = true; controller.cancel('dragstart'); }, true);
        listen(win, 'blur', function () { controller.cancel('blur'); }, false);
        if (opts.bindKeys !== false) listen(doc, 'keydown', handleKey, true);

        return {
            element: el,
            controller: controller,
            handleKey: handleKey,
            cancel: function (reason) { controller.cancel(reason); },
            // Delegated listeners on #catalogList and #canvas; rebuilding their children is safe (keys, not elements).
            wire: function (list) {
                (list || []).forEach(function (c) {
                    if (!c || containers.indexOf(c) !== -1) return;
                    containers.push(c);
                    listen(c, 'pointerover', onOver, false);
                    listen(c, 'pointerout', onOut, false);
                    listen(c, 'focusin', onFocusIn, false);
                    listen(c, 'focusout', onFocusOut, false);
                });
            },
            destroy: function () {
                controller.destroy();
                listeners.forEach(function (l) { l[0].removeEventListener(l[1], l[2], l[3]); });
                listeners = [];
                containers = [];
                if (el.parentNode) el.parentNode.removeChild(el);
            }
        };
    }

    root.createHoverController = createHoverController;
    root.placeExplainCard = placeExplainCard;
    root.explainSections = explainSections;
    root.mountExplain = mountExplain;
})(typeof globalThis !== 'undefined' ? globalThis : this);
