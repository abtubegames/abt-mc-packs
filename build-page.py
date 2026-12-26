#!/usr/bin/env python3
"""Build index.html (the copy page) from page.html + arabic.js + ar_forms.woff2.

    python3 build-page.py             -> index.html next to this file

Everything ends up in one file: the shaping code and the font are inlined, so
the page works offline and needs no other request after it loads.

The font (ar_forms.woff2) is a subset of Noto Sans Arabic holding only the
presentation forms the shaper outputs. To rebuild it:

    pip install fonttools brotli
    python3 - <<'PY'
    from fontTools import subset
    cps = list(range(0xFE70, 0xFF00)) + [0x20,0x21,0x3F,0x2C,0x2E,0x28,0x29,0x3A,0x60C,0x61B,0x61F] + list(range(0x660,0x66A))
    o = subset.Options(); o.layout_features = []; o.name_IDs = [1]; o.notdef_outline = False; o.hinting = False
    f = subset.load_font("/usr/share/fonts/truetype/noto/NotoSansArabic-Regular.ttf", o)
    s = subset.Subsetter(o); s.populate(unicodes=cps); s.subset(f)
    f.flavor = "woff2"; f.save("ar_forms.woff2")
    PY
"""
import base64
import os

HERE = os.path.dirname(os.path.abspath(__file__))
ENGINE = os.path.join(HERE, "arabic.js")
TEMPLATE = os.path.join(HERE, "page.html")
FONT = os.path.join(HERE, "ar_forms.woff2")
OUT = os.path.join(HERE, "index.html")

engine = open(ENGINE, encoding="utf-8").read()
engine = engine.replace("export function ", "function ").replace("export const ", "const ")
b64 = base64.b64encode(open(FONT, "rb").read()).decode()
face = ('@font-face { font-family: "ArForms"; font-style: normal; font-weight: 400;\n'
        '    src: url(data:font/woff2;base64,%s) format("woff2"); }' % b64)

page = open(TEMPLATE, encoding="utf-8").read()
page = page.replace("  /* FONT-FACE */", "  " + face)
page = page.replace(
    "  /* ENGINE */",
    "\n".join("  " + line if line.strip() else line for line in engine.splitlines())
    + "\n  /* END ENGINE */",
    1,
)
page = page.replace("  /* END ENGINE */\n  /* END ENGINE */", "  /* END ENGINE */")
open(OUT, "w", encoding="utf-8").write(page)
print(OUT, len(page), "chars")
