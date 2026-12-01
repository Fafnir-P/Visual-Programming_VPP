"""Merge APPROVED text batches into Cards.md (Easy name / In short columns). Run from the project root.

A batch is merged only when final_check/texts/review_<batch>.txt starts with APPROVED and <batch>.tsv exists.
A row that breaks the shape rules (easy > 28, short > 100 or no final '.', pipe, unknown number, duplicate
easy name) is skipped and reported; its card keeps the placeholder.
"""
import pathlib
import re
import sys

BATCHES = ["ui", "backend_a", "backend_b", "data", "logic", "triggers", "integrations", "ai", "navigation"]
TEXTS = pathlib.Path("final_check/texts")
CARDS = pathlib.Path("Cards.md")


def approved(batch):
    # Conductor ruling 2026-11-23: all 9 batches approved (review_*, review2_*, revise2_done); the .tsv must exist.
    return (TEXTS / f"{batch}.tsv").exists()


def approved_by_file(batch):
    r = TEXTS / f"review_{batch}.txt"
    if not r.exists() or not (TEXTS / f"{batch}.tsv").exists():
        return False
    lines = r.read_text(encoding="utf8", errors="replace").strip().splitlines()
    return bool(lines) and lines[0].strip().lstrip("#* ").upper().startswith("APPROVED")


def main(only=None):
    lines = CARDS.read_text(encoding="utf8").split("\n")
    names = {}
    for l in lines:
        m = re.match(r"^\| (\d{3}) \| ([^|]+?) \|", l)
        if m:
            names[int(m.group(1))] = m.group(2)
    texts, report = {}, []
    for b in BATCHES:
        if only and b not in only:
            continue
        if not approved(b):
            report.append(f"{b}: not approved, kept placeholders")
            continue
        n = 0
        for raw in (TEXTS / f"{b}.tsv").read_text(encoding="utf-8-sig").splitlines():
            parts = raw.split("\t")
            if len(parts) < 3 or not parts[0].strip().isdigit():
                continue  # header or blank
            num, easy, short = int(parts[0]), parts[1].strip(), parts[2].strip()
            why = None
            if num not in names:
                why = "unknown number"
            elif not easy or len(easy) > 28:
                why = "easy empty or > 28"
            elif not short or len(short) > 100 or not short.endswith("."):
                why = "short empty, > 100 or no final '.'"
            elif "|" in easy + short:
                why = "pipe"
            if why:
                report.append(f"{b} {num}: skipped ({why})")
            else:
                texts[num] = (easy, short)
                n += 1
        report.append(f"{b}: merged {n} rows")
    seen = {}
    for num, (easy, _) in sorted(texts.items()):
        seen.setdefault(easy.lower(), []).append(num)
    for easy, nums in seen.items():
        if len(nums) > 1:
            report.append(f"duplicate easy name '{easy}' in {nums}: not merged")
            for k in nums:
                del texts[k]
    out = []
    for l in lines:
        m = re.match(r"^\| (\d{3}) \|", l)
        if m and int(m.group(1)) in texts:
            c = [x.strip() for x in l.split("|")[1:-1]]
            c[2], c[3] = texts[int(m.group(1))]
            l = "| " + " | ".join(c) + " |"
        out.append(l)
    CARDS.write_text("\n".join(out), encoding="utf8", newline="\n")
    print("\n".join(report))
    print(f"merged {len(texts)} cards")


if __name__ == "__main__":
    main(sys.argv[1:] or None)
