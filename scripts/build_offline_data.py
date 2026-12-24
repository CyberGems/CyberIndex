#!/usr/bin/env python3
"""Build the bundled offline ranking snapshot for CyberRank.

Downloads three free top-1M lists and writes one compact JSON file per source
into extension/data/ with the top LIMIT domains from each list:

  - Tranco           https://tranco-list.eu/top-1m.csv.zip
  - Cisco Umbrella   https://s3-us-west-1.amazonaws.com/umbrella-static/top-1m.csv.zip
  - Majestic Million https://downloads.majestic.com/majestic_million.csv

Files are split by source so the badge can load Tranco alone without the
other two. At the 1M default each file is roughly 25-40 MB of JSON, which
deflates to about a third of that inside the zip.

Usage:
    python scripts/build_offline_data.py [--limit 1000000] [--no-cache]
"""

from __future__ import annotations

import argparse
import csv
import io
import json
import sys
import time
import urllib.request
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CACHE = ROOT / "scripts" / ".cache"
OUT_DIR = ROOT / "extension" / "data"

SOURCES = {
    "tranco": {
        "url": "https://tranco-list.eu/top-1m.csv.zip",
        "kind": "zip",
        "member": "top-1m.csv",
        "license": "Tranco research list (cite the NDSS 2019 paper)",
    },
    "umbrella": {
        "url": "https://s3-us-west-1.amazonaws.com/umbrella-static/top-1m.csv.zip",
        "kind": "zip",
        "member": "top-1m.csv",
        "license": "Cisco Umbrella Popularity List (free)",
    },
    "majestic": {
        "url": "https://downloads.majestic.com/majestic_million.csv",
        "kind": "csv",
        "member": None,
        "license": "CC BY 3.0",
    },
}

UA = "CyberRank/0.1 (offline index builder)"

# web-ext lint errors on non-binary files above 5 MB, so each list is split
# into chunks that stay below that cap (100k rows fits every source with
# margin, Umbrella included).
CHUNK_ROWS = 100_000


def download(name: str, url: str, use_cache: bool = True) -> Path:
    CACHE.mkdir(parents=True, exist_ok=True)
    suffix = ".zip" if url.endswith(".zip") else ".csv"
    target = CACHE / f"{name}{suffix}"
    if use_cache and target.exists() and target.stat().st_size > 0:
        print(f"[cache] {name}: {target.name} ({target.stat().st_size / 1e6:.1f} MB)")
        return target
    print(f"[fetch] {name}: {url}")
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    tmp = target.with_suffix(target.suffix + ".part")
    with urllib.request.urlopen(req, timeout=180) as resp, open(tmp, "wb") as fh:
        while True:
            chunk = resp.read(1 << 20)
            if not chunk:
                break
            fh.write(chunk)
    tmp.replace(target)
    print(f"[ok]    {name}: {target.stat().st_size / 1e6:.1f} MB")
    return target


def iter_lines(name: str, path: Path):
    spec = SOURCES[name]
    if spec["kind"] == "zip":
        with zipfile.ZipFile(path) as zf:
            with zf.open(spec["member"]) as raw:
                yield from io.TextIOWrapper(raw, encoding="utf-8", errors="replace")
    else:
        with open(path, "r", encoding="utf-8", errors="replace", newline="") as fh:
            yield from fh


def parse_list(name: str, path: Path, limit: int) -> list[list]:
    """Return [[domain, rank], ...] for the first `limit` ranked domains."""
    rows: list[list] = []
    seen: set[str] = set()
    skipped = 0
    for raw in iter_lines(name, path):
        line = raw.strip()
        if not line:
            continue
        if name == "majestic":
            # GlobalRank,TldRank,Domain,TLD,RefSubNets,RefIPs,...
            parts = next(csv.reader([line]))
            if len(parts) < 3 or not parts[0].isdigit():
                continue  # header or malformed row
            rank, domain = int(parts[0]), parts[2].strip().lower()
        else:
            # rank,domain  (same format for Tranco and Umbrella)
            parts = line.split(",")
            if len(parts) < 2 or not parts[0].isdigit():
                continue
            rank, domain = int(parts[0]), parts[1].strip().lower()
        if not domain or "." not in domain:
            skipped += 1  # TLD-only rows in the Umbrella list
            continue
        if domain in seen:
            continue
        seen.add(domain)
        rows.append([domain, rank])
        if len(rows) >= limit:
            break
    print(f"[parse] {name}: {len(rows)} domains (skipped {skipped})")
    return rows


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--limit", type=int, default=1_000_000)
    ap.add_argument("--no-cache", action="store_true")
    args = ap.parse_args()

    started = time.time()
    generated = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
    OUT_DIR.mkdir(parents=True, exist_ok=True)

    for name, spec in SOURCES.items():
        path = download(name, spec["url"], use_cache=not args.no_cache)
        rows = parse_list(name, path, args.limit)
        chunks = [rows[i : i + CHUNK_ROWS] for i in range(0, len(rows), CHUNK_ROWS)] or [[]]
        meta = {
            "source": name,
            "url": spec["url"],
            "license": spec["license"],
            "generated": generated,
            "limit": args.limit,
            "count": len(rows),
            "chunks": len(chunks),
        }

        stub = OUT_DIR / f"{name}.json"
        with open(stub, "w", encoding="utf-8", newline="\n") as fh:
            json.dump({"meta": meta, "rows": []}, fh, separators=(",", ":"))
        print(f"[write] {stub.relative_to(ROOT)}: meta stub, {len(chunks)} chunks")

        for index, chunk in enumerate(chunks, start=1):
            out = OUT_DIR / f"{name}-{index}.json"
            with open(out, "w", encoding="utf-8", newline="\n") as fh:
                json.dump({"rows": chunk}, fh, separators=(",", ":"))
            size = out.stat().st_size
            flag = "  <-- OVER 5 MB" if size > 5 * 1024 * 1024 else ""
            print(f"[write] {out.relative_to(ROOT)}: {size / 1e6:.2f} MB{flag}")

    print(f"[done] in {time.time() - started:.1f}s")
    return 0


if __name__ == "__main__":
    sys.exit(main())
