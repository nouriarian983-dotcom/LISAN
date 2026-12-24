"""Compile the plain-text course files into data/course.js and check their references.

With a work directory in argv[1] it also cuts the audio clips (needs ffmpeg, the DLI tapes,
align.json and the Lingua Libre clips); without it, data/audio.json from the last cut is reused.
"""
import json, re, shutil, subprocess, sys
from pathlib import Path

root = Path(__file__).resolve().parent.parent
D, A = root / "data", root / "audio"
bare = lambda s: re.sub(r"[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]", "", s)
def lines(name): return [l for l in (D / name).read_text(encoding="utf-8").splitlines() if l.strip()]
def pairs(s): return [x.split(":", 1) for x in s.split(";") if x]

letters, read, mode = [], [], ""
for l in lines("reading.txt"):
    if l.startswith("@"): mode = l[1:]; continue
    if l.startswith("#"): continue
    f = l.split("|")
    if mode == "letters": letters.append(dict(l=f[0], name=f[1], fa=f[2], how=f[3], place=f[4]))
    else: read.append(dict(id=f[0], title=f[1], letters=f[2].split(), text=f[3], syll=f[4].split(" • "), words=pairs(f[5])))

dlg = []
for l in lines("dialogues.txt"):
    if l.startswith("# "):
        i, page, title, ctx = l[2:].split("|"); dlg.append(dict(id=i, page=page, title=title, ctx=ctx, lines=[], notes=[], vocab=[]))
    elif l[:2] == "* ": dlg[-1]["notes"].append(l[2:])
    elif l[:2] == "+ ": dlg[-1]["vocab"].append(l[2:].split("|"))
    else:
        f = l.split("|"); assert len(f) == 3, l; dlg[-1]["lines"].append(f)

gram = []
split = lambda s, sep: [x.strip() for x in s.split(sep) if x.strip()]
for l in lines("grammar.txt"):
    k, r = l[:2], l[2:]
    if k == "# ":
        i, t, lev, ch = r.split("|"); g = dict(id=i, title=t, level=lev, ch=ch, text="", tab=[], ex=[], q=[]); gram.append(g)
    elif k == "$ ": g["tab"].append([split(x, ";") for x in r.split(" / ")]); assert len({len(x) for x in g["tab"][-1]}) == 1, l
    elif k == "= ": g["ex"].append(r.split("|"))
    elif k == "? ":
        k, ask, a, o, why = r.split("|"); g["q"].append(dict(k=k, ask=ask, a=a, opts=[x for x in o.split(";") if x], why=why))
    elif k == "> ": ask, a, why = r.split("|"); g["q"].append(dict(k="W", t="build", ask=ask, a=a, why=why))
    elif k == "x ":
        ask, a, fix, why = r.split("|"); assert a in ask.split(), l; g["q"].append(dict(k="G", t="fix", ask=ask, a=a, fix=fix, why=why))
    elif k == ": ":
        ask, w = r.split("|"); w = [x.split("=") for x in w.split(";")]; assert all(x[0] in ask for x in w), l
        g["q"].append(dict(k="G", t="parse", ask=ask, w=w))
    else: g["text"] += l + " "

listen = []
for l in lines("listen.txt"):
    if l.startswith("#"): continue
    i, lev, t, ar, tr, q, a, o, w, ph = l.split("|")
    listen.append(dict(id=i, level=int(lev), title=t, ar=ar, fa=tr, q=q, a=a, opts=o.split(";"), w=[x.split("=") for x in w.split(";")], ph=ph))

lex = []
for l in lines("lexicon.txt"):
    if l.startswith("# ریشه|"): lex.append(None); continue
    if l.startswith("# "): r, core, ir, trap = l[2:].split("|"); lex.append(dict(root=r, core=core, ir=ir, trap=trap))
    elif not lex or lex[-1] is None: continue
    elif l[0] == ">": lex[-1]["fam"] = [x.split("~") for x in l[2:].split(";")]
    elif l[0] == "~": lex[-1]["syn"] = l[2:]
    elif l[0] == "@": lex[-1]["claim"] = dict(zip(("grade", "text", "cog", "src"), l[2:].split("|")))
lex = [x for x in lex if x]
assert all("fam" in x and "claim" in x and all(len(f) == 3 for f in x["fam"]) for x in lex)

texts = []
for l in lines("texts.txt"):
    if l.startswith("# "): texts.append(dict(zip(("id", "title", "ref", "date", "level", "src"), l[2:].split("|")), lines=[]))
    else: texts[-1]["lines"].append(l.split("|"))

quran = json.loads((D / "quran.js").read_text(encoding="utf-8")[len("window.QURAN="):])
skel = lambda s: re.sub("[^\u0621-\u064a]|[\u0640أإآٱاىیيوؤئء]", "", s)
for g in gram:
    for e in g["ex"]:
        if len(e) > 2: s, y = map(int, e[2].split(":")); assert skel(e[0]) in skel(quran["suras"][s - 1][y - 1][0]), e
