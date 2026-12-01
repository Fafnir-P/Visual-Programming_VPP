# Visuallizer: plan for a friendlier canvas

Plan only (Stage 1 of `agent.md`). Written 2026-11-23 against commit `eda82a5`. Nothing here is built yet.
Revision 2 (2026-11-23): revised after `final_check/visualizer_plan_review.txt` and the owner rulings; see
`final_check/visualizer_plan_revision_notes.txt`.

## 0. Problem and scope

Today a user needs software knowledge to use the app. Card names are technical ("Extract Substring"), the only
picture of the program is the canvas of cards and ports, and Generate shows counts and token numbers, not what the
program will do. This plan adds four things:

| # | Feature | Uses AI? |
| --- | --- | --- |
| F1 | Flow chart on the right: the program's steps, drawn by code from the canvas graph | Never |
| F2 | Easy title + one-sentence summary on every card; 2-second hover shows a large card with the professional explanation | Never at runtime (texts written at development time) |
| F3 | One-sentence project summary at Generate, then Continue / Go back | Yes: one small call; the Generate click is the consent (A3) |
| F4 | Performance budget so the framework targets (§2, §7) still hold | No |

### Goals
- A non-developer can tell what each card does and what the program will do, without reading ports or code.
- Everything except the F3 sentence is deterministic: same graph, same picture, same text.
- No change to how the program itself is built: `compileMainPy` + `assembleCardsModule` stay the generator, 0 model
  tokens when the graph is supported.

### Non-goals
- No editing on the flow chart (it is a view; edits stay on the canvas).
- No new card behaviour, no port-class change, no change to `compile.js` output.
- No AI-written card texts at runtime, no AI layout, no AI explanation on hover.
- No streaming, no tool use, no second AI call for the summary, no saved projects.
- No new npm or pip dependency.

### Assumptions (decided here, not asked)
- A1. "Right of the screen" = a fixed right column, 320 px wide, collapsible. The canvas shrinks by that width.
- A2. Card identity stays the current `title` (templates, compile and tests key on it). The easy title is display only.
- A3. (Owner ruling, revision 2, option b.) The user asked to see the AI sentence BEFORE choosing to generate, so
  the call must come first. The Generate click is the consent: it authorises exactly one summary call (plus a
  counted retry at most, F3.10). The dialog says so in plain words: "Sending one small request, about N tokens."
  "Yes, continue" then only means "build the program"; it does not authorise the summary. Without a key nothing is
  sent. Framework §6.7 ("belongs to an explicit user action") is read this way; the owner records this reading.
  Go back aborts an in-flight request; the meter records it as `abandoned` (F3.2).
- A4. The large hover card is read-only; it shows the same content for the sidebar item and the canvas card.
- A5. Touch is secondary (desktop Electron); a long press is enough.
- A6. Text quality of the 418 plain texts is checked by people (reviewers), and only shape is checked by tests.
- A7. The catalog has 209 cards in 8 categories (34, 68, 31, 22, 16, 20, 10, 8). That differs from the framework
  allocation (30, 60, 30, 25, 15, 20, 10, 10). The earlier decision to ship 209 stands; the owner accepts the
  difference (see Q4).
- A8. The "20% of vibeCoding" target applies to card-heavy tasks only (framework: selected programs). A small
  task is not claimed to meet it (section 6).

## 1. Current state that the plan builds on

| Part | File | Fact that matters |
| --- | --- | --- |
| Graph state | `prototype/app.js` `state` | `nodes` Map, `edges` Map, `order` array (explicit run order), `selectedNodeID` |
| Full re-render | `app.js` `render()` | `renderCards()` clears `#canvas` and rebuilds every card on each change (affects hover) |
| Run order | `app.js` `getOrderConflicts()`, `compile.js` `compileMainPy` | Program runs in `state.order`; a link against the order is a gap |
| Issues | `prototype/ports.js` `findGenerationIssues`, `findOpenInputs` | kinds `no_start`, `start_unlinked`, `no_end`, `open_input` with `nodeID` |
| Gaps | `compileMainPy(graph)` | `{ok, gaps:[{card, missing, nodeIDs}]}` |
| Right side today | `#settingsPanel` fixed top-right 260 px; `#messages` fixed bottom-right; `#legend` bottom, `right:150px` | Will move (section 3.6) |
| Card texts | `Cards.md` table (No, Name, Category, Group, What it does, Inputs, Outputs) read by `card_templates/cards_md.py` `read_cards_md` (fixed cell indexes) | Adding columns breaks fixed indexes |
| Spec data | `card_templates/runtime.py` `CardSpec` | `inputs, config, required_config, outputs, phase, effects, idempotent, role, examples, invalid, summary` |
| Generated JS | `prototype/catalog.js` (ports_export), `prototype/templates.js` (templates_export) | Both have `--check` guards |
| Generate flow | `handleGenerateClick` -> `#confirmDialog` -> `handleConfirmGenerate` -> `#issuesDialog` -> `runGeneration` | `runGeneration` calls `resetMeter()` (would erase a summary record) |
| IPC | `main.js` `handle(channel, fn)` checks sender = main window top frame on the app URL | Reuse for the new channel |
| CSP | `index.html` `connect-src 'self'` | Stays; the comment that says "widen connect-src" is replaced |
| Meter | `prototype/meter.js` | `usage[]`, `waits[]`, no purpose field |
| Tests | `node tests/*.test.js` load browser files with `vm`; Python `unittest` | jsdom is not installed; UI checks so far lived in scratch |

## 2. Acceptance criteria (testable)

### F1 Flow chart
- F1.1 A right column `#flowPanel` shows one box per card on the canvas, including App Start and App End.
- F1.2 Same graph (nodes, edges, order, config) -> byte-identical flow model JSON (`buildFlowModel`), on any run.
- F1.3 Box text = step number (same as the canvas order badge), easy title, and at most one issue line.
- F1.4 Control links (Done->Start, trigger `event`, App End `finish`) are solid dark arrows; data links are thin lines
  in the port-class colour; steps that follow only from run order get a dotted grey "then" arrow.
- F1.5 Open required inputs, order conflicts, compile gaps and Start/End issues show as a badge on the box
  (text, not colour alone) and are listed in the text view.
