# Visual-Programming_VPP

A card-based visual programming app (Electron). Build a program by placing and linking cards; Python templates for every card are in `card_templates/`.

## Run

```
npm install
npm start
```

## Test

```
python -m unittest discover -s tests
python -m card_templates.testing
python -m card_templates.ports_export --check
python -m card_templates.templates_export --check
node tests/ports_logic.test.js
node tests/request.test.js
node tests/meter.test.js
node tests/main_pure.test.js
node tests/settings.test.js
node tests/flow.test.js
node tests/hover.test.js
node tests/summary.test.js
```

Python 3.10+ (tested on 3.13), Node with Electron 45, no other packages.

## Folders

| Path | What |
| --- | --- |
| `main.js`, `preload.js`, `lockout.js` | Electron shell, local accounts, key storage |
| `prototype/` | the app page (`app.js`, `ports.js`, `catalog.js`, `templates.js`, ...) |
| `card_templates/` | Python template for each card, manifest, exporters |
| `tests/` | Python and Node tests |
| `Cards.md` | the card list and port rules (generated part: `python -m card_templates.ports_export`) |
| `final_check/` | audit reports, notes and archived trial builds |

## Flow chart, explanations, summary

- Right column: a flow chart of the program (Chart or List). Toolbar button **Hide flow** closes it. It starts closed when the window is under 1100 px wide.
- Cards and the card list show a plain title and one sentence. Rest the mouse on a card for 2 s (or focus it and press ? or F1) to see a full explanation. Esc closes it. Turn it off, or change the wait, in the Model tab.
- **Generate** opens a dialog with a one-sentence summary. With an API key set, one small model request writes it (the key stays in the main process). Without a key, the app writes the sentence and says so. **Yes, continue** is disabled until a sentence shows; **Go back** cancels the request. Clicking **Generate** is the consent: the request goes out as soon as the dialog opens, and the dialog says "Sending one small request, about N tokens." A try waits at most 8 s; with one retry after a connection error or HTTP 5xx the wait can reach about 17 s.
