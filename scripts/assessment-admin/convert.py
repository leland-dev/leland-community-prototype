"""Turn rendered AI Inventory admin pages (HTML) into React files.

Usage: python3 -I convert.py <report.html> <out_dir> [Name[.variant]=<page.html> ...]

The report (the Overview tab) becomes <out_dir>/sections/*.tsx, one file per
section, and the order to compose them in is printed. Each further page (the
Departments, People, Campaigns and Settings tabs, and their sub-states) becomes
<out_dir>/pages/<Name><Variant>.tsx: whatever sat inside its <main>. Blocks that
are identical across pages are written once, under pages/parts/. The stylesheets
of every page given are merged into <out_dir>/admin.css.

Nothing here is specific to one company's data, so it can be re-run on saved
copies of the live pages.
"""
import json
import os
import re
import sys
from html.parser import HTMLParser

SRC, OUT = sys.argv[1], sys.argv[2]
PAGES = [a.split("=", 1) for a in sys.argv[3:]]
html = open(SRC).read()

VOID = {"area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"}
BOOL = {"hidden", "open", "disabled", "checked", "selected", "required", "multiple", "readonly", "inert"}
RENAME = {
    "class": "className", "for": "htmlFor", "tabindex": "tabIndex", "colspan": "colSpan", "rowspan": "rowSpan",
    "maxlength": "maxLength", "readonly": "readOnly", "autocomplete": "autoComplete", "spellcheck": "spellCheck",
    "viewbox": "viewBox", "crossorigin": "crossOrigin", "srcset": "srcSet", "novalidate": "noValidate",
    "preserveaspectratio": "preserveAspectRatio", "pathlength": "pathLength", "srcdoc": "srcDoc", "enctype": "encType",
    "inputmode": "inputMode", "minlength": "minLength", "autofocus": "autoFocus", "datetime": "dateTime",
    "formaction": "formAction", "formnovalidate": "formNoValidate", "autocapitalize": "autoCapitalize",
    "referrerpolicy": "referrerPolicy", "xmlns:xlink": "xmlnsXlink", "xlink:href": "xlinkHref",
    "gradientunits": "gradientUnits", "gradienttransform": "gradientTransform", "clippathunits": "clipPathUnits",
    "spreadmethod": "spreadMethod", "patternunits": "patternUnits", "stddeviation": "stdDeviation",
}
# The HTML parser lowercases names; these SVG elements are camelCase in JSX.
TAGS = {"lineargradient": "linearGradient", "radialgradient": "radialGradient", "clippath": "clipPath",
        "foreignobject": "foreignObject", "fegaussianblur": "feGaussianBlur", "feoffset": "feOffset",
        "feblend": "feBlend", "fecolormatrix": "feColorMatrix", "feflood": "feFlood", "fecomposite": "feComposite",
        "femerge": "feMerge", "femergenode": "feMergeNode", "textpath": "textPath"}


class Node:
    def __init__(self, tag, attrs):
        self.tag, self.attrs, self.kids = tag, attrs, []


