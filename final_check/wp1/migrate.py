"""One-off: add the Easy name / In short columns to Cards.md with placeholder texts."""
import re, pathlib
p = pathlib.Path("Cards.md"); out = []
def first_sentence(d):
    m = re.match(r"(.+?[.!?])(\s|$)", d)
    s = m.group(1) if m else d
    s = s.rstrip(".!?") + "."
    if len(s) > 100:
        s = s[:96].rsplit(" ", 1)[0].rstrip(",;:") + "..."
    return s.replace("|", "/")
for line in p.read_text(encoding="utf8").split("\n"):
    c = [x.strip() for x in line.split("|")[1:-1]]
    if line.startswith("| No. | Name | Category"):
        line = "| No. | Name | Easy name | In short | Category | Group | What it does | Inputs | Outputs |"
    elif line.startswith("| --- | --- | --- | --- | --- | --- | --- |") and len(c) == 7:
        line = "| --- | --- | --- | --- | --- | --- | --- | --- | --- |"
    elif re.match(r"^\| \d{3} \|", line) and len(c) == 7:
        c[2:2] = [c[1][:28].rstrip(), first_sentence(c[4])]
        line = "| " + " | ".join(c) + " |"
    out.append(line)
p.write_text("\n".join(out), encoding="utf8", newline="\n")