- F1.6 Click or Enter on a box selects that card and scrolls the canvas to it (`focusNode`). The selected card's box
  is outlined.
- F1.7 Keyboard: Tab enters the chart (one tab stop), arrow keys move between boxes, Enter selects, Esc leaves.
- F1.8 Text view: a "List" toggle shows the same model as an ordered list of plain sentences
  ("Step 3: Work out the line total. Uses the number from step 2."). The SVG has `role="img"` and an
  `aria-label` with the step count and issue count.
- F1.9 Updates after any graph change within one animation frame after the change; card dragging (position only)
  causes no flow work at all.
- F1.9a Arrow-key order is step order (the legend says so); it can differ from the layer order in the picture.
- F1.10 Model + layout for 100 cards / 150 links <= 8 ms median, 200 cards <= 20 ms (node test, section 7). The
  test fails at exactly these numbers (the stated budget is the enforced budget); the number is logged each run.
- F1.11 Nothing in the flow code calls `fetch`, IPC, or any model; test greps the files.

### F2 Card texts and hover explanation
- F2.1 Every one of the 209 cards has an easy title (<= 28 chars) and a one-sentence summary (<= 100 chars, ends
  with ".", no word from the jargon list in section 4.3).
- F2.2 Sidebar list item: easy title (bold), summary (small, 1 line, ellipsis), technical name (grey, small).
  Search matches technical name, easy title and summary.
- F2.3 Canvas card: header shows easy title; a summary line (2 lines max) sits between header and port body;
  technical name in the card's `title` attribute and in the large card.
- F2.4 Hover 2000 ms on a sidebar item or canvas card (mouse) opens the large card `#explainCard` in the canvas area.
- F2.5 The timer is cancelled by pointer leave, pointer down, drag start (card, link draft, sidebar drag), wheel or
  scroll in canvas or sidebar, any key press, window blur, and dialog open. A cancelled timer never opens later.
- F2.6 Keyboard: focus on a sidebar item or canvas card for 2000 ms opens it; `?` or `F1` opens it at once.
  Esc closes it. Touch: long press 700 ms opens it; tap elsewhere closes it.
- F2.7 The large card shows: technical name, category and group, purpose, inputs and outputs (port name, class
  label, colour name, optional / several links), settings (name, default, required), errors, side effects, phase.
- F2.8 Closing: pointer leaves both source and large card for 300 ms, Esc, a click elsewhere, or a drag start.
- F2.9 No flicker: one reused element; open/close only toggles `hidden` and a class; a full `render()` while open
  does not close or re-open it if the source card still exists.
- F2.10 `prefers-reduced-motion: reduce` -> no fade or scale; otherwise a 120 ms opacity fade only.
- F2.11 `prototype/explain.js` is generated from `Cards.md` + templates by `python -m card_templates.explain_export`;
  `--check` fails when out of date; `Cards.md`, `catalog.js` and `explain.js` stay in sync (test). `explain.js`
  holds only data that exists nowhere else (section 3.4); `easy` and `short` are stored in `catalog.js` only.
- F2.12 The hover delay is a setting (default 2000 ms, Settings tab) with an "Explain cards on hover" toggle.
  Touch is marked untested.
- Manual-only criteria (checked once by hand in the Electron run, not repeatable in `tests/`): F1.5 badge look,
  F2.10, DOM build time, placement. All other F1/F2/F3 criteria have a repeatable test (section 7).

### F3 AI one-sentence summary
- F3.1 Generate opens the confirm dialog at once (no network wait) with a "What this program does" box and the
  line "Sending one small request, about N tokens." (N = estimate of input + 60 reserved output). Without a
  key the line reads "Nothing is sent."
- F3.2 With an API key: one request through IPC channel `ai:summary`; the box says "Asking the model..." then
  shows the sentence with the label "Written by AI (model id)". "Yes, continue" is disabled until the sentence or
  the fallback sentence is shown; the wait is bounded by the 8 s timeout per try (up to about 17 s with the one retry). "Go back" aborts the request (the
  renderer drops the answer; main aborts the fetch) and the meter records the summary as `abandoned`.
- F3.3 Without a key, offline, timeout, refusal or a bad reply: the box shows the code-built sentence labelled
  "Written by the app, not AI" plus a short reason ("no API key", "no answer in 8 s", ...). Continue is enabled.
- F3.4 The request body is built in `main.js`, not the renderer: fixed system text, fixed `maxTokens: 60`,
  `temperature: 0`, URL from validated region + model id only. Renderer text <= 380 chars.
- F3.5 Sender is validated (existing `handle`). The key stays in the main process (`safeStorage`, as for auth); the
  page hands the key to main once with `ai:set-key` (guests: memory only, Q6) and it never comes back. The key is never logged, never returned, never put in an error. The reply body is read
  with a size cap (64 KB; larger -> `too_large`).
- F3.6 `connect-src 'self'` unchanged; the renderer makes no network call (test greps `fetch(` / `XMLHttpRequest`).
- F3.7 Usage is recorded in the meter with `purpose: 'summary'`: reported input/output tokens (or `uncertain`),
  and summary wait time reported on its own AND included in task time (section 6). A retry is a second summary
  call in the meter. A Go back keeps the record as `abandoned`; WP6 counts abandoned summaries in "with summary" runs.
- F3.8 Same graph signature again -> cached sentence, no second call.
- F3.9 The program is still assembled by the app: a supported graph records 0 generation tokens.
- F3.10 At most 1 retry, only for a connection error (no reply at all); never for any HTTP status (5xx too) and never after a timeout (told apart by error name
  `TimeoutError`; a user abort is `AbortError` and never retries). HTTP 429 is not retried (no retry on 429).
  A retry counts as a second call in the meter and in the token budget.

### F4 Performance
- F4.1 Budget table (section 6) is met by node tests on the dev machine.
- F4.2 Measurement afterwards repeats `final_check/measure2_card.txt` method and reports summary tokens separately.

## 3. Feature design

### 3.1 F1 data: flow model (pure, `prototype/flow.js`)

