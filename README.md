# PVP (Project-Visual-Programming) is a desktop app for building software from cards. Users assemble an app from a library of 209 reviewed cards. They do not write code. Generation produces a Python project and needs the user's own AWS Bedrock API key.

# Features

Card library. 209 cards in 8 categories: UI, backend, data, logic, triggers, integrations, AI, and output. A collapsible sidebar offers category filters and search.
Select, drag, link. Click a card to select it and drag it on the canvas. To link, press on a port, drag, and release. The line snaps to the nearest port of the opposite type.
Typed ports. Each card has input and output ports in 10 colour classes. Only matching colours connect. A wrong link is refused with a clear message that names both cards and the broken rule.
Start and End cards. A Start card is on the canvas by default. End cards close a flow.
Run order. An Order tab lets users set the order of cards.
Flow chart. A chart on the right shows the app's flow. Code draws it, with no AI.
Plain titles and hover cards. Each card has an easy title and a one-line summary. Hover for 2 seconds and an enlarged card explains it in technical language.
Generate. A confirm window opens first. If something is missing, a second window lists where and what: an unlinked required input, no Start, or no End. The user can go back or generate anyway.
Python templates. Each card has a tested Python template. The app builds the card code files and main.py itself, and calls the model only for gaps.
Bedrock settings and sign-in. Users enter their own key, choose from 22 regions with an "Auto" option, and pick from 86 text models. With local sign-in, the key is saved encrypted. Without sign-in, it stays in memory.
Results: an estimated 0 model tokens for the order-line task, against about 982 for the vibeCoding baseline. Request input fell about 50%. All figures are estimates (characters divided by 4).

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
