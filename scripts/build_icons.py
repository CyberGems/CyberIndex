#!/usr/bin/env python3
"""Generate the CyberRank PNG icons (16, 32, 48, 96, 128) from the brand mark.

The source logo lives at assets/cyberrank.png (1024x1024, CyberGems visual
identity). Each icon size is produced with a high-quality LANCZOS resize so
the toolbar badge and about:addons listings stay crisp.

Usage:
    python scripts/build_icons.py
"""

from __future__ import annotations

from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "assets" / "cyberrank.png"
OUT = ROOT / "extension" / "icons"
SIZES = (16, 32, 48, 96, 128)


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    logo = Image.open(SRC).convert("RGBA")
    for size in SIZES:
        icon = logo.resize((size, size), Image.LANCZOS)
        path = OUT / f"icon-{size}.png"
        icon.save(path, "PNG", optimize=True)
        print(f"[icon] {path.relative_to(ROOT)} ({path.stat().st_size} bytes)")


if __name__ == "__main__":
    main()