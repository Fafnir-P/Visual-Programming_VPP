"""Card texts (Cards.md easy name / in short) and the generated prototype/explain.js."""
import json
import pathlib
import re
import sys
import tempfile
import unittest

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from card_templates import REGISTRY, load_all  # noqa: E402
from card_templates import explain_export, ports  # noqa: E402
from card_templates.cards_md import read_cards_md  # noqa: E402

load_all()
CARDS = read_cards_md()
JARGON = ["string", "boolean", "integer", "float", "array", "JSON", "CSV", "regex", "API", "CRUD", "schema",
          "payload", "parse", "serialize", "null", "index", "query", "SQL", "idempotent", "async", "callback",
          "endpoint", "iterate", "enum"]
# Jargon words that may stay in an easy name or summary. At most 10; each needs a reviewer note.
ALLOW = {
    # "csv": "Import / Export cards: file type the user knows by this name",
}
MAX_ALLOW = 10


def _json_after(path, marker, closer):
    text = (ROOT / "prototype" / path).read_text(encoding="utf8")
    start = text.index(marker) + len(marker)
    return json.loads(text[start:text.index(closer, start)])


def _catalog():
    text = (ROOT / "prototype" / "catalog.js").read_text(encoding="utf8")
    body = text[text.index("const CATALOG = [") + len("const CATALOG = ["):text.index("\n];\n\nfunction getCategory")]
    return json.loads("[" + body + "]")


def _is_placeholder(card):
    """A card whose texts have not been written yet: easy name is the technical name."""
    return card["easy"] == card["name"][:28].rstrip()


class Texts(unittest.TestCase):
    def test_209_cards_with_easy_and_short(self):
        self.assertEqual(len(CARDS), len(REGISTRY))
        for c in CARDS:
            self.assertTrue(c["easy"].strip(), c["name"])
            self.assertLessEqual(len(c["easy"]), 28, c["name"])
            self.assertLessEqual(len(c["short"]), 100, c["name"])
            self.assertTrue(c["short"].endswith("."), c["name"])
            self.assertNotIn("|", c["easy"] + c["short"], c["name"])

    def test_easy_names_are_unique(self):
        easy = [c["easy"].lower() for c in CARDS]
        dup = sorted({e for e in easy if easy.count(e) > 1})
        self.assertEqual(dup, [], "easy names used twice")

    def test_sentence_case_and_verb_first(self):
        """Easy names: sentence case (only the first word, ID and AI are capitalised). Summaries start with a verb."""
        bad = []
        for c in CARDS:
            if any(w[0].isupper() and w not in ("ID", "AI") for w in c["easy"].split()[1:] if w[0].isalpha()):
                bad.append(f"{c['name']}: easy name {c['easy']!r}")
            if c["short"].split()[0] in ("You", "Your"):
                bad.append(f"{c['name']}: summary starts with 'You'")
        self.assertEqual(bad, [])

    def test_no_jargon_in_written_texts(self):
        self.assertLessEqual(len(ALLOW), MAX_ALLOW)
        bad = []
        for c in CARDS:
            if _is_placeholder(c):
                continue
            for word in JARGON:
                if word.lower() in ALLOW:
                    continue
                if re.search(r"\b" + re.escape(word) + r"\b", c["easy"] + " " + c["short"], flags=re.I):
                    bad.append(f"{c['name']}: {word}")
        self.assertEqual(bad, [])

    def test_reader_names_the_card_when_a_column_is_missing(self):
        text = (ROOT / "Cards.md").read_text(encoding="utf8").replace(" Easy name |", "", 1)
        with tempfile.TemporaryDirectory() as tmp:
            p = pathlib.Path(tmp) / "Cards.md"
            p.write_text(text, encoding="utf8")
            with self.assertRaises(ValueError) as cm:
                read_cards_md(p)
        self.assertIn("Easy name", str(cm.exception))
        self.assertIn("001", str(cm.exception))