```
buildFlowModel(graph, texts, issues, gaps) -> FlowModel
  graph  = serializeGraph() shape: {nodes:[{id,title,role,inputs,outputs}], edges:[{from:{node,port},to:{node,port}}], order:[id]}
  texts  = EXPLAIN (section 4.2) or {} -> easy titles; falls back to title
  issues = findGenerationIssues(...) result; gaps = compileMainPy(graph).gaps

FlowModel = {
  version: 1,
  signature: "<string>",           // order|edges|config hash input, used for caching (F1.9, F3.8)
  nodes: [{ id, step, title, easy, kind: "start"|"end"|"trigger"|"step",
            layer, col, x, y, w, h,
            badges: [{ kind: "open_input"|"order"|"gap"|"start_unlinked"|"no_end", text }] }],
  edges: [{ from, to, kind: "control"|"data"|"then", cls, label }],   // label = port name for data
  width, height,
  text: ["Step 1: ...", ...],       // the text view, same order as steps
  counts: { steps, links, issues }
}
```

Rules:
- `step` = 1-based index in `graph.order` (matches the canvas badge).
- Edge kind: an edge whose from or to port id starts with `_`, or whose port class is `control`, is `control`;
  otherwise `data` with the source port class as `cls`. Two data edges between the same pair are merged into one
  line with labels joined by ", ".
- `then` edges: for consecutive steps i, i+1 in order with no edge of any kind between them, add a `then` edge.
  This shows the real run order the compiler uses. Skip it when step i+1 is App End and a control edge reaches it.
- Badges: `open_input` -> "Needs: qty (Number)"; order conflict (edge against order) -> "Runs before its input";
  gap -> "App cannot wire: <missing>" (cut to 60 chars); `start_unlinked` / `no_end` on App Start.
  Graph-level issues without a node (`no_start`, `no_end`) go in a banner line above the chart.

### 3.2 F1 layout algorithm (deterministic, O(V + E))

Top-to-bottom layered layout, sized for a narrow column:
1. Layer: `layer(n) = 0` for nodes with no incoming control/data edge; else `1 + max(layer(src))`, computed in
   `order` sequence (edges against the order are ignored for layering; they already show a badge). Cycles cannot
   exist (refused by `checkConnection`); a guard caps layer at `V`.
2. Inside a layer, sort by step, then by node id. `col` = position in that sorted list.
3. Box size fixed: `w = 136`, `h = 44`; gap 16 px horizontal, 28 px vertical. `x = 8 + col * 152`,
   `y = 8 + layer * 72`. A layer wider than 2 boxes makes the chart wider; the panel scrolls sideways.
4. Edges: cubic curve from bottom-centre of source to top-centre of target. Same-layer or upward edges (only
   possible for `then` edges) route around the right side. Alternative decided for `then` edges: draw them as a
   short dotted vertical rail on the left edge of the chart instead of curves, so a graph with many unlinked
   layer-0 boxes (several Enter cards) draws no long loops in the 320 px column.
5. Fixture `unlinked5` (5 cards, no links, plus App Start/End): the chart width must stay <= 2 boxes per row
   wrap or scroll (width <= 2 * 152 + 8 = 312 px) and have no edge longer than 1 layer; tested in `flow.test.js`.
   Layer-0 boxes beyond 2 wrap into further rows of the same layer (`col` mod 2), so width stays 312 px.
No force layout, no crossing minimisation, no randomness. It is small and predictable; crossings at large sizes
are an accepted limit (section 8).

### 3.3 F1 view (`prototype/flowview.js`) and update rule
- Boxes are HTML `<button>` elements absolutely placed over one `<svg>` for lines (same approach as the canvas;
  real buttons give focus, Enter and screen-reader names for free). Built with `textContent` only.
- Roving tabindex: one box has `tabindex=0`, the rest `-1`; ArrowDown/Right = next step, ArrowUp/Left = previous.
- `renderFlow(model, selectedID)`: rebuilds only when `model.signature` changed; otherwise only moves the
  `selected` class. Called by the integrator from `render()` through `requestAnimationFrame` (coalesced: one
  pending frame at most).
- Signature = order ids + edge list + issue/gap kinds + config JSON. Positions (`x`, `y` of canvas cards) are not
  part of it, so `updateDrag` causes no flow rebuild. `compileMainPy` runs only when the signature changed.
- Legend inside the panel: "solid arrow = runs next", "coloured line = passes data", "dotted = then (run order)",
  "arrow keys follow step numbers".
- Mount function (the only thing the integrator calls): `mountFlow(el, handlers)` returns `{render(model,
  selectedID), destroy()}`; `handlers = {onSelect(nodeID)}`. `flowview.js` injects nothing outside `el`; its CSS is
  its own file `prototype/flow.css`.
- Panel header: "What your program does, step by step", buttons "Chart" / "List", collapse button.

### 3.4 F2 texts: source of truth and sync

Cards.md stays the source. Two new columns are added to every category table, after "Name":

```
| No. | Name | Easy name | In short | Category | Group | What it does | Inputs | Outputs |
| 036 | Format Currency Value | Show as money | Turns a number into a price like $1,234.50. | Backend Processing | ... |
```

(Owner-accepted: the catalog allocation of 209 cards differs from framework §2/§4; see A7 and Q4.)

- `card_templates/cards_md.py` `read_cards_md` reads columns by header name (not by fixed index) and returns
  `easy` and `short` too. Missing columns -> clear error naming the card.
- `ports_export.py` keeps the two columns when it rewrites the tables and adds `easy` and `short` to each
  `CATALOG` entry in `catalog.js`. `easy` and `short` are stored there only (one generated file).
- New `card_templates/explain_export.py` writes `prototype/explain.js` (generated, do not edit). It holds ONLY data
  that exists nowhere else; port and setting lines are built at runtime from `CATALOG` and `templates.js`:

```
const EXPLAIN = {
  "Format Currency Value": {
    "purpose": "Displays a number as currency with symbol, decimal places, and thousands separator.",
    "phase": "local runtime",
    "errors":  ["value is not a number"],
    "effects": ["Nothing is saved or sent"],
    "idempotent": true
  }, ...
};
```

  Sources per field: `purpose` = Cards.md "What it does" (already the professional sentence); `errors` = the
  `label` of the spec's `invalid` cases, de-duplicated, max 4, each <= 120 chars; `effects`, `phase`,
  `idempotent` = `CardSpec`. Side-effect wording comes from a fixed map in the exporter
  (`store_write` -> "Writes saved records", ...); an unknown effect fails the export.
