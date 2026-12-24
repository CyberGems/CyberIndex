#!/usr/bin/env python3
"""Build data/psl.json from the Public Suffix List (ICANN + PRIVATE sections).

The extension uses it to reduce any hostname to its registrable domain
(for example blog.example.co.uk -> example.co.uk, or
viaje.blogspot.com -> viaje.blogspot.com) before querying ranking
APIs. The PRIVATE section matters for hosted sites such as Blogspot or
GitHub Pages: without it, every blog would be reported as blogspot.com.

Usage:
    python scripts/build_psl.py
"""

from __future__ import annotations

import json
import time
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CACHE = ROOT / "scripts" / ".cache"
SOURCE = CACHE / "public_suffix_list.dat"
URL = "https://publicsuffix.org/list/public_suffix_list.dat"
OUT = ROOT / "extension" / "data" / "psl.json"


def main() -> None:
    CACHE.mkdir(parents=True, exist_ok=True)
    if not SOURCE.exists() or SOURCE.stat().st_size == 0:
        print(f"[fetch] {URL}")
        req = urllib.request.Request(URL, headers={"User-Agent": "CyberIndex/0.1"})
        with urllib.request.urlopen(req, timeout=60) as resp:
            SOURCE.write_bytes(resp.read())

    rules: list[str] = []
    section = None  # None -> "icann" -> "private" -> done
    for raw in SOURCE.read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if line == "// ===BEGIN ICANN DOMAINS===":
            section = "icann"
            continue
        if line == "// ===END ICANN DOMAINS===":
            section = None
            continue
        if line == "// ===BEGIN PRIVATE DOMAINS===":
            section = "private"
            continue
        if line == "// ===END PRIVATE DOMAINS===":
            section = None
            continue
        if section is None or not line or line.startswith("//"):
            continue
        # Each line may hold one rule; keep wildcard and exception markers.
        rules.append(line.split()[0].lower())

    payload = {"source": URL, "generated": time.strftime("%Y-%m-%d", time.gmtime()), "rules": rules}
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(payload, separators=(",", ":")), encoding="utf-8", newline="\n")
    print(f"[done] {OUT.relative_to(ROOT)}: {len(rules)} rules, {OUT.stat().st_size / 1024:.0f} KB")


if __name__ == "__main__":
    main()
