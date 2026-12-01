"""Writes prototype/explain.js: the data the large hover card needs that exists nowhere else.

    python -m card_templates.explain_export          rewrite prototype/explain.js
    python -m card_templates.explain_export --check  exit 1 if the file is out of date

One entry per card title: purpose (the "What it does" sentence of Cards.md), phase, errors (labels of the
card's invalid cases), effects and idempotent. Ports and settings are NOT repeated here: the app reads them
from catalog.js and templates.js. Easy name and summary live in catalog.js only.
"""
from __future__ import annotations

import json
import pathlib
import sys

from . import REGISTRY, load_all
from .cards_md import DEFAULT_PATH, read_cards_md

ROOT = pathlib.Path(__file__).resolve().parent.parent
EXPLAIN_JS = ROOT / "prototype" / "explain.js"
MAX_BYTES = 100 * 1024
MAX_ERRORS = 4
MAX_ERROR_CHARS = 120
NO_EFFECT_TEXT = "Nothing is saved or sent"
NO_ERROR_TEXT = "None: this card has no known problem"

PHASE_TEXT = {"generation": "build time", "runtime": "local runtime", "human": "a person brings the answer"}
EFFECT_TEXT = {
    "reads_store": "Reads saved records",
    "writes_store": "Writes saved records",
    "outbox": "Puts a message in the outbox",
    "view": "Shows something on the screen",
    "file_text_in": "Reads a text file the user picks",
    "file_text_out": "Writes a text file",
}


def build_explain(path: pathlib.Path = DEFAULT_PATH) -> dict:
    load_all()
    out = {}
    for row in read_cards_md(path):
        spec = REGISTRY[row["name"]]
        unknown = [e for e in spec.effects if e not in EFFECT_TEXT]
        if unknown:
            raise ValueError(f"{row['name']}: no wording for effect {unknown[0]!r}; add it to EFFECT_TEXT")
        if spec.phase not in PHASE_TEXT:
            raise ValueError(f"{row['name']}: no wording for phase {spec.phase!r}")
        errors: list[str] = []
        for case in spec.invalid:
            label = " ".join(str(case.get("label", "")).split())[:MAX_ERROR_CHARS]
            if label and label not in errors:
                errors.append(label)
        out[row["name"]] = {"purpose": row["description"], "phase": PHASE_TEXT[spec.phase],
                            "errors": errors[:MAX_ERRORS] or [NO_ERROR_TEXT],
                            "effects": [EFFECT_TEXT[e] for e in spec.effects] or [NO_EFFECT_TEXT],
                            "idempotent": bool(spec.idempotent)}
    return out


def build_explain_js(path: pathlib.Path = DEFAULT_PATH) -> str:
    head = ("// ============================================================================\n"
            "// CARD EXPLANATIONS  (GENERATED: do not edit by hand)\n"
            "// ============================================================================\n"
            "// Written by:  python -m card_templates.explain_export\n"
            "// Source: Cards.md (purpose) and card_templates/ (phase, errors, effects, idempotent).\n"
            "// Ports and settings are not repeated here: read them from CATALOG and CARD_TEMPLATES.\n"
            "// Loaded after templates.js.\n")
    return head + "const EXPLAIN = " + json.dumps(build_explain(path), ensure_ascii=True, indent=1) + ";\n"


def main(argv: list[str]) -> int:
    new = build_explain_js()
    size = len(new.encode("utf8"))
    if size > MAX_BYTES:
        print(f"explain.js is {size} bytes, over the {MAX_BYTES} byte cap")
        return 1
    if "--check" in argv:
        if not EXPLAIN_JS.exists() or EXPLAIN_JS.read_text(encoding="utf8") != new:
            print("out of date: prototype/explain.js")
            return 1
        return 0
    EXPLAIN_JS.write_text(new, encoding="utf8", newline="\n")
    print(f"wrote {EXPLAIN_JS.name} ({len(REGISTRY)} cards, {size} bytes)")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