- Checked now (revision 2, in `card_templates/runtime.py` and `testing.py`): an `invalid` case is a dict with keys
  `label`, `code`, `args` (and optional `rows`, `expect_rows`, `tables`, `history`, `preview`). There is NO message
  field; `code` is the error code and `label` is a short human phrase ("records must be a list"). With all 209 cards
  loaded: 208 have at least one `invalid` case, all cases have a `label`, only "Get Current Date And Time" has none.
  So `errors` uses `label`, and the fallback share is 1 of 209. The `errors` block is optional on the large card
  (hidden when empty).
- Runtime lookup (`explainview.js` gets a function, not the tables): `getExplain(title)` merges `CATALOG[title]`
  (ports, easy, short), `templates.js` settings and `EXPLAIN[title]`.
- `--check` mode like the other exporters. `index.html` loads `explain.js` after `templates.js`.
- Size: about 209 x 0.3 KB = 60 KB (no duplicated port or setting data); cap 100 KB.

### 3.4a Interfaces (fixed before WP2 and WP3 start)

The two shapes both sides code against. Fixtures live in `tests/fixtures/explain_fixture.js` (5 cards: App Start,
Enter Number, Multiply, Format Currency Value, App End) and `tests/fixtures/flow_graphs.js` (chain, fork, join,
`unlinked5`, 100- and 200-card graphs); owned by WP2/WP3 respectively, read-only for the others.
- `ExplainView = { title, easy, short, category, group, purpose, phase, inputs:[{name, cls, label, colour,
  required, several}], outputs:[...], settings:[{name, default, required}], errors:[string], effects:[string],
  idempotent }` returned by `getExplain(title)`. WP3 renders it; WP1 guarantees it from the real files.
- `FlowModel` as in section 3.1; WP2 owns it.
- Order badge number and `focusNode(nodeID)` already exist in `app.js` (owned by WP5). WP2 only receives the
  `onSelect(nodeID)` handler; WP5 maps it to `focusNode`.

### 3.5 F2 who writes the 418 texts
- At development time, by writer subagents, never at app runtime. 9 batches: one per category (34, 31, 22,
  16, 20, 10, 8 cards) and Backend (68) split in two batches of 34. 9 writers, 9 reviewers, 418 texts for 209 cards.
- Each writer gets: the category rows, the template docstring and ports, the style guide (section 4.3). Output:
  a TSV draft `final_check/texts/<category>.tsv` (`number<TAB>easy<TAB>short`). Writers never edit Cards.md.
- Each batch has a different reviewer, who checks meaning against the template code (not against the old
  description) and the style guide, and returns APPROVED or a list per card. Max 2 revise rounds per batch.
- One owner (WP1) merges approved TSVs into Cards.md and runs the exporters. The test in section 7 then guards
  shape and sync.
- After 2 revise rounds without APPROVED: the blocker is written in `activity.md` and the card keeps its old
  text (easy title = technical name, summary = first sentence of "What it does"); development is not held back.

### 3.6 Right-hand side layout (integrator)
- New right column `#rightColumn` (fixed, top = toolbar height, bottom 0, width `--right-w: 320px`), with
  `#flowPanel` filling it (min height 240 px). `#settingsPanel` (selected-card settings, the most used panel)
  overlays the lower part of the column when a card with settings is selected (`max-height: 55%`, own scroll,
  a "Hide" button) instead of shrinking the chart. Its code (`renderSettingsPanel`) is unchanged except the container.
- Widths: sidebar `--sidebar-w: 320px`, right column 320 px; at the 900 px minimum window width the canvas would
  be 260 px, so below 1100 px the column starts collapsed, and the layout is tested at 900 and 1100 px (manual
  Electron check, section 7).
- `#canvasContainer` gets `right: var(--right-w)`; `#legend` `right: calc(var(--right-w) + 150px)`;
  `#messages` stays bottom-right of the canvas: `right: calc(var(--right-w) + 8px)`.
- Collapse button in the column header and a toolbar toggle "Hide flow" (same pattern as `sidebarToggle`);
  collapsed width 0 and `--right-w: 0px`.
- `minWidth` 900 of the window: sidebar + 320 + canvas still fits; below 1100 px window width the column starts
  collapsed (one media query).

### 3.7 F2 hover controller (`prototype/explainview.js`)
- Pure state machine `createHoverController({delay: 2000, longPress: 700, grace: 300, now, setTimer, clearTimer,
  onOpen, onClose})` with events `enter(key, rect)`, `leave(key)`, `cancel(reason)`, `focus(key)`, `blur(key)`,
  `key(name)`, `enterCard()`, `leaveCard()`. Key = `"cat:<catalogID>"` or `"node:<nodeID>"`, never a DOM element,
  so `render()` rebuilding cards does not break it (F2.9).
- DOM wiring uses event delegation on `#catalogList` and `#canvas` (`pointerover` / `pointerout` with
  `relatedTarget` checks, `focusin` / `focusout`), plus document listeners for `pointerdown`, `wheel`, `scroll`
  (capture), `keydown`, `dragstart`, `blur`. When the timer fires, it re-checks that the source still exists.
- Placement: inside the visible canvas area (between sidebar and right column), 520 px max width, 70 vh max height.
  If the source is in the left half of the canvas (or in the sidebar) the card sits in the right half, else in the
  left half; top aligned to the source, clamped to the viewport. Never covers the source.
- Element: one `<section id="explainCard" role="region" aria-labelledby="explainTitle">`;
  the source gets `aria-describedby="explainCard"` while open. `pointer-events` on, so the user can move onto it to
  read; it has a close button.
- Canvas cards and sidebar items become focusable (`tabindex="0"` on card root; the `li` already contains a
  button, the `li` itself gets `tabindex="0"`). Keyboard shortcuts on a focused card: `?`/`F1` explain, Esc close.
