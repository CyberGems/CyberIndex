#!/usr/bin/env python3
"""Generate the CyberIndex PNG icons (16, 32, 48, 96) without external deps.

The mark follows the CyberGems visual identity: a dark rounded square with a
cyan (#00f2ff) to violet (#7a5cff) gradient, carrying a stylized index gem
(three descending bars inside a gem outline) that reads as both "index" and
the suite's diamond motif.

Usage:
    python scripts/build_icons.py
"""

from __future__ import annotations

import math
import struct
import zlib
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "extension" / "icons"
SIZES = (16, 32, 48, 96)
SS = 4  # supersampling factor

BG = (13, 16, 23, 255)        # CyberGems dark navy
CYAN = (0, 242, 255, 255)     # --accent
VIOLET = (122, 92, 255, 255)  # --accent-2


def lerp(a: float, b: float, t: float) -> float:
    return a + (b - a) * t


def blend(dst, src, alpha):
    return tuple(lerp(dst[i], src[i], alpha) for i in range(4))


def gradient(x: float, y: float):
    """Diagonal CyberGems gradient from cyan (top-left) to violet (bottom-right)."""
    t = max(0.0, min(1.0, 0.55 * y + 0.45 * x))
    return tuple(lerp(CYAN[i], VIOLET[i], t) for i in range(4))


def rounded_rect_sd(x, y, cx, cy, hw, hh, r):
    qx = abs(x - cx) - (hw - r)
    qy = abs(y - cy) - (hh - r)
    return math.hypot(max(qx, 0.0), max(qy, 0.0)) + min(max(qx, qy), 0.0) - r


def segment_distance(px, py, ax, ay, bx, by):
    vx, vy = bx - ax, by - ay
    wx, wy = px - ax, py - ay
    t = max(0.0, min(1.0, (wx * vx + wy * vy) / (vx * vx + vy * vy)))
    return math.hypot(px - (ax + t * vx), py - (ay + t * vy))


def aa_coverage(distance: float, softness: float = 0.012) -> float:
    """Anti-aliased fill coverage for a signed distance <= 0."""
    return max(0.0, min(1.0, 0.5 - distance / softness))


def shade(x, y):
    """Return RGBA for a normalized point (0..1, 0..1)."""
    col = (0.0, 0.0, 0.0, 0.0)
    g = gradient(x, y)

    # Dark rounded-square background with a thin gradient rim.
    outer = rounded_rect_sd(x, y, 0.5, 0.5, 0.47, 0.47, 0.20)
    inner = rounded_rect_sd(x, y, 0.5, 0.5, 0.445, 0.445, 0.178)
    if outer <= 0:
        col = g
    if inner <= 0:
        col = blend(col, BG, aa_coverage(inner))
    elif outer <= 0:
        col = blend(col, g, aa_coverage(outer))

    # Three left-aligned descending bars: a clean "index / ranking" glyph.
    bars = (
        (0.27, 0.73, 0.31, 0.405),  # top, longest
        (0.27, 0.60, 0.46, 0.555),  # middle
        (0.27, 0.47, 0.61, 0.705),  # bottom, shortest
    )
    for x0, x1, y0, y1 in bars:
        dx = max(x0 - x, 0.0, x - x1)
        dy = max(y0 - y, 0.0, y - y1)
        d = math.hypot(dx, dy) - 0.014
        if d <= 0.012:
            col = blend(col, g, aa_coverage(d))
    return col


def render(size: int) -> bytes:
    hi = size * SS
    pixels = []
    for py in range(hi):
        row = []
        for px in range(hi):
            x = (px + 0.5) / hi
            y = (py + 0.5) / hi
            row.append(shade(x, y))
        pixels.append(row)

    out = bytearray()
    for y in range(size):
        out.append(0)  # PNG filter type 0
        for x in range(size):
            r = g = b = a = 0.0
            for dy in range(SS):
                for dx in range(SS):
                    p = pixels[y * SS + dy][x * SS + dx]
                    pa = p[3] / 255.0
                    r += p[0] * pa
                    g += p[1] * pa
                    b += p[2] * pa
                    a += pa
            n = SS * SS
            a /= n
            if a > 0:
                r, g, b = r / n / a, g / n / a, b / n / a
            out.extend((round(r), round(g), round(b), round(a * 255)))
    return bytes(out)


def write_png(path: Path, size: int, raw: bytes) -> None:
    def chunk(tag: bytes, data: bytes) -> bytes:
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)

    ihdr = struct.pack(">IIBBBBB", size, size, 8, 6, 0, 0, 0)
    png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b"")
    path.write_bytes(png)


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    for size in SIZES:
        path = OUT / f"icon-{size}.png"
        write_png(path, size, render(size))
        print(f"[icon] {path.relative_to(ROOT)} ({path.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