bridge = []
for l in lines("bridge.txt"):
    if l.startswith("#"): continue
    x = l.split("|"); s, y = map(int, x[4].split(":")); assert skel(x[3]) in skel(quran["suras"][s - 1][y - 1][0]), x
    bridge.append(x)
suras = []
for l in lines("quran_units.txt"):
    if l.startswith("#"): continue
    i, rule, w = l.split("|"); w = [x.split(";") for x in w.split("/")]
    ay = quran["suras"][int(i) - 1]
    got = [len(x) for x in w]; want = [len(a[3]) // 3 for a in ay]
    assert got == want, (i, got, want)
    suras.append(dict(id=i, rule=rule, w=w))

if len(sys.argv) > 1:
    work = Path(sys.argv[1]); align = json.loads((work / "align.json").read_text()); ll = json.loads((work / "ll.json").read_text())
    shutil.rmtree(A, ignore_errors=True); A.mkdir()
    windows = json.loads((work / "windows.json").read_text()); clips = {}
    def cut(f, a, b, out):
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-ss", f"{a:.2f}", "-to", f"{b:.2f}", "-i", str(work / f), "-ac", "1", "-ar", "22050", "-af", "highpass=f=80,loudnorm=I=-18,afade=t=in:d=0.03", "-b:a", "40k", str(A / (out + ".mp3"))], check=True)
    for d in dlg:
        al = align.get(d["id"])
        if not al: continue
        key, off, L = "d" + d["id"].replace(".", "_"), al["off"], al["lines"]
        hits = [x for x in L if x]
        if not hits: continue
        if sum(x[2] >= .7 for x in hits) * 2 < len(L): f, a, b = windows[d["id"]]; cut(f, a, b, key)  # weak match: keep the whole hand-set window
        else: cut(al["file"], max(0, off + hits[0][0] - (3 if L[0] is None else .3)), off + hits[-1][1] + .5, key)
        ok = []
        for i, x in enumerate(L):
            good = bool(x) and x[2] >= .7 and x[1] - x[0] < 1 + .75 * len(d["lines"][i][1].split())
            if good:
                lo = max((y[1] for y in L[:i] if y), default=0); hi = min((y[0] for y in L[i + 1:] if y), default=1e9)
                cut(al["file"], off + max(x[0] - .25, min(lo, x[0])), off + min(x[1] + .3, max(hi, x[1])), f"{key}_{i}")
            ok.append(good)
        clips[d["id"]] = ok
    info, words, credit = ll["info"], {}, {}
    def use(z):
        i = info.get(z[2]); 
        if not i or not (work / "ll" / (i["id"] + ".mp3")).exists(): return None
        shutil.copy(work / "ll" / (i["id"] + ".mp3"), A); credit[i["id"]] = [z[0], z[1], i["lic"], "https://commons.wikimedia.org/wiki/" + z[2].replace(" ", "_")]
        return i["id"]
    for w, v in ll["vocab"].items():
        got = [dict(id=use(z), by=z[0]) for z in v if use(z)]
        if got: words[w] = got
    groups = {}
    for k, x, y, a, b in ll["pairs"]:
        if a[0] == b[0] and use(a) and use(b): groups.setdefault(k, []).append([dict(id=use(a), w=x, by=a[0]), dict(id=use(b), w=y, by=b[0])])
    for f in (work / "omni" / "mp3").glob("o_*.mp3"): shutil.copy(f, A)
    (D / "audio.json").write_text(json.dumps(dict(clips=clips, words=words, pairs=[dict(k=k, items=v) for k, v in groups.items()], credit=credit), ensure_ascii=False, indent=0), encoding="utf-8")

audio = json.loads((D / "audio.json").read_text(encoding="utf-8"))
for d in dlg: d["clips"] = audio["clips"].get(d["id"])
duas = []
for part in re.split(r"^==(?!=)", (D / "sahifa.txt").read_text(encoding="utf-8"), flags=re.M)[1:]:
    head, body = part.split("\n", 1); t = re.sub(r"'''|=+\s*$", "", head).strip()
    duas.append([t, re.sub(r"\{\{.*?\}\}|\[\[|\]\]|'''|<[^>]+>", "", body).strip()])
course = dict(letters=letters, read=read, dlg=dlg, gram=gram, listen=listen, bridge=bridge, suras=suras, lex=lex, texts=texts, sahifa=duas, words=audio["words"], pairs=audio["pairs"], credit=audio["credit"])
(D / "course.js").write_text("window.COURSE=" + json.dumps(course, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
print({k: len(v) for k, v in course.items()}, "line clips", sum(sum(c or []) for c in audio["clips"].values()), "of", sum(len(d["lines"]) for d in dlg))
