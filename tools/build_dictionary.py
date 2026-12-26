"""python3 tools/build_dictionary.py [optional cache directory]. No network at app runtime."""
import base64
import gzip
import json
import re
import sys
from pathlib import Path
from urllib.request import urlopen


REV = "f0faa08f5d21c512f9b66bd7929c8fd19f408562"
BASE = f"https://raw.githubusercontent.com/samt-qa/khizanat-almaajim/{REV}/data"
BOOKS = ["mukhtar", "maqayis", "mufradat", "misbah", "qamus", "lisan"]
CHUNK = 64
CACHE = Path(sys.argv[1]) if len(sys.argv) > 1 else None


def read(book, filename):
    path = CACHE / (book + "-" + filename) if CACHE else None
    if path and path.is_file():
        return json.loads(path.read_bytes())
    with urlopen(f"{BASE}/{book}/{filename}", timeout=120) as response:
        data = response.read()
    if path:
        path.write_bytes(data)
    return json.loads(data)


def plain(s):
    # Exclude modern editorial pointing. Keep hamza, madda and original spelling.
    return re.sub(r"[\u064b-\u0652\u0656-\u065f\u0670\u06d6-\u06ed]", "", s or "")


def pack(data):
    raw = json.dumps(data, ensure_ascii=False, separators=(",", ":")).encode()
    blob = gzip.compress(raw, compresslevel=6, mtime=0)
    assert gzip.decompress(blob) == raw
    return base64.b64encode(blob).decode()


def build():
    books, index, texts = [], [], []
    unique = set()
    for book in BOOKS:
        meta = read(book, "meta.json")
        entries = [entry for part in meta["files"] for entry in read(book, part["file"])]
        assert len(entries) == meta["entries"]
        books.append([book, meta["title"], meta["author"], meta["death_ah"], meta["publisher"],
                      meta["edition"], meta["source"]["url"], len(entries)])
        print(book, len(entries))
        for entry in entries:
            key = entry["id"]
            assert key not in unique and key.startswith(book + "-")
            unique.add(key)
            text = plain(entry["text"])
            assert text or key == "lisan-1193", key
            extras = entry.get("root_also", []) + [entry.get("root_alt")]
            index.append([key, plain(entry["head"]), plain(entry["root"]),
                          [plain(s) for s in extras if s], int(bool(entry.get("root_inferred")))])
            texts.append(text)
    chunks = [pack(texts[i:i + CHUNK]) for i in range(0, len(texts), CHUNK)]
    dest = Path(__file__).resolve().parents[1] / "data" / "dictionary.js"
    data = dict(books=books, size=CHUNK, index=pack(index), chunks=chunks, revision=REV)
    dest.write_text("window.MUAJAM=" + json.dumps(data, ensure_ascii=False) + "\n", encoding="utf-8")
    print(len(index), "records", len(set(r[2] for r in index if r[2])), "root keys", dest.stat().st_size, "bytes")


if __name__ == "__main__":
    build()
