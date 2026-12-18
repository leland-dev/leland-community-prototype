"""Spread the mock data across several AI tools.

The seeded mock company has everyone on Claude Code. This rewrites the generated
markup in place so the people table and the usage card's "By tool" view show a
mix: Claude, Claude Code, ChatGPT, Codex and Perplexity. Run once, after
convert.py:  python3 -I diversify_tools.py <landing-pages>/src/scripts/ai-snapshot/logos.ts <out_dir>
The marks come from the source app's own logos file; Codex, which it has no
mark for, uses the OpenAI symbol in white on ink (as Claude Code does Claude's).
"""
import re, sys

logos = open(sys.argv[1]).read()
out = sys.argv[2].rstrip("/")

def glyph(key):
    i = logos.index(key + ": `<span")
    seg = logos[i : logos.index("</span>`", i)]
    return re.search(r"svg\('([^']+)', `<path fill=\"[^\"]+\" d=\"([^\"]+)\"", seg).groups()

STAR = re.search(r'const CLAUDE_STAR = `<path fill="#fff" d="([^"]+)"', logos).group(1)
GPT_VB, GPT_D = glyph("chatgpt")
PPX_VB, PPX_D = glyph("perplexity")

def mark(bg, vb, d, fill="#fff"):
    cls = 'className="mark mark-line"' if bg is None else 'className="mark" style={{ background: "%s" }}' % bg
    return '<span %s><svg viewBox="%s" aria-hidden="true"><path fill="%s" d="%s" /></svg></span>' % (cls, vb, fill, d)

TOOLS = {
    "claude-code": ("Claude Code", mark("#1a1a1a", "0 0 24 24", STAR)),
    "claude": ("Claude", mark("#d97757", "0 0 24 24", STAR)),
    "chatgpt": ("ChatGPT", mark(None, GPT_VB, GPT_D, "#0f0f0f")),
    "codex": ("Codex", mark("#1a1a1a", GPT_VB, GPT_D)),
    "perplexity": ("Perplexity", mark("#20808d", PPX_VB, PPX_D)),
}

OLD_MARK = re.compile(
    r'<span\s+className="mark"\s+style=\{\{ background: "#1a1a1a" \}\}\s*>\s*'
    r'<svg viewBox="0 0 24 24" aria-hidden="true">\s*<path\s+fill="#fff"\s+d="[^"]+"\s*/>\s*</svg>\s*</span>'
)

# ── The people table: one tool per person, in a fixed repeating order. ──
ORDER = ["claude-code", "claude", "chatgpt", "claude", "claude-code", "codex", "claude",
         "chatgpt", "claude-code", "perplexity", "claude"]
for rel in ("sections/People.tsx", "pages/parts/PeoplePtScroll.tsx"):
    path = f"{out}/{rel}"
    s = open(path).read()
    starts = [m.start() for m in re.finditer(r'className="tool-chip"', s)]
    assert starts, rel
    parts, prev = [], 0
    for n, a in enumerate(starts):
        b = starts[n + 1] if n + 1 < len(starts) else min(len(s), a + 8000)
        parts.append(s[prev:a])
        key = ORDER[n % len(ORDER)]
        name, mk = TOOLS[key]
        seg = OLD_MARK.sub(lambda _: mk, s[a:b])
        seg = seg.replace('data-tool="claude-code"', f'data-tool="{key}"').replace("Claude Code", name)
        parts.append(seg)
        prev = b
    parts.append(s[prev:])
    open(path, "w").write("".join(parts))
    print(rel, len(starts), "people")

# ── The usage card's "By tool" view: one row per tool, most users first. ──
COLORS = [("Daily", "#82ADEB"), ("Most days", "#FFD96F"), ("Weekly", "#923716"),
          ("Monthly", "#EBD4B5"), ("Rarely", "#869AA6")]
ROWS = [("claude", [12, 6, 3, 2, 1]), ("claude-code", [9, 5, 2, 1, 1]), ("chatgpt", [4, 4, 4, 2, 1]),
        ("codex", [3, 2, 1, 1, 0]), ("perplexity", [1, 1, 2, 1, 1])]
path = f"{out}/sections/OrgToday.tsx"
s = open(path).read()
a = s.index('<div className="us-trow" data-us-tool="claude-code">')
b = s.index("</div>", s.index('className="us-tn tabular-nums"', a)) + len("</div>")
rows = []
for key, counts in ROWS:
    name, mk = TOOLS[key]
    total = sum(counts)
    said = ", ".join(f"{c} {l.lower()}" for (l, _), c in zip(COLORS, counts) if c)
    segs = "".join(
        f'<span className="us-seg" tabIndex={{0}} style={{{{ flex: "{c} 1 0", background: "{col}" }}}} '
        f'data-tt-v="{l} · {round(c / total * 100)}%" data-tt="{c} of the {total} who use {name}" />'
        for (l, col), c in zip(COLORS, counts) if c
    )
    rows.append(
        f'<div className="us-trow" data-us-tool="{key}"><span className="us-chip">'
        f'<span className="us-mark">{mk}</span><span>{name}</span></span>{{" "}}'
        f'<span className="us-bar" role="img" aria-label="{name}: {said}">{segs}</span>{{" "}}'
        f'<span className="us-tn tabular-nums">{total}</span></div>'
    )
open(path, "w").write(s[:a] + "\n".join(rows) + s[b:])
print("By tool:", ", ".join(f"{TOOLS[k][0]} {sum(c)}" for k, c in ROWS))
