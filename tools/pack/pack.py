# Packs people.json and cloth.json small for the web. python3 pack.py <people.src.json> <cloth.src.json> <output folder>
# Numbers are kept exactly, apart from texture positions stored to 1/65535 of their range. Pictures are saved again as WebP.
# A packed list is "~<mode><bytes><width>|<reference or range>|<data>": mode r as it is, d differences from the last item, p differences from the same list on an earlier man, = the very same list
import json, base64, zlib, io, sys, numpy as np
from PIL import Image

src, cl, out = sys.argv[1:4]
P = json.load(open(src))
C = json.load(open(cl))
D = lambda s, t: np.frombuffer(base64.b64decode(s.split(",")[-1]), t)
z = lambda s: len(zlib.compress(s.encode(), 6))
TAB = [chr(i + 35 if i + 35 < 92 else i + 36) for i in range(256)]
S = lambda b: "".join(TAB[x] for x in bytes(b))


def planar(d, B):
    return np.concatenate([(d[:, j] >> (8 * b) & 255) for b in range(B) for j in range(d.shape[1])]).astype(
        np.uint8
    )


def zig(d, B):
    s = 8 * B
    M = (1 << s) - 1
    d = d & M
    return ((d << 1) ^ np.where(d >> (s - 1), M, 0)) & M


def enc(a, w, ref=None, extra=""):
    B = a.itemsize
    u = a.view({1: np.uint8, 2: np.uint16}[B]).astype(np.int64).reshape(-1, w)
    c = [
        f"~r{B}{w}|{extra}|" + S(planar(u, B)),
        f"~d{B}{w}|{extra}|" + S(planar(zig(np.diff(u, axis=0, prepend=np.zeros((1, w), np.int64)), B), B)),
    ]
    c.append(f"~s{B}{w}|{extra}|" + S(planar(zig(u, B), B)))
    if w == 3 and B == 2:
        f = u.reshape(-1)
        c.append(f"~i{B}{w}|{extra}|" + S(planar(zig(np.diff(f, prepend=0), B).reshape(-1, 1), B)))
    if ref and not extra:
        for k, r in ref:
            r = r.view(a.view({1: np.uint8, 2: np.uint16}[B]).dtype).astype(np.int64)
            if r.size != u.size:
                continue
            if (r == u.reshape(-1)).all():
                return f"~={B}{w}|{k}|"
            c.append(f"~p{B}{w}|{k}|" + S(planar(zig(u - r.reshape(-1, w), B), B)))
    return min(c, key=z)


T = {
    "i": (np.uint16, 3),
    "p": (np.int16, 3),
    "nr": (np.int8, 4),
    "uq": (np.uint16, 2),
    "u2": (np.uint16, 2),
    "si": (np.uint8, 4),
    "sw": (np.uint8, 4),
    "c": (np.uint8, 4),
}
seen = {}
for m, M in enumerate(P["men"]):
    for q in M["parts"]:
        n = q["n"]
        if n == "boots":
            for k in ("i", "nr", "uv", "c"):
                q.pop(k, None)  # only its shape is used, for measuring
        q.pop("t", None) if False else None
        for k, (t, w) in T.items():
            if not q.get(k):
                continue
            a = D(q[k], t)
            R = seen.setdefault((n, k), [])
            q[k] = enc(a, w, R)
            R.append((f"{m}.{n}.{k}", a))
        if q.get("uv"):
            a = D(q["uv"], np.float32).reshape(-1, 2)
            lo = a.min(0)
            r = np.maximum(a.max(0) - lo, 1e-9)
            b = np.round((a - lo) / r * 65535).astype(np.uint16)
            q["uv"] = enc(b, 2, extra=",".join(repr(float(x)) for x in (*lo, *r)))


def img(u, **o):
    r = base64.b64decode(u.split(",")[1])
    f = io.BytesIO()
    Image.open(io.BytesIO(r)).save(f, "WEBP", method=6, **o)
    b = f.getvalue()
    return u if len(b) > 0.93 * len(r) else "data:image/webp;base64," + base64.b64encode(b).decode()


X = P["tex"]
X["skin"] = [img(u, quality=86) for u in X["skin"]]
X["hair"] = {k: img(u, quality=78, alpha_quality=75) for k, u in X["hair"].items()}
X["eye"] = img(X["eye"], quality=86)
P["fold"] = img(P["fold"], quality=92)
for M in P["men"]:
    M["nm"] = {k: img(u, quality=90) for k, u in M["nm"].items()}
zz = (
    lambda b, bias: zig((np.frombuffer(bytes(b), np.uint8).astype(np.int64) - bias).reshape(-1, 1), 1)
    .astype(np.uint8)
    .tobytes()
)
C["basis"] = "~z11||" + S(zz(D(C["basis"], np.uint8), 128))
for l in C["net"]:
    l["w"] = enc(D(l["w"], np.int16), 1)
for j, b in enumerate(C["bodies"]):
    for k, t, w in (("w", np.uint16, 1), ("i", np.uint16, 3), ("k", np.uint8, 3), ("h", np.uint8, 1)):
        b[k] = enc(D(b[k], t), w)
for n, o in (("people", P), ("cloth", C)):
    s = json.dumps(o, separators=(",", ":"), ensure_ascii=False).encode()
    open(f"{out}/{n}.json", "wb").write(s)
    print(n, len(s), "gz", len(zlib.compress(s, 6)))