class Tree(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.root = Node("root", [])
        self.stack = [self.root]

    def handle_starttag(self, tag, attrs):
        n = Node(tag, attrs)
        self.stack[-1].kids.append(n)
        if tag not in VOID:
            self.stack.append(n)

    def handle_startendtag(self, tag, attrs):
        self.stack[-1].kids.append(Node(tag, attrs))

    def handle_endtag(self, tag):
        if tag in VOID:
            return
        for i in range(len(self.stack) - 1, 0, -1):
            if self.stack[i].tag == tag:
                del self.stack[i:]
                return

    def handle_data(self, data):
        self.stack[-1].kids.append(data)


# ── CSS ─────────────────────────────────────────────────────────────────────
def hoist(css):
    """Pull @keyframes / @font-face / @property out, so the rest can be nested."""
    out, top, i = [], [], 0
    pat = re.compile(r"@(?:keyframes|font-face|property)\b[^{]*\{")
    while True:
        m = pat.search(css, i)
        if not m:
            out.append(css[i:])
            break
        out.append(css[i:m.start()])
        depth, j = 1, m.end()
        while depth:
            depth += {"{": 1, "}": -1}.get(css[j], 0)
            j += 1
        top.append(css[m.start():j])
        i = j
    return "".join(out), "\n".join(top)


def split_commas(sel):
    parts, depth, cur = [], 0, ""
    for ch in sel:
        depth += {"(": 1, "[": 1, ")": -1, "]": -1}.get(ch, 0)
        if ch == "," and depth == 0:
            parts.append(cur)
            cur = ""
        else:
            cur += ch
    return parts + [cur]


def scope(css):
    """Prefix every rule that isn't already under .inv (or an Astro component id)
    with :where(.inv), which namespaces it without adding specificity."""
    out, i, n = "", 0, len(css)
    while i < n:
        if css.startswith("/*", i):
            j = css.index("*/", i) + 2
            out += css[i:j]
            i = j
            continue
        j = i
        while j < n and css[j] not in "{}":
            j += 1
        if j >= n or css[j] == "}":
            out += css[i:j + 1]
            i = j + 1
            continue
        sel = re.sub(r"/\*.*?\*/", "", css[i:j], flags=re.S)  # a comment between rules: its commas would split the selector
        depth, k = 1, j + 1
        while depth:
            depth += {"{": 1, "}": -1}.get(css[k], 0)
            k += 1
        block = css[j + 1:k - 1]
        s_ = sel.strip()
        if s_.startswith(("@media", "@container", "@supports", "@layer")):
            out += sel + "{" + scope(block) + "}"
        elif s_.startswith("@"):
            out += sel + "{" + block + "}"
        else:
            lead = sel[:len(sel) - len(sel.lstrip())]
            parts = []
            for p in split_commas(s_):
                q = p.strip()
                if q in (":root", "body.asmt"):
                    q = ":where(.inv)"
                elif ".inv" not in q and "data-astro-cid" not in q:
                    q = ":where(.inv) " + q
                parts.append(q)
            out += lead + ", ".join(parts) + " {" + block + "}"
        i = k
    return out


css_parts, keyframes, css_seen = [], [], set()
for page_html in [html] + [open(p).read() for _, p in PAGES]:
    for attrs, css in re.findall(r"<style([^>]*)>(.*?)</style>", page_html[:page_html.rindex("</body>")], re.S):
        m = re.search(r"landing-pages/src/([^?\"]+)", attrs)
        name = m.group(1) if m else "inline"
        if name == "styles/global.css":
            continue  # Tailwind: this project generates its own utilities
        if "@font-face" in css:
            continue  # fonts: declared at the top of admin.css / already in this project
        if "data-vite-dev-id" not in attrs and "<!doctype" in css.lower():
            continue  # a stylesheet inside an email preview's srcdoc
        if css in css_seen:
            continue  # the same component's styles, on another page
        css_seen.add(css)
        css_parts.append(f"/* ── {name} ── */\n{scope(css).strip()}\n")

head = """/* Generated by convert.py from the AI Inventory admin report (landing-pages).
   The report's own stylesheets, as compiled; every rule is scoped under .inv
   or an Astro component id, so nothing here touches the rest of the prototype. */
@font-face { font-family: SeasonMix; src: url('../../assets/fonts/Season/SeasonMix-Medium.woff2') format('woff2'); font-weight: 500; font-display: swap; }
"""
os.makedirs(os.path.join(OUT, "sections"), exist_ok=True)
open(os.path.join(OUT, "admin.css"), "w").write(head + "\n".join(keyframes) + "\n" + "\n".join(css_parts))

# ── Markup ──────────────────────────────────────────────────────────────────
def parse(page_html):
    body = page_html[page_html.index("<body"):page_html.rindex("</body>")]  # the last one: an email preview's srcdoc has its own
    body = re.sub(r' data-astro-source-(file|loc)="[^"]*"', "", body)
    tree = Tree()
    tree.feed(body)
    return tree


t = parse(html)


def camel(s):
    return re.sub(r"-([a-z])", lambda m: m.group(1).upper(), s)


def split_decls(style):
    parts, depth, quote, cur = [], 0, "", ""
    for ch in style:
        if quote:
            quote = "" if ch == quote else quote
        elif ch in "\"'":
            quote = ch
        elif ch == "(":
            depth += 1
        elif ch == ")":
            depth -= 1
        elif ch == ";" and depth == 0:
            parts.append(cur)
            cur = ""
            continue
        cur += ch
    parts.append(cur)
    return [p for p in parts if p.strip()]


uses_css_props = False


def style_obj(style):
    global uses_css_props
    items, custom = [], False
    for d in split_decls(style):
        k, _, v = d.partition(":")
        k, v = k.strip(), v.strip()
        if k.startswith("--"):
            custom = True
            key = json.dumps(k)
        else:
            key = camel(k if not k.startswith("-") else k[1:].capitalize() if False else k)
            if k.startswith("-webkit-"):
                key = "Webkit" + camel("-" + k[len("-webkit-"):])[0:]
            key = key if re.fullmatch(r"[A-Za-z_]\w*", key) else json.dumps(key)
        items.append(f"{key}: {json.dumps(v, ensure_ascii=False)}")
    obj = "{ " + ", ".join(items) + " }"
    if custom:
        uses_css_props = True
        return "{" + obj + " as CSSProperties}"
    return "{" + obj + "}"


def attr_value(v):
    if re.search(r'["&\\{}\n]', v):
        return "{" + json.dumps(v, ensure_ascii=False) + "}"
    return f'"{v}"'


dropped = []


def attrs_jsx(n):
    out = []
    for k, v in n.attrs:
        if k.startswith("on"):
            dropped.append((n.tag, k))
            continue
        if k == "style":
            if v:
                out.append("style=" + style_obj(v))
            continue
        if k == "href" and v and not v.startswith("#"):
            out.append('href="#"')
            out.append("data-href=" + attr_value(v))
            continue
        if k == "value" and n.tag in ("input", "textarea"):
            out.append("defaultValue=" + attr_value(v or ""))
            continue
        if k == "checked":
            out.append("defaultChecked")
            continue
        if k == "selected":
            continue  # moved to the <select>'s defaultValue
        if k == "src" and n.tag == "img" and v and v.startswith("/images/"):
            out.append("src={" + asset(v) + "}")
            continue
        if k == "src" and n.tag == "iframe" and v and v.startswith("http"):
            out.append('src="about:blank"')  # an embed from another Leland app: nothing to load here
            out.append("data-src=" + attr_value(v))
            continue
        name = k
        if not k.startswith(("data-", "aria-")):
            name = RENAME.get(k, camel(k) if "-" in k else k)
        if k in ("tabindex", "rows", "cols", "colspan", "rowspan", "maxlength", "aria-valuemin", "aria-valuemax", "aria-valuenow", "aria-level") and v and re.fullmatch(r"-?\d+", v):
            out.append(f"{name}={{{v}}}")
        elif v is None:
            out.append(name if k in BOOL else f'{name}=""')
        else:
            out.append(f"{name}={attr_value(v)}")
    return (" " + " ".join(out)) if out else ""


assets = {}


def asset(path):
    name = camel(re.sub(r"[^a-z0-9]+", "-", os.path.basename(path).rsplit(".", 1)[0].lower()))
    assets[name] = path
    return name


def text_of(n):
    return "".join(k if isinstance(k, str) else text_of(k) for k in n.kids)


def emit(n, depth):
    pad = "  " * depth
    if isinstance(n, str):
        if not n:
            return ""
        if n.strip() == "" or n != n.strip() or re.search(r"[{}<>&\\\n]", n):
            return pad + "{" + json.dumps(n, ensure_ascii=False) + "}\n"
        return pad + n + "\n"
    if n.tag in ("script", "style"):
        return ""
    if n.tag == "__comp__":
        return f"{pad}<{n.attrs} />\n"
    if n.tag == "select":
        for o in walk(n):
            if o.tag == "option" and any(k == "selected" for k, _ in o.attrs):
                val = dict(o.attrs).get("value")
                n.attrs.append(("defaultvalue", val if val is not None else text_of(o)))
                break
    a = attrs_jsx(n).replace("defaultvalue=", "defaultValue=")
    if n.tag == "textarea":
        return f"{pad}<textarea{a} defaultValue={{{json.dumps(text_of(n), ensure_ascii=False)}}} />\n"
    tag = TAGS.get(n.tag, n.tag)
    if n.tag in VOID or not n.kids:
        return f"{pad}<{tag}{a} />\n"
    kids = tidy(n)
    if not kids:
        return f"{pad}<{tag}{a} />\n"
    inner = "".join(emit(k, depth + 1) for k in kids)
    return f"{pad}<{tag}{a}>\n{inner}{pad}</{tag}>\n"


BLOCK = {"div", "section", "p", "h1", "h2", "h3", "h4", "ul", "ol", "li", "table", "thead", "tbody", "tr", "td", "th",
         "nav", "header", "main", "aside", "form", "dialog", "details", "summary", "option", "select", "iframe", "canvas",
         "g", "path", "circle", "line", "rect", "polyline", "use", "defs", "svg", "__comp__"}


def tidy(n):
    """Drop whitespace-only text that can't render: at the edge of a block, or beside one."""
    kids, out = n.kids, []
    for i, k in enumerate(kids):
        if isinstance(k, str) and k.strip() == "":
            prev = kids[i - 1] if i else None
            nxt = kids[i + 1] if i + 1 < len(kids) else None
            edge = (prev is None or nxt is None) and n.tag in BLOCK
            beside = any(x is not None and not isinstance(x, str) and x.tag in BLOCK and x.tag != "svg" for x in (prev, nxt))
            if edge or beside or n.tag in ("svg", "g", "tr", "tbody", "thead", "table", "select", "ul", "ol"):
                continue
            k = " "
        out.append(k)
    return out


def walk(n):
    for k in n.kids:
        if not isinstance(k, str):
            yield k
            yield from walk(k)


def find(n, pred):
    return next(x for x in walk(n) if pred(x))


def cls(n):
    return dict(n.attrs).get("class") or ""


def pascal(s):
    return "".join(w.capitalize() for w in re.split(r"[^A-Za-z0-9]+", s) if w)


used = set()


def name_for(n, fallback):
    a = dict(n.attrs)
    base = a.get("id") or next((k[5:] for k in a if k.startswith("data-") and "astro" not in k), None) or (cls(n).split() or [fallback])[0]
    name = pascal(base) or fallback
    if not name[0].isalpha():
        name = "S" + name
    name = {"Today": "OrgToday", "Ch2": "Depth", "Ch4": "Opportunities", "Ch5": "Blockers", "Flex": "ReportTitle",
            "Completion": "StatusCard", "OvCard": "People", "Card": "People", "Parts": "PartsNav", "Invite": "InviteDialog"}.get(name, name)
    while name in used:
        name += "2"
    used.add(name)
    return name


def write(name, node, sub="sections", parts=()):
    """One component file. `node` is an element, or a list of nodes (written as a fragment)."""
    global uses_css_props
    uses_css_props = False
    assets.clear()
    up = "../" * (sub.count("/") + 1)
    if isinstance(node, list):
        jsx = "    <>\n" + "".join(emit(k, 3) for k in node if not (isinstance(k, str) and not k.strip())) + "    </>\n"
    else:
        jsx = emit(node, 2)
    imports = []
    if uses_css_props:
        imports.append('import type { CSSProperties } from "react";')
    for var, path in assets.items():
        imports.append(f'import {var} from "{up}assets/{os.path.basename(path)}";')
        asset_files.add(path)
    for p in sorted(set(parts)):
        imports.append(f'import {{ {p} }} from "./parts/{p}";')
    src = f"// Generated by convert.py from the AI Inventory admin app. Static markup, as\n// rendered; the behaviour is wired up in {up}behaviors.ts.\n"
    src += "\n".join(imports) + ("\n\n" if imports else "\n")
    src += f"export function {name}() {{\n  return (\n{jsx}  );\n}}\n"
    os.makedirs(os.path.join(OUT, sub), exist_ok=True)
    open(os.path.join(OUT, sub, name + ".tsx"), "w").write(src)
    return name


asset_files = set()
inv = find(t.root, lambda x: cls(x) == "inv")
header = find(inv, lambda x: x.tag == "header")
main = find(inv, lambda x: x.tag == "main")
overview = find(main, lambda x: "data-overview" in dict(x.attrs))

plan = {"body": cls(find(t.root, lambda x: x.tag == "body")), "main": cls(main), "overview": cls(overview), "items": []}
plan["header"] = write("AdminHeader", header)
for kid in overview.kids:
    if isinstance(kid, str) or kid.tag in ("script", "style"):
        continue
    if "part" in cls(kid).split():  # a chapter: one file per section inside it
        a = dict(kid.attrs)
        part = {"id": a.get("id"), "class": cls(kid), "kids": []}
        for sub in kid.kids:
            if isinstance(sub, str):
                if sub.strip():
                    raise SystemExit("loose text in a part")
                continue
            if sub.tag in ("script", "style"):
                continue
            part["kids"].append(write(name_for(sub, "Block"), sub))
        plan["items"].append(part)
    else:
        plan["items"].append(write(name_for(kid, "Block"), kid))
plan["after"] = []
for kid in main.kids:
    if isinstance(kid, str) or kid is overview or kid.tag in ("script", "style"):
        continue
    plan["after"].append(write(name_for(kid, "Block"), kid))

json.dump(plan, open(os.path.join(OUT, "plan.json"), "w"), indent=1)
print(json.dumps(plan, indent=1))

# ── The other tabs ──────────────────────────────────────────────────────────
import hashlib

SPLIT_OVER, INLINE_UNDER = 6000, 1500  # characters of markup
part_names = {}  # serialized markup → the component already written for it
registry = {}  # group → {variant: component}


def ser(n):
    if isinstance(n, str):
        return n
    return f"<{n.tag} {n.attrs!r}>" + "".join(ser(k) for k in n.kids)


def elements(n):
    return [k for k in n.kids if not isinstance(k, str) and k.tag not in ("script", "style")]


def loose_text(n):
    return any(isinstance(k, str) and k.strip() for k in n.kids)


def part_name(group, n):
    a = dict(n.attrs)
    base = a.get("id") or next((k[5:] for k in a if k.startswith("data-") and "astro" not in k), None) or (cls(n).split() or [n.tag])[0]
    name, i = group + (pascal(base) or "Block"), 1
    while name + (str(i) if i > 1 else "") in used:
        i += 1
    name += str(i) if i > 1 else ""
    used.add(name)
    return name


def partition(n, group, depth, parts):
    """Swap the big blocks under `n` for references to component files, reusing a
    file when another page already wrote the same markup."""
    kids = []
    for k in n.kids:
        if isinstance(k, str):
            kids.append(k)
            continue
        if k.tag in ("script", "style"):
            continue
        s_ = ser(k)
        if len(s_) < INLINE_UNDER:
            kids.append(k)
        elif s_ in part_names:
            parts.append(part_names[s_])
            kids.append(Node("__comp__", part_names[s_]))
        elif shared[s_] < 2 and len(s_) > SPLIT_OVER and depth < 3 and len(elements(k)) >= 2 and not loose_text(k) and k.tag in ("div", "section"):
            partition(k, group, depth + 1, parts)
            kids.append(k)
        else:
            name = part_name(group, k)
            part_names[s_] = write(name, k, "pages/parts")
            parts.append(name)
            kids.append(Node("__comp__", name))
    n.kids = kids


def main_of(path):
    tree = parse(open(path).read())
    return find(find(tree.root, lambda x: cls(x) == "inv"), lambda x: x.tag == "main")


# How many different pages each big block appears on: one on several is kept whole, as a shared part.
shared, counted = {}, set()
for _, path in PAGES:
    m = main_of(path)
    if ser(m) in counted:
        continue
    counted.add(ser(m))
    for s_ in {ser(x) for x in walk(m)}:
        if len(s_) >= INLINE_UNDER:
            shared[s_] = shared.get(s_, 0) + 1
shared = __import__("collections").defaultdict(int, shared)

page_hashes = {}
for label, path in PAGES:
    group, _, variant = label.partition(".")
    page_main = main_of(path)
    if cls(page_main) != plan["main"]:
        raise SystemExit(f"{label}: a different <main> than the report's")
    digest = hashlib.md5(ser(page_main).encode()).hexdigest()
    if digest in page_hashes:  # e.g. the default view is one of the variants
        registry.setdefault(group, {})[variant or "default"] = page_hashes[digest]
        continue
    parts = []
    partition(page_main, group, 0, parts)
    name = group + pascal(variant)
    write(name, page_main.kids, "pages", parts)
    page_hashes[digest] = name
    registry.setdefault(group, {})[variant or "default"] = name

if PAGES:
    names = sorted({c for g in registry.values() for c in g.values()})
    src = "// Generated by convert.py: every tab of the admin app besides the report, and\n// each of its sub-states, by the name the app's own URLs use for it.\n"
    src += "".join(f'import {{ {c} }} from "./{c}";\n' for c in names)
    src += "\nexport const ADMIN_PAGES = {\n"
    for g, variants in registry.items():
        src += f"  {g[0].lower() + g[1:]}: {{\n" + "".join(f"    {json.dumps(v)}: {c},\n" for v, c in variants.items()) + "  },\n"
    src += "} as const;\n"
    open(os.path.join(OUT, "pages", "index.ts"), "w").write(src)
    print(json.dumps(registry, indent=1))
print("assets:", sorted(asset_files))
print("dropped handlers:", sorted(set(dropped)))