class Catalog(unittest.TestCase):
    def test_catalog_carries_easy_and_short(self):
        cat = {e["title"]: e for e in _catalog()}
        self.assertEqual(len(cat), 209)
        for c in CARDS:
            self.assertEqual(cat[c["name"]]["easy"], c["easy"])
            self.assertEqual(cat[c["name"]]["short"], c["short"])


class ExplainJs(unittest.TestCase):
    EXPLAIN = _json_after("explain.js", "const EXPLAIN = ", ";\n")

    def test_check_passes_and_is_idempotent(self):
        self.assertEqual(explain_export.main(["--check"]), 0)
        self.assertEqual(explain_export.build_explain_js(), explain_export.build_explain_js())

    def test_one_entry_per_card_with_the_expected_fields(self):
        self.assertEqual(sorted(self.EXPLAIN), sorted(REGISTRY))
        self.assertEqual(len(self.EXPLAIN), 209)
        for name, e in self.EXPLAIN.items():
            self.assertEqual(sorted(e), ["effects", "errors", "idempotent", "phase", "purpose"], name)
            self.assertTrue(e["purpose"], name)
            self.assertLessEqual(len(e["errors"]), explain_export.MAX_ERRORS, name)
            for err in e["errors"]:
                self.assertLessEqual(len(err), explain_export.MAX_ERROR_CHARS, name)

    def test_purpose_is_the_cards_md_sentence(self):
        for c in CARDS:
            self.assertEqual(self.EXPLAIN[c["name"]]["purpose"], c["description"])

    def test_errors_come_from_invalid_labels(self):
        for name, e in self.EXPLAIN.items():
            labels = {" ".join(str(i["label"]).split()) for i in REGISTRY[name].invalid}
            for err in e["errors"]:
                self.assertTrue(err in labels or (not labels and err == explain_export.NO_ERROR_TEXT), name)

    def test_every_effect_is_mapped(self):
        for spec in REGISTRY.values():
            for eff in spec.effects:
                self.assertIn(eff, explain_export.EFFECT_TEXT, spec.name)
            self.assertIn(spec.phase, explain_export.PHASE_TEXT, spec.name)
            e = self.EXPLAIN[spec.name]
            self.assertEqual(len(e["effects"]), max(1, len(spec.effects)), spec.name)
            self.assertEqual(e["idempotent"], bool(spec.idempotent), spec.name)

    def test_unknown_effect_fails_the_export(self):
        spec = next(iter(REGISTRY.values()))
        old = spec.effects
        spec.effects = old + ("teleport",)
        try:
            with self.assertRaises(ValueError):
                explain_export.build_explain()
        finally:
            spec.effects = old

    def test_size_cap(self):
        size = (ROOT / "prototype" / "explain.js").stat().st_size
        self.assertLessEqual(size, 100 * 1024)


class PortsAndSettingsMatch(unittest.TestCase):
    """What the large card shows (ports from catalog.js, settings from templates.js) matches the templates."""

    def test_ports_in_catalog_match_the_templates(self):
        for e in _catalog():
            p = ports.ports_for_card(REGISTRY[e["title"]])
            for side in ("inputs", "outputs"):
                self.assertEqual([x["id"] for x in e["ports"][side]], [x["name"] for x in p[side]], e["title"])

    def test_settings_in_templates_js_match_the_templates(self):
        text = (ROOT / "prototype" / "templates.js").read_text(encoding="utf8")
        start = text.index("const CARD_TEMPLATES = ") + len("const CARD_TEMPLATES = ")
        tpl = json.loads(text[start:text.rindex("};") + 1])
        self.assertEqual(sorted(tpl), sorted(REGISTRY))
        for name, spec in REGISTRY.items():
            self.assertEqual([s["name"] for s in tpl[name]["settings"]], list(spec.config), name)


if __name__ == "__main__":
    unittest.main()