- Mount function: `mountExplain(rootEl, {getExplain, getSettings}) -> {wire(containers), destroy()}`; styles in its
  own file `prototype/explain.css`. The delay comes from `getSettings().hoverDelayMs` (default 2000; 0 = off).
- The large card also closes on mouse-down on the canvas. It never covers the source, but it can cover a target
  port the user is about to draw to; mouse-down closes it first, so a click always reaches the canvas.
- Hover/press handlers do no network, storage or model work (framework §2 drag rule).

### 3.8 F3 summary call

Flow (inside the existing dialogs):

```
Generate click (= consent, A3)
  -> resetMeter()                                // meter reset moves here from runGeneration
  -> confirmDialog opens now: counts, size line (describeRequestSize), "What this program does" box,
       line "Sending one small request, about N tokens." (or "Nothing is sent." without a key)
       box: cached sentence | "Asking the model..." | app sentence (no key)
       "Yes, continue" is DISABLED until the box shows a sentence (AI, cached or fallback); bounded by the 8 s timeout
  -> (key set in main, not cached) window.vpAI.summary({text, region, modelId})   // one IPC call, no key in args
       <- {ok:true, sentence, usage:{input,output}, waitMs}  or  {ok:false, code}
  -> box updated; meter.recordUsage({..., purpose:'summary'}); meter.recordWait('summary', waitMs)
  -> "Yes, continue" -> issuesDialog (if issues) -> runGeneration (compile.js, 0 model tokens when supported)
  -> "Go back" -> abort the request (AbortController in main via `ai:summary-abort`), meter record `abandoned`,
       the sentence is cached only if it already arrived
```

Request text (built by `buildSummaryInput(graph, texts)` in `prototype/summary.js`, pure):

```
Steps: 1 App Start; 2 Ask for a number; 3 Ask for a number; 4 Multiply two numbers; 5 Show as money; 6 App End
Links: 1>2; 2>4; 3>4; 4>5; 5>6
```

- Easy titles (fallback: title); step numbers; links as `from>to` step numbers, duplicates removed, sorted.
- Hard cap 380 chars (about 95 tokens). Step titles only (no links line) when the full text would exceed the cap:
  steps are listed while they fit, then "... and N more steps". With the system text (about 40 tokens) the input is
  at most about 130 tokens at any graph size (about 190 with the 60 reserved output tokens).

Main-process side (new `ai_summary.js` at the project root, required by `main.js`, like `lockout.js`):
- Key handling: the key stays in the main process. The renderer sends it once, when the user finishes editing it
  (the same `change` moment that signed-in users already save with), through `ai:set-key`; main keeps it in memory
  and, for a signed-in user, in `safeStorage` as today. `ai:summary` carries no key and main never returns it.
  This replaces the earlier idea of sending `bedrockState.apiKey` on every Generate.
- `validateSummaryArgs(a)`: plain object; `text` string 1..380 chars; `region` matches
  `^[a-z]{2}(-[a-z]+)+-\d{1,2}$`; `modelId` matches `^[A-Za-z0-9._:/-]{3,128}$`. Anything else, and any unknown
  field, -> `{ok:false, code:'bad_request'}`. `ai:set-key` accepts a string of 0..4096 chars (`MAX_KEY_LENGTH`).
- `buildSummaryBody(text)`: `{system:[{text: SUMMARY_SYSTEM}], messages:[{role:'user', content:[{text}]}],
  inferenceConfig:{maxTokens:60, temperature:0}}`. `SUMMARY_SYSTEM` = "Write one plain English sentence, at most
  30 words, that says what this program does for the person using it. No code, no lists, no quotes."
- URL `https://bedrock-runtime.<region>.amazonaws.com/model/<encodeURIComponent(modelId)>/converse`,
  header `Authorization: Bearer <key>`, Node `fetch` with `AbortSignal.timeout(8000)`.
- Response size cap: the body is read as a stream and stops at 64 KB (`MAX_REPLY_BYTES`) -> `{ok:false,
  code:'too_large'}`.
- Retry: at most one, after 1 s, only for a connection error with no reply (not a timeout, not any HTTP status incl. 5xx). A timeout
  (`error.name === 'TimeoutError'`) and a user abort (`'AbortError'`) never retry. HTTP 429 is not retried (no
  `Retry-After` handling is built; the user can press Generate again). Max wall time about 8 s + 1 s + 8 s = 17 s
  only in the connection-error case; a timeout ends at 8 s. A retry is a second call: main returns
  `attempts: 2` and the meter records two summary calls.
- `parseSummaryReply(json)`: take `output.message.content[0].text`, first line, trim quotes, collapse spaces,
  cut to 300 chars; empty -> `{ok:false, code:'empty_reply'}`. Usage from `usage.inputTokens` /
  `usage.outputTokens`; missing -> `null` (meter marks `uncertain`).
- Errors returned as codes only: `no_key`, `bad_request`, `timeout`, `http_<status>`, `offline`, `empty_reply`,
  `too_large`, `aborted`. Never the response body, never the key. Nothing is written to the console except the code.
- `preload.js` adds `vpAI.setKey(key)`, `vpAI.summary(args)` and `vpAI.abort()` (only the channels `ai:set-key`,
  `ai:summary`, `ai:summary-abort`).
- CSP: unchanged. The stale CSP comment in `index.html` is replaced by: "Model calls go through main.js IPC;
  connect-src stays 'self'."

Security review checklist for `ai:summary` (also `ai:set-key`, `ai:summary-abort`), checked at stage 3 and in a test:
1. Sender check: the channels use the existing `handle(channel, fn)` (main window, top frame, app URL).
2. Argument shape: exact validation above; unknown fields rejected.
3. No key in logs, results, errors or console (test searches every result and every captured console call).
4. URL build: only validated region + `encodeURIComponent(modelId)`; fixed scheme and host suffix.
5. Response size cap: 64 KB stream cap (above).
Also: timeout 8 s, no redirect following (`redirect: 'error'`).

Code-built sentence (`fallbackSentence(graph, texts)`), used when there is no AI answer:
"This program has N steps. It starts with <easy 2>, then <easy 3>, and ends with <easy last>." For more than
4 steps: "... then <easy 3> and N-3 more steps, and ends with ...". Always labelled "Written by the app, not AI".

