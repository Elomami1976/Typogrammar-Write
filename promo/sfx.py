"""Synthesize a 26s SFX track timed to scene.html's timeline."""
import math, random, struct, wave, sys
SR = 44100; DUR = 26
buf = [0.0] * (SR * DUR)
random.seed(7)

def add(t, samples, gain=1.0):
    i0 = int(t * SR)
    for i, s in enumerate(samples):
        if 0 <= i0 + i < len(buf): buf[i0 + i] += s * gain

def env(n, a, d):  # attack/decay exponential envelope
    return [min(1, i / max(1, a)) * math.exp(-i / d) for i in range(n)]

def key():  # soft keyboard tick: filtered noise burst + body thump
    n = int(.045 * SR); e = env(n, 20, SR * .006); out = []; lp = 0
    f = random.uniform(1800, 2600)
    for i in range(n):
        lp += .35 * (random.uniform(-1, 1) - lp)
        out.append((lp * .9 + .4 * math.sin(2 * math.pi * f * i / SR)) * e[i])
    return out

def tone(freqs, dur, d, a=40):
    n = int(dur * SR); e = env(n, a, SR * d)
    return [sum(math.sin(2 * math.pi * f * i / SR) for f in freqs) / len(freqs) * e[i] for i in range(n)]

def pop():  # underline appears: quick downward blip
    n = int(.09 * SR); e = env(n, 30, SR * .025)
    ph = 0; out = []
    for i in range(n):
        ph += 2 * math.pi * (900 - 500 * i / n) / SR; out.append(math.sin(ph) * e[i])
    return out

def click():  # mouse click
    n = int(.03 * SR); e = env(n, 5, SR * .004)
    return [(random.uniform(-1, 1) * .6 + math.sin(2 * math.pi * 3200 * i / SR) * .4) * e[i] for i in range(n)]

def whoosh(dur=.5, up=True):  # noise sweep
    n = int(dur * SR); out = []; lp = 0
    for i in range(n):
        x = i / n; c = (.05 + .5 * x) if up else (.55 - .5 * x)
        lp += c * (random.uniform(-1, 1) - lp)
        out.append(lp * math.sin(math.pi * x) ** 2)
    return out

# --- timeline, mirrored from scene.html ---
TOK = ["Yesterday I ", "go", " to the market and ", "buyed", " ", "a apple", ". My friend ", "have", " ", "many informations", " about healthy food."]
ERR = {1, 3, 5, 7, 9}
T_TYPE0, CPS, T_OPEN, FIX, T_ALL, T_END = 4.2, 17, 12.0, [13.6, 15.0, 16.4], 18.2, 22.0
text = "".join(TOK)
for c in range(len(text)):
    t = T_TYPE0 + c / CPS + random.uniform(-.012, .012)
    add(t, key(), .22 if text[c] != " " else .32)
pos = 0; marks = []
for k, s in enumerate(TOK):
    pos += len(s)
    if k in ERR: marks.append(T_TYPE0 + pos / CPS + .35)
for m in marks: add(m, pop(), .28)

add(.05, whoosh(.9, True), .35)                       # intro
add(3.25, whoosh(.7, False), .35)                     # title -> browser
for c in [T_OPEN, *FIX, T_ALL]: add(c, click(), .5)   # mouse clicks
add(T_OPEN + .02, whoosh(.45, True), .3)              # panel slides in
for i, f in enumerate(FIX): add(f + .05, tone([880 * 1.12 ** i, 1320 * 1.12 ** i], .35, .09), .22)  # fix ding, rising
add(T_ALL + .1, tone([988, 1480], .3, .08), .2); add(T_ALL + .25, tone([1175, 1760], .3, .08), .2)
for j, f in enumerate([1047, 1319, 1568, 2093]):      # all-clear arpeggio
    add(T_ALL + .85 + j * .09, tone([f], .7, .25), .16)
add(T_END - .1, whoosh(.8, True), .35)                # to end card
add(T_END + .45, tone([523, 784, 1047], 1.6, .5, 200), .25)  # end chord

peak = max(abs(x) for x in buf); g = .89 / peak if peak > .89 else 1
with wave.open(sys.argv[1], "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes(b"".join(struct.pack("<h", int(max(-1, min(1, x * g)) * 32767)) for x in buf))
print("peak", peak)
