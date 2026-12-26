#!/usr/bin/env python3
"""Build the two Bedrock font pages the add-on needs, from Noto Sans Arabic.

Bedrock maps a code point to a cell: the page is glyph_<high byte>.png, a
256x256 image of 16x16 cells, cell index = low byte (row = idx >> 4,
col = idx & 15). A glyph is drawn one pixel per text pixel, and the cell sits
on the text baseline the same way the vanilla pages do: Mojang's own Japanese
pages put their baseline on row 13 of the 16, with two rows left under it for
descenders.

Arabic letters need more room under the baseline than that (a final yeh tail is
five rows deep at a readable size), so the part below the baseline is squeezed
into the rows that are left. That keeps the letter bodies and the joins exactly
as the font drew them and only shortens the tails, which is the same compromise
Mojang's own Arabic fallback makes.

A one-alpha pin at each corner of a glyph's advance box stops the game trimming
the cell down to the ink: the advance width the font asked for is what keeps
joined letters touching, and a fixed height keeps the letters from drifting up
and down against each other.
"""
import os

from PIL import Image, ImageDraw, ImageFont
from fontTools.ttLib import TTFont

FONT = os.environ.get("AR_FONT", "/usr/share/fonts/truetype/noto/NotoSansArabic-Regular.ttf")
OUT = os.environ.get("AR_OUT", "/workspace/arabic_addon/RP/font")
CELL = 16
SIZE = int(os.environ.get("AR_SIZE", 12))            # glyph pixel size
BASELINE = int(os.environ.get("AR_BASELINE", 12))    # row the baseline sits on
THRESH = int(os.environ.get("AR_THRESH", 45))
PAGES = (0x06, 0xFE)

TMP_H = 26
TMP_BASE = 13          # where the glyph is drawn inside the tall scratch tile

tt = TTFont(FONT)
upem = tt["head"].unitsPerEm
cmap = tt.getBestCmap()
hmtx = tt["hmtx"]
pil_font = ImageFont.truetype(FONT, SIZE)


def glyph_cell(cp, name):
    """One 16x16 RGBA tile: the glyph, its advance pins, nothing else."""
    adv_px = max(1, min(CELL, round(hmtx[name][0] * SIZE / upem)))
    bbox = pil_font.getbbox(chr(cp), anchor="ls")
    shift = max(0, -bbox[0]) if bbox else 0
    adv_px = max(adv_px, shift + (bbox[2] if bbox else 0), 1)
    adv_px = min(CELL, adv_px)

    tmp = Image.new("L", (CELL, TMP_H), 0)
    ImageDraw.Draw(tmp).text((shift, TMP_BASE), chr(cp), font=pil_font, fill=255,
                             anchor="ls")

    above_rows = BASELINE + 1                     # rows 0..BASELINE
    below_rows = CELL - above_rows                # rows under the baseline
    above = tmp.crop((0, TMP_BASE - BASELINE, CELL, TMP_BASE + 1))
    below = tmp.crop((0, TMP_BASE + 1, CELL, TMP_H))
    if below_rows > 0:
        below = below.resize((CELL, below_rows), Image.LANCZOS)
        tile = Image.new("L", (CELL, CELL), 0)
        tile.paste(above, (0, 0))
        tile.paste(below, (0, above_rows))
    else:
        tile = above.crop((0, 0, CELL, CELL))

    out = Image.new("RGBA", (CELL, CELL), (255, 255, 255, 0))
    px = out.load()
    tp = tile.load()
    ink = False
    for y in range(CELL):
        for x in range(CELL):
            if tp[x, y] > THRESH:
                px[x, y] = (255, 255, 255, 255)
                ink = True
    if not ink:
        return None
    for py in (0, CELL - 1):
        px[0, py] = (255, 255, 255, 1)
        px[adv_px - 1, py] = (255, 255, 255, 1)
    return out


def build_page(page):
    img = Image.new("RGBA", (CELL * 16, CELL * 16), (255, 255, 255, 0))
    filled = 0
    for idx in range(256):
        cp = (page << 8) | idx
        name = cmap.get(cp)
        if name is None:
            continue
        tile = glyph_cell(cp, name)
        if tile is None:
            continue
        img.paste(tile, ((idx & 15) * CELL, (idx >> 4) * CELL))
        filled += 1
    return img, filled


def main():
    os.makedirs(OUT, exist_ok=True)
    for page in PAGES:
        img, n = build_page(page)
        path = f"{OUT}/glyph_{page:02X}.png"
        img.save(path)
        print(f"{os.path.basename(path)}: {n} glyphs, {os.path.getsize(path)} bytes")


if __name__ == "__main__":
    main()