Meter change (`prototype/meter.js`): `recordUsage` keeps its shape and accepts `purpose` (`'summary'` |
`'generation'`, default `'generation'`) and `status` (`'done'` | `'abandoned'`); `endGeneration` is unchanged; new
`recordWait(purpose, ms)`. `summary()` keeps its current fields (generation only, so existing tests and callers do
not change meaning) and adds `byPurpose: {summary:{input, output, calls, abandoned, accounting, waitMs},
generation:{...}}` and `allTokens` (sum, `null` if any part is uncertain). `TASK_TIME_FIELDS` unchanged: task time
is still measured by the user study, not the meter; WP6 adds `summaryWaitMs` into the measured task time and also
reports it alone.

## 4. Text and style rules

### 4.1 Plain title
- <= 28 characters, starts with a verb or a plain noun ("Ask for a number", "Add up a column").
- Different from every other easy title (test).

### 4.2 Plain summary
- One sentence, <= 100 characters, ends with ".", says what the user gets, with an everyday example if it fits.

### 4.3 Jargon list (not allowed in easy title or summary; allowed in the large card)
`string, boolean, integer, float, array, JSON, CSV, regex, API, CRUD, schema, payload, parse, serialize, null,
index, query, SQL, idempotent, async, callback, endpoint, iterate, enum`. Case-insensitive whole words.
Allow-list: at most 10 entries, each with a reviewer note, listed in the test. Expected now: `CSV` (Import/Export CSV
cards), `Parse` (Parse Date), `Query` (Query Records), `Index`, `Substring`-type cards need no entry (not on the list).
If the writers need more than 10, that is reported to the owner, not silently added. Uniqueness: a disambiguating
suffix is allowed ("Show as date (short)", "Show as date (long)") for the near-duplicate format and convert cards;
the 28-character limit includes the suffix.

## 5. Work packages, owners, order

One owner per file. No file appears in two packages.

| WP | Owner | Files (create or change) | Depends on |
| --- | --- | --- | --- |
| WP1 Card texts and export | Data developer | `Cards.md`, `card_templates/cards_md.py`, `card_templates/ports_export.py`, new `card_templates/explain_export.py`, generated `prototype/catalog.js`, new generated `prototype/explain.js`, new `tests/test_explain_export.py`, existing Python tests that read Cards.md columns | Texts from WP1-W (below); owns the `ExplainView` contract (3.4a) |
| WP1-W Text writing | 9 writer subagents + 9 reviewers (one per batch) | scratch only: `final_check/texts/*.tsv`, `final_check/texts/review_*.txt` | Style guide (section 4) |
| WP2 Flow model and view | Flow developer | new `prototype/flow.js`, new `prototype/flowview.js`, new `prototype/flow.css`, new `tests/flow.test.js`, new `tests/fixtures/flow_graphs.js` | `ExplainView` shape (3.4a; fixture is enough) |
| WP3 Hover explanation | UI developer | new `prototype/explainview.js`, new `prototype/explain.css`, new `tests/hover.test.js`, new `tests/fixtures/explain_fixture.js` | `ExplainView` shape (3.4a; fixture is enough) |
| WP4 AI summary | Generation developer | `main.js`, `preload.js`, new `ai_summary.js`, new `prototype/summary.js`, `prototype/meter.js`, `tests/meter.test.js`, `tests/main_pure.test.js`, new `tests/summary.test.js` | none |
| WP5 Integration | Integrator (one developer) | `prototype/app.js`, `prototype/index.html`, `prototype/style.css` (right column and dialog only), `README.md` | WP1-WP4 merged |

WP2 and WP3 deliver a mount function and their own CSS file, so WP5 only adds `<link>`, `<script>` and calls
(`mountFlow`, `mountExplain`); it does not style their views. WP5 is therefore wiring, not a serial bottleneck for
visual work.
| WP6 Measurement | Independent measurer (not a developer of WP1-5) | scratch: `final_check/card_way3/`, `final_check/measure3_card.txt`, `.json` | WP5 tests pass |
| Record | Coordinator | `activity.md` | Completion gate |

Order:
1. Plan review (this file) -> approved.
2. In parallel: WP1-W (writing, longest), WP2, WP3, WP4. WP2 and WP3 use the 5-card fixtures (3.4a) inside their
   tests until WP1 lands. WP1 code part (reader, exporter, tests) can start at once with placeholder texts in a
   branch-local scratch copy, but Cards.md is only written once with approved texts.
3. WP1 merges texts, runs `ports_export`, `explain_export`, `templates_export --check`.
4. WP5 wires everything (load order: `catalog.js, templates.js, explain.js, ports.js, prompt.js, meter.js,
   models.js, auth.js, compile.js, bedrock.js, summary.js, flow.js, flowview.js, explainview.js, app.js`; links:
   `flow.css`, `explain.css`).
5. Review, test, WP6 measure, completion gate, activity record (section 9).

What WP5 changes in `app.js` (and nothing more):
- `render()`: schedule `renderFlow` (rAF, coalesced); pass `buildFlowModel(serializeGraph(), EXPLAIN,
  findGenerationIssues(...), gaps)`; compute gaps only when the signature changed. Wrap in try/catch: a flow error
  shows "Flow chart not available" in the panel and never breaks the canvas.
- `createCardElement`: easy title, summary line, `tabindex="0"`, `title` attribute with the technical name.
- `renderCatalog` / `getVisibleCatalog`: three-line item, search on three fields.
- `handleGenerateClick`: `resetMeter()` moves here; summary box; call `vpAI.summary` (no key argument); disable
  "Yes, continue" until a sentence shows; "Go back" calls `vpAI.abort()` and records `abandoned`; cache by signature.
  Key field `change` also calls `vpAI.setKey`.
  `runGeneration`: remove its `resetMeter()`; record generation usage with `purpose:'generation'`.
