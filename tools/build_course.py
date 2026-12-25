"""Compile the plain-text course files into data/course.js and check their references.

With a work directory in argv[1] it also cuts the audio clips (needs ffmpeg, the DLI tapes,
the boundaries in data/tapes.json and the Lingua Libre clips); without it, data/audio.json from the last cut is reused.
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

by_dialogue_id = {d["id"]: d for d in dlg}
for line in lines("scenes.txt"):
    (i, context, ask, local, formal, reply, meaning, note, task,
     translation, prompt, answer, alternative, why) = line.split("|")
    assert answer != alternative
    dialogue = by_dialogue_id[i]
    assert "scene" not in dialogue and local != formal and all(line.split("|"))
    dialogue["scene"] = dict(context=context, ask=ask, local=local, formal=formal,
                             reply=reply, meaning=meaning, note=note, task=task,
                             translation=translation, prompt=prompt, answer=answer,
                             alternative=alternative, why=why)
assert all("scene" in d for d in dlg)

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
    elif k == "~ ":
        part, sentence, why = r.split("|")
        assert part in ("N", "V"), l
        match = re.fullmatch(r"([^\[]*)\[([^\]]+)([َُِْ])\](.*)", sentence)
        assert match, l
        before, stem, ending, after = match.groups()
        choices = "َُْ" if part == "V" else "َُِ"
        assert ending in choices, l
        g["q"].append(dict(k="G", t="ending", ask=sentence, before=before, stem=stem, after=after,
                           a=stem + ending, opts=[stem + mark for mark in choices if mark != ending], why=why))
    elif k == "> ": ask, a, why = r.split("|"); g["q"].append(dict(k="W", t="build", ask=ask, a=a, why=why))
    elif k == "x ":
        ask, a, fix, why = r.split("|"); assert a in ask.split(), l; g["q"].append(dict(k="G", t="fix", ask=ask, a=a, fix=fix, why=why))
    elif k == ": ":
        ask, w = r.split("|"); w = [x.split("=") for x in w.split(";")]; assert all(x[0] in ask for x in w), l
        g["q"].append(dict(k="G", t="parse", ask=ask, w=w))
    else: g["text"] += l + " "

by_grammar_id = {g["id"]: g for g in gram}
for line in lines("workshops.txt"):
    (i, goal, model, meaning, cue, ask, answer, other, why, task,
     standard, analysis, iraqi, note) = line.split("|")
    g = by_grammar_id[i]
    assert "work" not in g and answer != other and all(line.split("|"))
    g["work"] = dict(goal=goal, model=model, meaning=meaning, cue=cue, task=task,
                     standard=standard, analysis=analysis, iraqi=iraqi, note=note)
    # Append to keep previously stored question numbers stable.
    g["q"].append(dict(k="G", t="transfer", ask=ask, a=answer, opts=[other], why=why))
assert all("work" in g for g in gram)

transcripts = json.loads((D / "transcripts.json").read_text(encoding="utf-8"))
def spoken(text):
    text = bare(text).translate(str.maketrans("إآأچگقةى", "اااجككهي"))
    return re.sub("[^ء-ي]", "", text)

listen = []
for l in lines("listen.txt"):
    if l.startswith("#"): continue
    i, lev, t, ar, tr, q, a, o, w, ph = l.split("|")
    assert len(ph.split()) >= 3 and spoken(ph) in spoken(transcripts[i]), i
    listen.append(dict(id=i, raw=transcripts[i], level=int(lev), title=t, ar=ar, fa=tr, q=q, a=a, opts=o.split(";"), w=[x.split("=") for x in w.split(";")], ph=ph))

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
tajwid = dict(l.split("|", 1) for l in lines("tajwid.txt"))
suras = []
for l in lines("quran_units.txt"):
    if l.startswith("#"): continue
    i, rule, w = l.split("|"); w = [x.split(";") for x in w.split("/")]
    ay = quran["suras"][int(i) - 1]
    got = [len(x) for x in w]; want = [len(a[3]) // 3 for a in ay]
    assert got == want, (i, got, want)
    ask, answer, first, second, why = tajwid[i].split("|")
    suras.append(dict(id=i, rule=rule, w=w, check=dict(ask=ask, a=answer, opts=[first, second], why=why)))

tapes = json.loads((D / "tapes.json").read_text(encoding="utf-8"))
if len(sys.argv) > 1:
    work = Path(sys.argv[1])
    ll = json.loads((work / "ll.json").read_text())
    A.mkdir(exist_ok=True)
    clips = {}
    def cut(f, a, b, out):
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-ss", f"{a:.2f}", "-to", f"{b:.2f}", "-i", str(work / f), "-ac", "1", "-ar", "22050", "-af", "highpass=f=80,loudnorm=I=-18,afade=t=in:d=0.03", "-b:a", "40k", str(A / (out + ".mp3"))], check=True)
    for d in dlg:
        track = tapes.get(d["id"])
        if not track:
            continue
        times, tape = track["times"], Path("tape") / track["tape"]
        assert len(times) == len(d["lines"]) + 1 and all(a < b for a, b in zip(times, times[1:])), d["id"]
        key = "d" + d["id"].replace(".", "_")
        cut(tape, times[0], times[-1], key)
        enabled = []
        for i, (start, end) in enumerate(zip(times, times[1:])):
            enabled.append(i not in track["omit"])
            if enabled[-1]:
                cut(tape, start, end, f"{key}_{i}")
            else:
                (A / f"{key}_{i}.mp3").unlink(missing_ok=True)
        clips[d["id"]] = enabled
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
    for x in listen:
        shutil.copy(work / "omni" / "mp3" / ("o_" + x["id"] + ".mp3"), A)
    (D / "audio.json").write_text(json.dumps(dict(clips=clips, words=words, pairs=[dict(k=k, items=v) for k, v in groups.items()], credit=credit), ensure_ascii=False, indent=0), encoding="utf-8")

audio = json.loads((D / "audio.json").read_text(encoding="utf-8"))
for d in dlg: d["clips"] = audio["clips"].get(d["id"])
duas = []
for part in re.split(r"^==(?!=)", (D / "sahifa.txt").read_text(encoding="utf-8"), flags=re.M)[1:]:
    head, body = part.split("\n", 1); t = re.sub(r"'''|=+\s*$", "", head).strip()
    duas.append([t, re.sub(r"\{\{.*?\}\}|\[\[|\]\]|'''|<[^>]+>", "", body).strip()])
for row in lines("passages.txt"):
    number, title, quote, translation, analysis, ask, answer, options = row.split("|")
    assert quote in duas[int(number) - 1][1], title
    texts.append(dict(id="dua" + number, title=title, ref="صحیفهٔ سجادیه، دعای " + number,
                      date="منسوب به امام سجاد (ع)", level="L4", src="ویکی‌نبشتهٔ عربی، CC BY-SA",
                      lines=[[quote, translation, analysis]], dua=int(number),
                      check=dict(ask=ask, a=answer, opts=options.split(";"), why=analysis)))
research = []
for row in lines("research.txt"):
    if row.startswith("# "):
        study_root, title, first, second = row[2:].split("|")
        refs = []
        for ref in [first, second]:
            s, a, word = map(int, ref.split(":"))
            morph = quran["suras"][s - 1][a - 1][3]
            assert word > 0 and quran["roots"][morph[3 * (word - 1)]] == study_root, ref
            refs.append([s, a, word - 1])
        research.append(dict(id=study_root, title=title, refs=refs, q=[]))
    elif row.startswith("? "):
        ask, answer, choices, why = row[2:].split("|")
        research[-1]["q"].append(dict(ask=ask, a=answer, opts=choices.split(";"), why=why))
    elif row.startswith("@ "):
        page, claim, challenge, use, audio_id = row[2:].split("|")
        assert audio_id == "-" or (A / (audio_id + ".mp3")).is_file()
        research[-1]["history"] = dict(page=page, claim=claim, challenge=challenge, use=use, audio=audio_id)
    else:
        assert row.startswith("> ")
        research[-1]["prompt"] = row[2:]
assert all(len(x["q"]) == 2 and x["prompt"] and x["history"] for x in research)
for rows in [read, gram, listen, dlg, texts, suras, research]:
    assert len({row["id"] for row in rows}) == len(rows)
assert set(tapes) == set(audio["clips"])
for d in dlg:
    assert d["vocab"] and all(len(v) == 3 for v in d["vocab"]), d["id"]
    if d["clips"] is not None:
        track = tapes[d["id"]]
        assert len(track["times"]) == len(d["lines"]) + 1
        assert d["clips"] == [i not in track["omit"] for i in range(len(d["lines"]))], d["id"]
        name = "d" + d["id"].replace(".", "_")
        assert (A / (name + ".mp3")).is_file()
        for index, enabled in enumerate(d["clips"]):
            assert enabled == (A / f"{name}_{index}.mp3").is_file(), (name, index)
assert {"o_" + x["id"] for x in listen} == {p.stem for p in A.glob("o_*.mp3")}
syllables = json.loads((D / "syllables.json").read_text(encoding="utf-8"))
assert {v["id"] for v in syllables.values()} == {p.stem for p in A.glob("cv*.mp3")}
assert all(0 <= v["start"] < v["end"] for v in syllables.values())
decoding = {}
for line in lines("decoding.txt"):
    i, goal, models, parts, word, meaning, other, why, task, phrase, translation, tip = line.split("|")
    assert i not in decoding and word != other and set(models.split()) <= syllables.keys()
    decoding[i] = dict(goal=goal, models=models.split(), parts=parts, word=word, meaning=meaning, other=other, why=why, task=task,
                       phrase=phrase, translation=translation, tip=tip)
assert decoding.keys() == {r["id"] for r in read}
def records(filename, length):
    seen = set()
    for row in lines(filename):
        fields = row.split('|')
        assert len(fields) == length and all(fields), (filename, fields[0], len(fields))
        key, level, parent = fields[:3]
        assert key not in seen and re.fullmatch('[a-z0-9]+', key), key
        assert parent in by_grammar_id and level in ('0','1','2','3','4','5'), row
        seen.add(key)
        yield dict(id=key, level='L'+level, parent=parent), fields[3:]

by_clip = {item['id']: item for item in listen}
assert len(by_clip) == len(listen)
assert all((A / f'o_{key}.mp3').is_file() for key in by_clip)
exchanges = []
for item, fields in records('exchanges.txt', 15):
    dialogue, clip, title, *turns, other, why, local, standard, task = fields
    assert dialogue in by_dialogue_id and clip in by_clip
    turns = [turn.split('~') for turn in turns]
    assert all(len(t) == 2 and all(t) for t in turns) and turns[1][0] != other
    assert any(local in t[0] for t in turns), item
    exchanges.append(dict(item, dialogue=dialogue, clip=clip, title=title, lines=turns,
                          other=other, why=why, local=local, standard=standard, task=task))

duets = []
for item, fields in records('duets.txt', 14):
    title, first, second, *questions, note, task = fields
    assert first != second and {first, second} <= by_clip.keys()
    items = [questions[:3], questions[3:]]
    assert all(a != b for prompt, a, b in items)
    duets.append(dict(item, clips=[first, second], title=title, items=items, note=note, task=task))

def contrast_lessons(filename, semantic=False):
    for item, fields in records(filename, 19 if semantic else 14):
        title, first, fa1, second, fa2, note, ask, answer, wrong, why, task, *extra = fields
        models = []
        for sentence, fa in [(first, fa1), (second, fa2)]:
            parts = re.fullmatch(r'([^\[\]]*)\[([^\[\]]+)\]([^\[\]]*)', sentence)
            assert parts and ' ' in sentence.strip(), sentence
            models.append(dict(parts=parts.groups(), fa=fa))
        assert models[0]['parts'][1] != models[1]['parts'][1] and fa1 != fa2 and answer != wrong, item
        item.update(title=title, models=models, note=note, ask=ask, answer=answer, wrong=wrong, why=why, task=task)
        if semantic:
            focus, citations, comment, clip, retell = extra
            assert clip in by_clip, clip
            assert any(g['id'] == focus and g['parent'] == item['parent'] for g in syntax), focus
            refs = []
            for citation in citations.split():
                stem, sura, ayah, *occurrence = citation.split(':')
                s, a = int(sura), int(ayah)
                assert s > 0 and a > 0
                morphology = quran['suras'][s-1][a-1][3]
                matches = [i for i, code in enumerate(morphology[::3]) if quran['roots'][code] == stem]
                assert matches and (1 <= int(occurrence[0]) <= len(matches) if occurrence else len(matches) == 1), (citation, matches)
                refs.append([s, a, matches[int(occurrence[0])-1 if occurrence else 0]])
            item.update(focus=focus, refs=refs, comment=comment, clip=clip, retell=retell)
        yield item

syntax = list(contrast_lessons('syntax.txt'))
assert {x['parent'] for x in syntax} == by_grammar_id.keys()
senses = list(contrast_lessons('senses.txt', True))
by_sense = {item['id']: item for item in senses}
for row in lines('evidence.txt'):
    key, number, prompt, answer, wrong, why = row.split('|')
    item = by_sense[key]
    assert 'evidence' not in item and 1 <= int(number) <= len(item['refs']), key
    assert answer != wrong and all([prompt, answer, wrong, why]), key
    item['evidence'] = dict(index=int(number)-1, prompt=prompt, answer=answer, wrong=wrong, why=why)
assert all('evidence' in item for item in senses)

syntax_ids = {x['id'] for x in syntax}
for row in lines('speech_focus.txt'):
    clip, focus, phrase, prompt, answer, wrong, why = row.split('|')
    item = by_clip[clip]
    assert focus in syntax_ids and phrase and phrase in item['ar'], clip
    assert 'analysis' not in item and answer != wrong and all([prompt, answer, wrong, why]), clip
    item['analysis'] = dict(focus=focus, phrase=phrase, prompt=prompt, answer=answer, wrong=wrong, why=why)
assert all('analysis' in item for item in listen)

fleurs = json.loads((D / 'fleurs.json').read_text(encoding='utf8'))
assert {v['id'] for row in fleurs.values() for v in row['takes']} == {p.stem for p in A.glob('fl*.mp3')}
books = {
    'apple': ('ستيف جوبز والقصة المدهشة لمؤسس أبل، فصل ۲۱', '13693730/21'),
    'sky': ('نهاية كل شيء، فصل ۱۰', '39396273/10'),
}
bihar = {
    'b1': ('ج ۱، ص ۱۹۶، ح ۱', '1100627'),
    'b2': ('ج ۲، ص ۳۰، به نقل از معانی الأخبار، گزیده', '25013919'),
    'b3': ('به نقل میزان الحکمه، ج ۱۰، برتری سخن بر سکوت، گزیده', '27018022'),
}
for row in lines('readings.txt'):
    (key, level, focus, clip, title, quote, translation, note, term, gloss, other,
     ask, answer, wrong, why, standard, iraqi, task) = row.split('|')
    assert focus in syntax_ids and clip in by_clip and level in '012345', key
    assert answer != wrong and other != gloss and standard != iraqi and all(row.split('|')), key
    text = dict(id=key, title=title, level='L'+level, date='فصیح معاصر', ref='متن آموزشی لسان', src='تألیفی')
    if key in fleurs:
        audio_row = fleurs[key]
        assert quote == '@' and audio_row['takes']
        quote = audio_row['text']
        text.update(ref='FLEURS • ar_eg • ' + key[1:], src='خوانش متن • ترجمهٔ آموزشی لسان',
                    takes=[v['id'] for v in audio_row['takes']], url='https://huggingface.co/datasets/google/fleurs')
    elif re.fullmatch('n[0-9]+', key):
        number = key[1:]
        text.update(date='کلاسیک', ref='نهج‌البلاغه، حکمت ' + number + '، گزیده',
                    src='صبحی صالح، ترجمهٔ محمد دشتی، با ویرایش رسم‌الخط و نشانه‌گذاری',
                    url='https://nahjolbalaqa.app/hikma/' + number.zfill(3) + '.html')
    elif key in bihar:
        ref, source = bihar[key]
        text.update(date='کلاسیک', ref='بحار الأنوار، ' + ref, src='ترجمهٔ کتابخانهٔ حدیث شیعه، گزیده با یکسان‌سازی خط و حرکات',
                    url='https://hadithlib.com/hadithtxts/view/' + source)
    elif key[:-1] in books:
        book, path = books[key[:-1]]
        text.update(ref=book, src='مؤسسهٔ هنداوی، گزیده • ترجمهٔ آموزشی فارسی لسان',
                    url='https://www.hindawi.org/books/' + path + '/')
    assert term in quote and quote != '@', key
    text.update(lines=[[quote, translation, note]], focus=focus, clip=clip, term=term, gloss=gloss,
                other=other, ask=ask, answer=answer, wrong=wrong, why=why, standard=standard, iraqi=iraqi, task=task)
    texts.append(text)
assert len({t['id'] for t in texts}) == len(texts)
assert set(fleurs) == {t['id'] for t in texts if t.get('takes')}
for key, number in [('hikma1','057'), ('hikma2','081'), ('hikma3','172')]:
    next(t for t in texts if t['id'] == key)['url'] = 'https://nahjolbalaqa.app/hikma/' + number + '.html'

by_text = {t['id']: t for t in texts}
for row in lines('reading_words.txt'):
    key, a, meaning_a, b, meaning_b = row.split('|')
    item = by_text[key]
    assert 'preview' not in item and a in item['lines'][0][0] and b in item['lines'][0][0], key
    assert len({meaning_a, meaning_b, item['gloss']}) == 3
    item['preview'] = [[a, meaning_a], [b, meaning_b]]
for row in lines('registers.txt'):
    key, cue, *retelling = row.split('|')
    item = by_text[key]
    assert cue and 'cue' not in item and 'preview' in item, key
    item['cue'] = cue
    if item['date'] == 'کلاسیک':
        standard, iraqi, wrong = retelling
        assert len(set(retelling)) == 3 and all(retelling), key
        item['retelling'] = dict(standard=standard, iraqi=iraqi, wrong=wrong)
    else:
        assert not retelling, key
assert all('cue' in t for t in texts if t.get('term'))

for row in lines('seminars.txt'):
    (key, level, base, clip, title, phrase, standard, meaning, note,
     ask, answer, wrong, why, task, target) = row.split('|')
    assert standard.count(target) == 1, key
    source = by_text[base]
    assert level in ('4', '5') and phrase in by_clip[clip]['ar'] and all(row.split('|'))
    assert answer != wrong and phrase != standard
    texts.append(dict(id='pair'+key, level='L'+level, base=base, target=target, title=title, ref='سنجش دو منبع • ' + source['ref'],
                      date='گفتار عراقی و متن', src='عبارت از متن آموزشی ضبط، بازگویی فصیح تألیفی',
                      focus=source['focus'], clip=clip, lines=[[phrase, meaning, note]], standard=standard,
                      ask=ask, answer=answer, wrong=wrong, why=why, task=task))
assert len({t['id'] for t in texts}) == len(texts)

verb_context = {}
for row in lines('verb_context.txt'):
    lesson, reading, marked, iraqi, meaning, why = row.split('|')
    assert lesson not in verb_context and any(t['id'] == reading for t in texts), lesson
    target, = re.findall(r'\[([^\s\[\]]+)\]', marked)
    standard = marked.replace('[' + target + ']', target)
    assert standard.count(target) == 1 and '[' not in standard and ']' not in standard, lesson
    verb_context[lesson] = dict(reading=reading, standard=standard, target=target,
                                iraqi=iraqi, meaning=meaning, why=why)

# The order is authored, so check that additions cannot silently disappear.
route, seen = [], set()
course_units = dict(read=read, gram=gram, speak=dlg, syntax=syntax, sense=senses, exchange=exchanges,
                    duet=duets, listen=listen, text=texts, root=lex, sura=suras, research=research)
expected = {kind + ':' + (item['root'] if kind == 'root' else item['id'])
            for kind, rows in course_units.items() for item in rows}
streak = 0
for row in lines('route.txt'):
    level, title, entries = row.split('|')
    assert 5 <= len(entries.split()) <= 10 and level in '012345', title
    units = []
    for key in entries.split():
        kind, item_id = key.split(':')
        assert key not in seen and (key in expected or kind == 'verb'), key
        if kind == 'verb':
            tense = item_id.split('-')[1]
            assert 'gram:' + dict(past='9', present='11', imperative='13')[tense] in seen
        if kind == 'syntax':
            assert 'gram:' + next(x['parent'] for x in syntax if x['id'] == item_id) in seen
        if kind == 'text':
            item = next(x for x in texts if x['id'] == item_id)
            if item.get('base'):
                assert 'text:' + item['base'] in seen
            if item.get('focus'):
                assert 'syntax:' + item['focus'] in seen, key
        streak = streak + 1 if kind in ('gram','syntax','verb') else 0
        assert streak < 3, (title, key)
        units.append([kind, item_id])
        seen.add(key)
    route.append(dict(level='L'+level, title=title, units=units, id=entries.split()[0]))
assert not expected - seen, expected - seen
assert sorted(set(x['level'] for x in route)) == ['L'+str(i) for i in range(6)]

verb_roots = {lesson.split('-')[0] for lesson in verb_context}
assert set(verb_context) == {r + '-' + t for r in verb_roots for t in ('past', 'present', 'imperative')}
assert {k for k in seen if k.startswith('verb:')} == {'verb:' + k for k in verb_context}
goal_audio = dict(row.split("|") for row in lines("goal_audio.txt"))
assert all((A / f"phrase_{vowel}.mp3").is_file() for vowel in ("man", "min"))
assert not set(goal_audio) & {item["id"] for item in listen}
assert all((A / f"goal_{key}.mp3").is_file() for key in goal_audio)
goals = {}
for name in ("goal_sessions.txt", "goal_checks.txt", "goal_bridges.txt", "goal_advanced.txt", "goal_final.txt"):
    item = None
    for row in lines(name):
        if row.startswith("# "):
            if name == "goal_sessions.txt":
                title, reading, source = row[2:].split("|")
                key = str(len(goals) + 1)
                kind, unit_id = reading.split(":") if ":" in reading else ("read", reading)
                assert kind in course_units and any(x["id"] == unit_id for x in course_units[kind]), row
                dialogue, _, turn = source.partition(":")
                d = next(x for x in dlg if x["id"] == dialogue)
                clip = "d" + dialogue.replace(".", "_")
                if turn:
                    assert d["clips"][int(turn)], row
                    clip += "_" + turn
                item = dict(title=title, lesson=[kind, unit_id], clip=clip, source=source)
            else:
                key, title, after, clip = row[2:].split("|")
                assert key not in goals and after in goals, row
                if name in ("goal_checks.txt", "goal_final.txt"):
                    assert clip.removeprefix("goal_") in goal_audio, row
                else:
                    assert any(x["id"] == clip for x in listen), row
                    clip = "o_" + clip
                item = dict(title=title, after=int(after), clip=clip)
            assert (A / (item["clip"] + ".mp3")).is_file(), row
            goals[key] = item
        else:
            code, *task = row.split("|")
            assert item is not None and code not in item
            assert all(task) and len(task) == dict(S=4 if "lesson" in item else 3, Q=4, T=4, E=2)[code], row
            if code == "Q":
                s, a = map(int, task[0].split(":"))
                ayah, skip, *_ = quran["suras"][s - 1][a - 1]
                tokens = ayah.split()[skip:]
                start, end = task[1].split(":")
                start, end = int(start), int(end) if end else len(tokens)
                assert 0 <= start < end <= len(tokens), row
                # Retain standalone pause marks as well as the Uthmani letters.
                task = [s, a, " ".join(tokens[start:end]), *task[2:]]
            item[code] = task
assert list(goals) == (
    [str(i) for i in range(1, 25)] +
    [f"{kind}-{i}" for kind in ("check", "repeat") for i in range(1, 5)] +
    [f"{kind}-{i}" for kind in ("bridge", "level") for i in range(2, 6)] + ["final"]
)
assert all(set("SQTE") <= item.keys() for item in goals.values())
first_uses = [(*x["Q"][:2], x["Q"][2]) for x in goals.values()]
assert len(first_uses) == len(set(first_uses))
assert len({x["clip"] for x in goals.values()}) == len(goals)
assert {x["clip"] for x in goals.values() if x["clip"].startswith("goal_")} == {"goal_" + k for k in goal_audio}

# Keep assessment material out of the teaching pool. Library browsing
# and external familiarity are recorded by the learner at submission.
def passage_key(text):
    return re.sub("[^ء-غف-ي]", "", text.replace("أ", "ا").replace("إ", "ا").replace("آ", "ا"))


taught = [passage_key(" ".join(line[0] for line in t["lines"])) for t in texts]
taught_verses = {tuple(ref[:2]) for unit in senses for ref in unit["refs"]}
for item in goals.values():
    if not item["clip"].startswith("goal_"):
        taught.append(passage_key(item["T"][1]))
        taught_verses.add(tuple(item["Q"][:2]))
for key, item in goals.items():
    if item["T"][0].startswith("صحیفهٔ سجادیه، دعای ۲۰"):
        assert passage_key(item["T"][1]) in passage_key(duas[19][1]), key
    if item["clip"].startswith("goal_"):
        s, a = item["Q"][:2]
        assert str(s) not in {unit["id"] for unit in suras} and (s, a) not in taught_verses, key
        passage = passage_key(item["T"][1])
        assert not any(passage in t or (len(t) >= 14 and t in passage) for t in taught), key
        taught.append(passage)
        taught_verses.add((s, a))

# Controlled letter contrasts from isolated syllables. Each option has the
# same short vowel; the source clips are cut from connected speech.
contrast_pairs = []
for left, right in ("طت", "ذز", "ظز", "قك"):
    items = []
    for vowel in ("َ", "ِ", "ُ"):
        words = [left + vowel, right + vowel]
        if all(word in syllables for word in words):
            items.append([dict(w=word, id=syllables[word]["id"]) for word in words])
    assert items, (left, right)
    contrast_pairs.append(dict(k=left + "/" + right, items=items, syllable=True))

course = dict(verbContext=verb_context, route=route, syntax=syntax, senses=senses, exchanges=exchanges, duets=duets, decoding=decoding, syllables=syllables, letters=letters, read=read, dlg=dlg, gram=gram, listen=listen, bridge=bridge, suras=suras, lex=lex, texts=texts, research=research, sahifa=duas, words=audio["words"], pairs=audio["pairs"] + contrast_pairs, credit=audio["credit"], goals=goals, goalAudio=goal_audio)
(D / "course.js").write_text("window.COURSE=" + json.dumps(course, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
print({k: len(v) for k, v in course.items()}, "line clips", sum(sum(c or []) for c in audio["clips"].values()), "of", sum(len(d["lines"]) for d in dlg))
