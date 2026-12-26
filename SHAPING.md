# The Arabic shaping engine

`arabic.js` is the whole engine. It is plain JavaScript with no dependencies, so
it runs both inside the Minecraft add-on and inside the copy page.

It turns Arabic as it is typed into the string a renderer needs when that
renderer has no Arabic support at all - which is exactly Minecraft Bedrock:
Bedrock draws one character after another, left to right, with no shaping and no
reordering.

## What it does

`fix(text)` is the one you normally call, and it does two things:

1. **Shaping.** Every letter is replaced by its contextual presentation form -
   isolated, final, initial or medial - depending on its neighbours. Letters that
   do not join are handled, and lam followed by alef becomes the single lam-alef
   ligature (`لا`). Harakat and other combining marks are dropped, because the
   game cannot stack them and would show them as loose boxes mid-word.
2. **Ordering.** The shaped string is put into the order a right-to-left reader
   expects: runs of Latin letters and digits keep their own internal order and
   stay left to right, the runs are placed right to left, and brackets are
   mirrored.

Other exports: `shape(text)` (shaping only, no reordering), `toVisual(text)`
(ordering only), `hasArabic(text)`, `needsFix(text)`.

`needsFix` is what keeps the transform idempotent: text that already contains
presentation forms is treated as done and left alone. The chat hook and the sign
scan both rely on that.

## What it does not do

- It cannot touch anvil item names. Bedrock has no event for a rename and no way
  to read the anvil's text field, so names typed there stay as they are.
- It does not add the font. Joins and order are the string's doing; the shapes
  look right because the resource pack carries glyphs for the presentation
  forms. Without the pack the game draws them with its own Arabic fallback, which
  is cruder but still joined.

## Regenerating the font pages

The resource pack carries two 256x256 pages, 16x16 cells each, one glyph per
cell: `glyph_06.png` (U+0600..U+06FF, the letters and marks) and `glyph_FE.png`
(U+FE70..U+FEFF, the joined forms the shaper outputs).

    pip install pillow fonttools
    python3 build-font.py

Knobs, all optional environment variables: `AR_FONT` (the ttf, default Noto Sans
Arabic Regular), `AR_SIZE` (default 12), `AR_BASELINE` (default 12),
`AR_THRESH` (default 45), `AR_OUT` (output folder).

Three details that took work and should not be undone:

- **The baseline is row 13 in Mojang's own pages.** Their Japanese glyph pages
  put the baseline on row 13 of 16, with two rows under it. This pack draws at
  12 to leave a little more room, which is the number to move if the Arabic sits
  too high or too low against the English on a chat line.
- **Arabic tails are deeper than the cell.** A final yeh descends five rows at a
  readable size and the cell only has two. The part below the baseline is
  squeezed into the rows that are left, so the letter bodies and the joins are
  untouched and only the tails are shortened. That is the same compromise
  Mojang's own Arabic fallback makes.
- **One-alpha pins at the corners of each glyph's advance box.** The game trims
  a glyph cell down to its ink; without the pins every letter would butt against
  the next one and the joins would drift, and glyphs would sit at different
  heights. The pins are invisible (alpha 1) but they hold the advance width and
  the cell height.

## Rebuilding the add-on

    python3 build-packs.py

That writes `build/AbtubeArabicChat_BP` and `build/AbtubeArabicChat_RP`, each with
its own `manifest.json`, and zips them into `AbtubeArabicChat.mcaddon`. The two
packs must both be active and the world must have the Beta APIs experiment on,
because the script module is declared as `"version": "beta"`.

`arabic-main.js` is the behaviour pack entry point: it hooks the chat event,
cancels the original message and re-broadcasts the shaped one, and it scans the
blocks around each player every 5 seconds for signs holding Arabic (Bedrock has
no "sign edited" event, so the scan is the only way).

## Rebuilding the copy page

    pip install fonttools brotli
    python3 build-page.py

That reads `page.html`, inlines `arabic.js` between the `/* ENGINE */` markers,
inlines `ar_forms.woff2` as a data URI, and writes `index.html`. The font is a
subset of Noto Sans Arabic holding only the presentation forms; the command to
regenerate it is in the docstring of `build-page.py`.

The page draws the result one character per box, left to right. That is not
decoration: a normal text field lets the browser re-order the right-to-left run,
so a correct string displays mirrored. One box per character is the only way to
show exactly what the game will draw.

## Checking a change

Shape a word and compare it against a real shaper rather than by eye:

    pip install uharfbuzz fonttools

then shape the same word with HarfBuzz and map its glyph ids back to code points
through the font's cmap. The engine's output should match glyph for glyph. The
one harmless difference: HarfBuzz spells a lone alef U+0627 where this engine
writes U+FE8D; in Noto both are the same glyph (same advance, same bounds).
