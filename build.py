"""Build a self-contained offline edition with the Python standard library."""

import base64
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent


def read(name):
    return (ROOT / name).read_text(encoding="utf-8")


def uri(name, mime):
    encoded = base64.b64encode((ROOT / name).read_bytes()).decode("ascii")
    return f"data:{mime};base64,{encoded}"


rows = [line.split("|") for line in read("lessons.txt").splitlines()]
quran = read("quran.txt").splitlines()
human = {
    "0-1": ("Ar-سلام.ogg", "audio/ogg"),
    "1-1": ("Ar-أهلا.oga", "audio/ogg"),
    "4-1": ("Ar-شُكْرًا.ogg", "audio/ogg"),
    "3-3": ("good.wav", "audio/wav"),
    "5-1": ("good.wav", "audio/wav"),
}
sounds = {key: uri(key + ".wav", "audio/wav") for key in ("how", "good")}
for index, row in enumerate(rows):
    if len(row) != 23:
        raise ValueError(f"Invalid lesson {index + 1}")
    verse, word = map(int, row[19:21])
    if not 1 <= verse <= 7 or not 0 <= word < len(quran[verse - 1].split()):
        raise ValueError(f"Invalid verse reference in lesson {index + 1}")
    for field in (1, 3):
        clip = f"{index}-{field}"
        sounds[clip] = uri(*human.get(clip, (clip + ".mp3", "audio/mpeg")))

for number in range(1, 8):
    sounds[f"verse{number}"] = uri(f"verse{number}.mp3", "audio/mpeg")
data = dict(rows=rows, sounds=sounds, q=quran)
for name in ("pdf.min.mjs", "pdf.worker.min.mjs"):
    data[name] = uri(name, "text/javascript")

html = read("shell.html")
html = html.replace("VAZ", uri("vaz.woff2", "font/woff2"))
html = html.replace("AMIRI", uri("amiri.woff2", "font/woff2"))
html = html.replace("/*LIB*/", read("fflate.js"))
html = html.replace("/*DATA*/", json.dumps(data, ensure_ascii=False).replace("<", r"\u003c"))
scripts = ("app.js", "extras.js", "library.js")
html = html.replace("/*APP*/", "\n".join(map(read, scripts)))
html += "\n<!--" + read("LICENSES.txt").replace("--", "- -") + "-->"
(ROOT / "Lisan.html").write_text(html, encoding="utf-8")