- `handleKeyDown`: `?`/`F1` and Esc routed to the explain controller before existing handling.
- Hover controller cancel calls from `startDrag`, `beginDraft`, sidebar `dragstart`, `handleCanvasMouseDown`.
- Flow box click -> existing `focusNode(nodeID)` (via the `onSelect` handler of `mountFlow`).
- Mount `mountFlow` and `mountExplain`; add the hover-delay setting and toggle to the Settings tab.

## 6. Budget table (F4)

| Item | Budget | Guarded by |
| --- | --- | --- |
| Summary input tokens | <= about 130 (estimate, chars/4: 380-char text cap + 35 system) at any graph size; order-line graph about 115 | `summary.test.js`: 380-char cap, 200-card graph, order-line size with long titles |
| Summary output tokens | reserve 60 (`maxTokens`); expected 25-45 | `ai_summary` test: body has `maxTokens: 60` |
| Summary calls per Generate | 0 (cached or no key) or 1; a retry (connection error with no reply only; 5xx is not retried) is a second call and is counted | test: same signature -> no call; retry policy table test; meter counts 2 |
| Summary wait | timeout 8 s, no retry after a timeout; max about 17 s only with a connection-error retry. Counted INSIDE task time and also reported on its own. Typical model step in the vibe baseline is 4.4-10 s, so the cap is not larger than that step | meter test: separate `byPurpose.summary.waitMs`; WP6 reports both |
| Generation tokens, supported graph | 0 (unchanged) | existing request/orderline tests |
| Flow model + layout, 100 cards / 150 links | <= 8 ms median of 20 runs | `flow.test.js` perf case (fails at the stated 8 ms median; logs the number) |
| Flow model + layout, 200 cards / 300 links | <= 20 ms median | same |
| Flow DOM build, 100 boxes | <= 16 ms (one frame) | manual DevTools Performance check in the Electron run; goal only, no automated guard |
| Flow work during card drag | 0 rebuilds | `flow.test.js`: signature ignores x/y |
| Hover handler per event | <= 1 ms; explain content build <= 5 ms | `hover.test.js` (pure, fake timers); content build timed in node |
| Generate click to dialog visible | <= 50 ms at 200 cards (no network wait) | `summary.test.js` times `buildSummaryInput` + `fallbackSentence` <= 5 ms; dialog itself manual check |
| `explain.js` size | <= 100 KB | `test_explain_export.py` |

Effect on the framework targets (§2, §7). Baselines from `final_check/measure2_vibe.txt`: order-line vibeCoding
median about 982 tokens; 20-card task 1521 tokens.

| Task | Card way before | Summary added (in + out) | Card way after | Share of baseline | Target |
| --- | --- | --- | --- | --- | --- |
| Order line, 11 cards, typical | 0 | about 110 + 40 = 150 | 150 | about 15% of 982 | below 20%, margin 5 points (estimate) |
| 20-card task, typical | 0 | about 150 + 40 = 190 | 190 | about 12% of 1521 | below 20% (estimate) |
| 20-card task, worst case (text cap hit: about 130 in + 60 reserved out) | 0 | about 190 | 190 | about 12.5% of 1521 | below 20% |
| 20-card task, worst case + 1 retry (connection error only, counted as 2nd call) | 0 | about 380 | 380 | about 25% of 1521 | ABOVE 20%: not met |
| Order-line-sized task, cap hit (long titles) | 0 | about 190 | 190 | about 19.3% of 982 (17.3% at 40 out) | below 20%, margin under 1 point |
| Order-line task + 1 retry (connection error only) | 0 | about 350-380 | 350-380 | about 35.6-38.7% of 982 | ABOVE 20%: not met |
| Graph with a gap (model path) | about 1013 in + reply | + 150..250 | grows 15-25% | depends on reply | < 75% must be re-measured |

The share is always computed against the vibeCoding baseline of the SAME task. The 20% target is stated for
card-heavy tasks (A8). Where the numbers do not support it, the plan says so: a retry, or a capped text on a task
the size of the order-line task, goes over 20%. Typical runs are below 20% with a small margin. No claim of
compliance is made until WP6 measures it with reported usage.

Honest limits: these are estimates (chars/4), not reported usage. The summary is a fixed cost, so on very small
programs it is a larger share. Without a key the summary costs 0 tokens, which flatters the number; measurements
must report "with summary" and "without summary" side by side, and count an abandoned summary (Go back) in the
"with summary" runs. Time targets are about task time (user build time), which the meter does not measure.
Summary wait is part of task time (the user waits in the dialog) and is also reported alone, so the card way is not
made to look faster than it is.

## 7. Test plan

Node pure tests (pattern of `tests/meter.test.js`: `vm` context, files loaded from `prototype/`):
- `tests/flow.test.js`: layering on fixed graphs (chain, fork, join, trigger, App End with several links);
  deterministic JSON on 3 runs and on shuffled Map insertion; edge kinds (control, data with class, merged labels,
  `then` edges); every issue kind becomes a badge; text view sentences; signature ignores x/y; 100 and 200 card
  perf; source grep: no `fetch`, `XMLHttpRequest`, `vpAI`, `ipcRenderer` in `flow.js`/`flowview.js`.
- `tests/hover.test.js`: fake clock; opens at exactly 2000 ms, not at 1999; each cancel reason prevents opening;
  focus 2000 ms opens; `?`/`F1` opens at once; Esc closes; grace 300 ms; switching key restarts the timer;
  long press 700 ms; key survives a "rebuild" (same key, new element); reduced-motion flag passed to `onOpen`.
- `tests/summary.test.js`: input format; 380-char cap, step titles only when large, with "... and N more"; 200-card graph; easy-title fallback;
  `fallbackSentence` for 1, 2, 4, 10 steps; reply sanitiser (quotes, newlines, 300 cut, empty); cache by signature.
- `tests/main_pure.test.js` (extend): `ai_summary.js` `validateSummaryArgs` (bad region, model id, long text,
  extra field, `ai:set-key` too long), `buildSummaryBody` fixed fields, retry decision table (connection error ->
  retry, 5xx -> no, 429 -> no, 4xx -> no, `TimeoutError` -> no, `AbortError` -> no; a retry counts as 2 calls),
  64 KB reply cap -> `too_large`, abort -> `aborted`, error objects never contain the key (search the key string in
  every result and every console call captured by a stub). `fetch` is injected, so no network.
