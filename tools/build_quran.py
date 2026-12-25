"""Pack Tanzil text, QAC morphology and a Persian translation into data/quran.js.

Inputs (not committed; see README): q2.txt, morph.txt, fooladvand.txt in the directory given as argv[1].
Every packed ayah is re-joined and compared with the Tanzil file, so the text cannot drift.
"""
import collections, json, re, sys
from pathlib import Path

work = Path(sys.argv[1]); out = Path(__file__).resolve().parent.parent / "data"
raw = (work / "q2.txt").read_text(encoding="utf-8").splitlines()
text = {}
for line in raw:
    if line and line[0].isdigit():
        s, a, t = line.split("|", 2); text[int(s), int(a)] = t
notice = "\n".join(l for l in raw if l.startswith("#"))
assert len(text) == 6236
BASMALA = " ".join(text[1, 1].split())
trans = {}
for line in (work / "fooladvand.txt").read_text(encoding="utf-8").splitlines():
    if line and line[0].isdigit():
        s, a, t = line.split("|", 2); trans[int(s), int(a)] = t
seg = collections.defaultdict(list)
for line in (work / "morph.txt").read_text(encoding="utf-8").splitlines():
    if not line.strip(): continue
    loc, form, pos, feats = (line.split("\t") + [""] * 4)[:4]
    s, a, w, _ = map(int, loc.split(":")); seg[s, a, w].append((form, pos, feats))

tags, tagi, roots, rooti, lemmas, lemi = [], {}, [], {}, [], {}
def idx(v, L, D):
    if v not in D: D[v] = len(L); L.append(v)
    return D[v]
suras, bad = [], []
for s in range(1, 115):
    ay = []
    for a in range(1, max(k[1] for k in text if k[0] == s) + 1):
        t = text[s, a]; words = t.split(" ")

        ms = []; w = 1
        while (s, a, w) in seg: ms.append(seg[s, a, w]); w += 1
        # QAC writes "ba'da ma" and "il yasin" as one word where Tanzil has two; follow Tanzil's division.
        if (s, a) in {(2, 181), (8, 6), (13, 37)}:
            i = next(i for i, m in enumerate(ms) if [x[2].split("LEM:")[-1] for x in m] == ["بَعْد", "ما"])
            ms[i:i + 1] = [ms[i][:1], ms[i][1:]]
        shared_final = (s, a) == (37, 130)
        # Tanzil prefixes the basmala to ayah 1 and keeps pause marks as separate tokens.
        skip = 4 if a == 1 and s not in (1, 9) else 0
        real = [i for i, x in enumerate(words) if i >= skip and re.search(r"[\u0621-\u064a\u0671]", x)]
        if len(real) != len(ms) + int(shared_final):
            bad.append((s, a)); ms = []  # the two sources split words differently here; show no analysis
        an = []
        for m in ms:
            stem = next((x for x in m if "PREF" not in x[2] and "SUFF" not in x[2]), m[0])
            f = stem[2].split("|")
            root = next((x[5:] for x in f if x.startswith("ROOT:")), ""); lem = next((x[4:] for x in f if x.startswith("LEM:")), "")
            tg = stem[1] + "|" + "|".join(x for x in f if not x.startswith(("ROOT:", "LEM:", "FAM:")))
            pre = [x[2].split("|") for x in m[:m.index(stem)]]; suf = [x[2].split("|") for x in m[m.index(stem) + 1:]]
            tg += "~" + ",".join(next((y[4:] for y in p if y.startswith("LEM:")), p[0]) for p in pre) + "~" + ",".join(p[-1] for p in suf)
            an.append([idx(root, roots, rooti), idx(lem, lemmas, lemi), idx(tg, tags, tagi)])
        row = [t, skip, trans[s, a], [x for z in an for x in z]]
        if shared_final:
            assert words[-2:] == ["إِلْ", "يَاسِينَ"] and "PN" in ms[-1][0][2]
            row.append([0, 1, 2, 2])
        ay.append(row)
    suras.append(ay)
assert all(suras[s - 1][a - 1][0] == t for (s, a), t in text.items())
print("ayahs", len(text), "word-count mismatches", len(bad), bad[:8], "roots", len(roots), "tags", len(tags))
data = dict(notice=notice, tags=tags, roots=roots, lemmas=lemmas, suras=suras)
(out / "quran.js").write_text("window.QURAN=" + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
print((out / "quran.js").stat().st_size)
