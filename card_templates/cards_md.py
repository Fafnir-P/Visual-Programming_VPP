"""Reads Cards.md so tests can check that templates and the card list agree."""
from __future__ import annotations

import pathlib
import re

DEFAULT_PATH = pathlib.Path(__file__).resolve().parent.parent / "Cards.md"

# Column header in Cards.md -> key in the returned dict. Columns are found by header name, not by position.
COLUMNS = {"No.": "number", "Name": "name", "Easy name": "easy", "In short": "short",
           "Category": "category", "Group": "group", "What it does": "description"}


def read_cards_md(path: str | pathlib.Path = DEFAULT_PATH) -> list[dict]:
    """Return ``[{"number", "name", "easy", "short", "category", "group", "description"}, ...]`` in file order.

    Raises ValueError naming the card when a table lacks one of the columns or a cell is empty."""
    cards = []
    header: list[str] = []
    for line in pathlib.Path(path).read_text(encoding="utf8").splitlines():
        if line.startswith("| No. |"):
            header = [c.strip() for c in line.split("|")[1:-1]]
        elif re.match(r"^\| \d{3} \|", line):
            cell = [c.strip() for c in line.split("|")[1:-1]]
            label = f"card {cell[0]} {cell[1] if len(cell) > 1 else ''}".strip()
            card = {}
            for head, key in COLUMNS.items():
                if head not in header or header.index(head) >= len(cell):
                    raise ValueError(f"Cards.md: {label}: column '{head}' is missing")
                card[key] = cell[header.index(head)]
                if not card[key]:
                    raise ValueError(f"Cards.md: {label}: column '{head}' is empty")
            card["number"] = int(card["number"])
            cards.append(card)
    return cards