- `tests/meter.test.js` (extend): purpose split, summary wait separate, old `summary()` fields unchanged,
  `allTokens` null when one part is uncertain.

Python tests:
- `tests/test_explain_export.py`: `--check` passes; 209 entries; every card has easy (<= 28), short (<= 100, ends
  with "."), unique easy titles; jargon words absent (allow-list); ports in `explain.js` equal ports in `catalog.js`;
  settings equal `templates.js`; every effect mapped; file size cap.
- Existing tests that read Cards.md still pass (`read_cards_md` by header). `ports_export --check` and
  `templates_export --check` pass.

UI checks (no jsdom in the repo; no new dependency):
- DOM wiring is split into small pure functions that take plain objects, tested in `tests/` like the hover
  controller: `nextFocusIndex(model, current, key)` (roving tabindex), `flowViewState(model, selectedID)` (what
  each box shows: text, badge, selected, tabindex), `summaryBoxState({key, cached, status})` (box text, label,
  Continue enabled), `placeExplainCard(sourceRect, canvasRect, cardSize)`. The DOM code that applies these results is
  a thin layer and is checked by hand. Criteria that stay manual are listed in section 2.
- Owner question (Q5): adding `jsdom` as a devDependency would allow repeatable DOM tests; it is not added unless the
  owner agrees (the no-dependency rule is about runtime).
- A jsdom script in scratch (`final_check/ui_check/`, as before) may be used once as an extra check; it is reported
  in the test summary, not added to `tests/`.
- Manual Electron checks include the layout at 900 px and 1100 px window width.
- One real Electron window run with screenshots: right column, hover card over the canvas, Generate dialog with
  "not AI" label (no key). A real Bedrock summary only if the user provides a key; otherwise recorded as not run.

Full suite to run at the test stage: everything in `README.md` "Test" plus the three new node files.

## 8. Risks and open questions

| Risk | Effect | Handling |
| --- | --- | --- |
| `render()` rebuilds all cards | hover breaks, flicker | controller keyed by id; one reused explain element (F2.9) |
| 418 texts are slow to write and review | WP1 is the long pole | parallel batches; WP2-WP4 use a fixture; integration can show title fallback |
| Easy titles drift from what the template does | wrong user belief | reviewer checks against template code; purpose text stays the technical description |
| Changing Cards.md columns breaks readers | test and export failures | header-based reader first, then columns |
| Summary call before the user chooses to build | trust | the Generate click is the consent (A3); dialog states "Sending one small request, about N tokens"; no key -> nothing sent; Go back aborts |
| Timed-out call may still be billed | uncertain usage | no retry after timeout; meter `uncertain`, never 0 |
| Key handling | leak in logs or renderer | key stays in main (`ai:set-key` once, safeStorage when signed in); `ai:summary` carries no key; codes only; test greps results |
| `ai:summary` is a new network surface in main | trust | security checklist in 3.8 (5 points) at review; 64 KB reply cap; 8 s timeout |
| Summary sentence is wrong or odd | misleading | label "Written by AI", user can go back; the program is still built by code |
| Layered layout gets wide or crossed at 100+ cards | hard to read | horizontal scroll, text view as the readable path; accept for launch |
| Right column narrows the canvas | less room | collapsible; starts collapsed below 1100 px |
| Summary overhead near the 20% bar | target miss on small tasks and on any retry (section 6) | 380-char cap, retry only for a connection error (no 429/4xx/5xx retry), cache, report with/without and against the same-task baseline; misses are reported, not hidden |

Open questions (decided for now, can be revisited by the owner):
- Q1. Should a "no AI summary" switch exist in the Model tab? Decided: no (A3); revisit if users object.
- Q2. Should the flow chart also show settings values (for example "multiply")? Decided: no for launch; the large
  card shows them.
- Q3. Language of texts: English only, as the rest of the UI.
- Q4. Framework §2 still says 200 cards and a different category split; catalog has 209 (A7). Owner accepts; not changed by this plan.
- Q5. Add `jsdom` as a devDependency for repeatable DOM tests? Default: no (section 7).
- Q6. The key reaches main through `ai:set-key` once per edit (guests included, memory only). Owner ruling 4 asked
  for the key to stay in main; a guest key typed in the renderer cannot avoid this one hop.

## 9. Review gates (agent.md stages)

| Stage | Who | Input | Pass rule |
| --- | --- | --- | --- |
| 1 Plan | Planner (this file) -> plan reviewer | `Visuallizer.md` | Reviewer approves scope, file ownership, budgets; no shared files. Development (stage 2) does not start before this approval |
| 2 Develop | WP1-WP5 developers, one per package | this plan | Each reports files changed, summary, open issues; own package tests pass |
| 2a Text batches | 9 writers, 9 reviewers (different agents) | style guide, templates | Every batch APPROVED, max 2 revise rounds; after that the blocker goes to `activity.md` and the card keeps its old text |
| 3 Review | Independent reviewer (did not write code) | diff of WP1-WP5 | Checks section 2 criteria one by one, security of `ai:summary`, no network in flow/hover code, budgets; APPROVED or findings with severity |
| 4 Revise | Same developers | findings | Re-review until APPROVED or a blocker is written down (agent.md sets no round limit; the 2-round cap applies to text batches only) |
| 5 Test | Unit tester (not a developer) | approved code | Full suite (section 7) green; UI scratch checks; Electron screenshots; failures go back to stage 4 |
| 5a Measure | WP6 measurer | approved, tested build | Repeats `measure2_card.txt` method on the order-line graph and the 23-card graph: compile ms, flow ms, summary input/output tokens (estimate and reported if a key is given), summary wait, with and without summary; writes `measure3_card.txt/.json` |
| 6 Completion gate | Coordinator | review + test + measure reports | Complete only when review APPROVED and all tests pass; budget misses are reported, not hidden |
| 7 Activity record | Coordinator | reports | Entry in `activity.md`: request, files, review decision, test results, measurement, limits, status |

Checked in revision 2: the `invalid` case fields (3.4). Not checked while planning: Bedrock Converse
behaviour with an API key from the main process (no network allowed here), and DOM build time in a real window.
