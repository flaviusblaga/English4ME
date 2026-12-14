# Appends school-year units to js/school-g<grade>.js from a compact text file.
# Authoring aid only (the app never runs it). Usage:
#   python scripts/add-units.py <grade> <units.txt>
#
# Format, one record per line ("|" separates fields; blank lines and # ignored):
#   U|<n>|<title>|<emoji>
#   W|<en>|<ro>|<emoji>|<example>
#   S|<en sentence>|<ro>|<emoji>|<blank word>|<wrong1>;<wrong2>;<wrong3>
#   R|<n>|<title>|<unit,unit,...>          (a review unit)
# The gap is the FIRST whole-word occurrence of <blank word> in the sentence.
# Refuses (and writes nothing) on: a word or picture already used in the grade,
# a blank word not found, a wrong option equal to the answer, cedilla ş/ţ,
# unit numbers out of order.
import json, re, sys, pathlib

grade, src = sys.argv[1], sys.argv[2]
root = pathlib.Path(__file__).resolve().parent.parent
target = root / "js" / f"school-g{grade}.js"
const = f"G{grade.upper()}_UNITS"

existing = target.read_text(encoding="utf-8") if target.exists() else None
used_words, used_pics, last_n = set(), set(), 0
if existing:
    used_words = set(re.findall(r'\{ en: "((?:[^"\\]|\\.)*)", ro: "(?:[^"\\]|\\.)*", emoji: "[^"]*", example:', existing))
    used_pics = set(re.findall(r'ro: "(?:[^"\\]|\\.)*", emoji: "([^"]*)", example:', existing))
    nums = [int(x) for x in re.findall(r"\bn: (\d+),", existing)]
    last_n = max(nums) if nums else 0

errors, units, cur = [], [], None
for i, raw in enumerate(pathlib.Path(src).read_text(encoding="utf-8").splitlines(), 1):
    line = raw.strip()
    if not line or line.startswith("#"):
        continue
    f = [x.strip() for x in line.split("|")]
    kind = f[0]
    if re.search("[şţŞŢ]", line):
        errors.append(f"line {i}: cedilla diacritics")
    if kind == "U":
        cur = {"n": int(f[1]), "title": f[2], "emoji": f[3], "words": [], "sentences": []}
        units.append(cur)
    elif kind == "R":
        units.append({"n": int(f[1]), "title": f[2], "emoji": "⭐", "review": [int(x) for x in f[3].split(",")]})
        cur = None
    elif kind == "W":
        en, ro, pic, ex = f[1:5]
        if en in used_words: errors.append(f"line {i}: word already taught: {en}")
        if pic in used_pics: errors.append(f"line {i}: picture already used: {pic} ({en})")
        used_words.add(en); used_pics.add(pic)
        cur["words"].append({"en": en, "ro": ro, "emoji": pic, "example": ex})
    elif kind == "S":
        en, ro, pic, blank, wrong = f[1:6]
        wrong = [w.strip() for w in wrong.split(";")]
        m = re.search(r"(?<![\w'])" + re.escape(blank) + r"(?![\w'])", en)
        if not m: errors.append(f"line {i}: blank '{blank}' not in: {en}"); continue
        if blank in wrong or len(wrong) != 3: errors.append(f"line {i}: need 3 wrong options, none = answer")
        gap = en[: m.start()] + "____" + en[m.end():]
        cur["sentences"].append({"en": en, "ro": ro, "emoji": pic, "blankWord": blank, "blankSentence": gap, "distractorWords": wrong})
    else:
        errors.append(f"line {i}: unknown record {kind}")

for k, u in enumerate(units):
    if u["n"] != last_n + 1 + k: errors.append(f"unit {u['n']}: expected {last_n + 1 + k}")
    if "review" not in u and (len(u["words"]) < 8 or len(u["sentences"]) < 8):
        errors.append(f"unit {u['n']}: needs at least 8 words and 8 sentences")

if errors:
    print("\n".join(errors)); sys.exit(1)

def js(v): return json.dumps(v, ensure_ascii=False)
out = []
for u in units:
    if "review" in u:
        out.append(f'  {{ n: {u["n"]}, title: {js(u["title"])}, emoji: "⭐", review: [{", ".join(map(str, u["review"]))}] }},\n')
        continue
    s = f'  {{\n    n: {u["n"]}, title: {js(u["title"])}, emoji: {js(u["emoji"])},\n    words: [\n'
    for w in u["words"]:
        s += f'      {{ en: {js(w["en"])}, ro: {js(w["ro"])}, emoji: {js(w["emoji"])}, example: {js(w["example"])} }},\n'
    s += "    ],\n    sentences: [\n"
    for x in u["sentences"]:
        s += (f'      {{ en: {js(x["en"])}, ro: {js(x["ro"])}, emoji: {js(x["emoji"])},\n'
              f'        blankWord: {js(x["blankWord"])}, blankSentence: {js(x["blankSentence"])}, distractorWords: {js(x["distractorWords"])} }},\n')
    s += "    ],\n  },\n"
    out.append(s)

if existing:
    idx = existing.rstrip().rfind("];")
    text = existing[:idx] + "".join(out) + "];\n"
else:
    text = (f"// School year, grade {grade}: one unit a week. Topics and grammar follow the\n"
            f"// official Romanian programme (docs/curriculum-ro.md); every word and\n"
            f"// sentence is the app's own. Map: docs/year-maps.md.\n\nexport const {const} = [\n" + "".join(out) + "];\n")
target.write_text(text, encoding="utf-8")
print(f"added {len(units)} units to {target.name} (now up to unit {units[-1]['n'] if units else last_n})")
