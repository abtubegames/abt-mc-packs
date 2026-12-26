#!/usr/bin/env python3
"""Build AbtubeArabicChat.mcaddon from the flat source files in this folder.

    python3 build-packs.py            -> AbtubeArabicChat.mcaddon next to this file

It lays out the two packs the way Minecraft wants them (one folder each, each
with its own manifest.json), then zips the folders together.
"""
import json
import os
import shutil
import zipfile

HERE = os.path.dirname(os.path.abspath(__file__))
OUT_DIR = os.environ.get("AR_OUT_DIR", os.path.join(HERE, "build"))
MCADDON = os.environ.get("AR_MCADDON", os.path.join(HERE, "AbtubeArabicChat.mcaddon"))

BP = "AbtubeArabicChat_BP"
RP = "AbtubeArabicChat_RP"

BP_FILES = [
    ("bp.manifest.json", "manifest.json"),
    ("bp-icon.png", "pack_icon.png"),
    ("arabic-main.js", "scripts/main.js"),
    ("arabic.js", "scripts/arabic.js"),
]
RP_FILES = [
    ("rp.manifest.json", "manifest.json"),
    ("rp-icon.png", "pack_icon.png"),
    ("glyph_06.png", "font/glyph_06.png"),
    ("glyph_FE.png", "font/glyph_FE.png"),
]


def stage():
    if os.path.isdir(OUT_DIR):
        shutil.rmtree(OUT_DIR)
    for pack, files in ((BP, BP_FILES), (RP, RP_FILES)):
        for src, rel in files:
            dst = os.path.join(OUT_DIR, pack, rel)
            os.makedirs(os.path.dirname(dst), exist_ok=True)
            shutil.copyfile(os.path.join(HERE, src), dst)


def zip_up():
    if os.path.exists(MCADDON):
        os.remove(MCADDON)
    with zipfile.ZipFile(MCADDON, "w", zipfile.ZIP_DEFLATED) as z:
        for pack in (BP, RP):
            for base, _, files in os.walk(os.path.join(OUT_DIR, pack)):
                for name in sorted(files):
                    full = os.path.join(base, name)
                    rel = os.path.relpath(full, os.path.join(OUT_DIR, pack))
                    z.write(full, f"{pack}/{rel}")


def check():
    with zipfile.ZipFile(MCADDON) as z:
        names = z.namelist()
        for pack in (BP, RP):
            assert f"{pack}/manifest.json" in names, f"{pack}/manifest.json missing"
        for n in names:
            if n.endswith(".json"):
                json.loads(z.read(n).decode("utf-8"))
        print(f"{os.path.basename(MCADDON)}: {os.path.getsize(MCADDON)} bytes, "
              f"{len(names)} entries")
        for n in names:
            print("  ", n)


if __name__ == "__main__":
    stage()
    zip_up()
    check()
