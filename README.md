<p align="center">
  English · <a href="./README.es.md">Español</a>
</p>

<p align="center">
  <img src="assets/cyberrank.png" width="128" height="128" alt="CyberRank icon" />
</p>

<h1 align="center">CyberRank</h1>

A Firefox extension from the [CyberGems](https://cybergems.org) suite that shows public ranking and data for the site you visit. It was created as an alternative to Alexa-based ranking extensions that are no longer available or have stopped working.

It uses only free public sources that need no registration or API key. The interface is available in English, Spanish, German, French, Italian and Portuguese (Brazil), and follows the browser language automatically with English as the fallback.

![Popup with all sources](docs/popup-full.png)

## What it shows

| Section | Source | Access | License / note |
|---|---|---|---|
| Exact rank and 30-day trend | [Tranco](https://tranco-list.eu/) | Free, no key. API 1 request/second | Research list; cite the NDSS 2019 paper |
| Ranking (snapshot) | [Cisco Umbrella](https://umbrella-static.s3-us-west-1.amazonaws.com/index.html) | Bundled in the extension (top 1M) | Free DNS-based list |
| Ranking (snapshot) | [Majestic Million](https://majestic.com/reports/majestic-million) | Bundled in the extension (top 1M) | CC BY 3.0 |
| Registrar, creation, expiration, nameservers | RDAP via [IANA bootstrap](https://data.iana.org/rdap/dns.json) | Free, no key | Varies by TLD |
| First and last capture | [Wayback Machine CDX](https://web.archive.org/cdx/) | Free, no key | |
| IP, provider, ASN and location | [Google DNS](https://dns.google/) + [ipwho.is](https://ipwho.is/) | Free, no key | |
| HTTPS status and latency | Own HTTPS probe from the background script (no redirects) | Free, no key | May fail if the site blocks requests or has no HTTPS |

## About the ranking sources

Alexa Rank was discontinued, so these three public lists have become the reference alternatives used by researchers, security tools and SEO analysts. None of them requires registration or an API key:

- **[Tranco](https://tranco-list.eu/)** is a research-oriented top-1,000,000 ranking created by academic researchers and presented at [NDSS 2019](https://arxiv.org/abs/1806.01156) (*"Tranco: A Research-Oriented Top Sites Ranking Hardened Against Manipulation"*). It combines several independent popularity lists over a 30-day window to reduce day-to-day noise and make the rank harder to manipulate. Unlike commercial estimates, its methodology is public and each daily list is archived with a permanent identifier so results can be reproduced. CyberRank shows its live rank plus the 30-day history returned by the Tranco API.
- **[Cisco Umbrella](https://umbrella-static.s3-us-west-1.amazonaws.com/index.html)** ranks the top 1,000,000 domains by DNS query volume observed by Cisco Umbrella's resolvers (formerly OpenDNS), aggregating each domain together with all its subdomains. Cisco publishes it daily as a public CSV. It reflects DNS resolution activity rather than visits to a specific page.
- **[Majestic Million](https://majestic.com/reports/majestic-million)** ranks the top 1,000,000 domains by link popularity from Majestic's web crawl, specifically the number of distinct referring subnets (a proxy for how many independent sites link to a domain). It is published under CC BY 3.0.

Each list measures something different (aggregated multi-source popularity, DNS queries and incoming links), so the same site can hold very different positions in each one. Showing all three together gives a broader picture than a single number, but none of them measures a site's visitor count or revenue.

The **toolbar badge** shows the rank (`30`, `1.2k`, `120k`) and updates when you switch tabs. It uses the live Tranco result if cached and the offline snapshot otherwise; the tooltip indicates which one (`(live)` or `(snapshot)`).

Settings includes an **offline mode** that disables all outbound network traffic and shows only the offline snapshot.

Every source row has a `↗` link to open it in a new tab and cross-check the data (Tranco API, official Umbrella and Majestic pages, the IP on ipinfo.io, the registration on ICANN Lookup and the Wayback calendar). In offline mode the links point to each service's general homepage and never carry the domain in the URL.

The hero chart shows the **start and end dates** below the axis, a baseline and the position range for the period (`best #… · worst #…`).

The popup has **a single vertical scrollbar** (the styled inner one on `#content`) and **no horizontal scrollbar**: `html`, `body` and `#app` use `overflow: hidden` and a 540 px max height so Firefox does not add its own document scrollbar. The header and footer stay fixed.

What it **does not** include: commercial traffic metrics such as bounce rate, visits, visitor countries, traffic sources, keywords and similar sites, because there is no free public equivalent.

![Popup in offline mode](docs/popup-offline.png)

![Progressive render while sources arrive](docs/popup-loading.png)

![Popup with the real layout: one vertical scrollbar and no horizontal one](docs/popup-scrollable.png)

## Install

Requires Firefox 140 or later on desktop. Not tested on Android.

1. Open `about:debugging#/runtime/this-firefox`.
2. Click **Load Temporary Add-on…**.
3. Select `extension/manifest.json` (or the archive `dist/cyberrank-1.0.0.zip`).
4. If Firefox asks for site access permissions, accept them: they are needed to query the APIs and probe the server.

You can also run it in development with:

```bash
npx web-ext run --source-dir extension
```

Because it is an unsigned add-on, the temporary load disappears when Firefox closes. A permanent install requires signing at addons.mozilla.org or using Developer Edition / Nightly with signature verification disabled.

## Shortcut and settings

Open **Settings** from the gear icon in the popup (it opens in its own tab) to toggle offline mode, clear the cache and read the source attributions and licenses. Changing any setting clears the cache automatically.

The `Alt+Shift+R` shortcut opens the popup (change it in `about:addons` → gear icon → «Manage Extension Shortcuts»). The copy button in the header writes a plain-text summary to the clipboard.

## Privacy

CyberRank sends the visited site's registrable domain (and the resolved server IP to ipwho.is) only to the public sources listed above, and only when you open the popup or refresh it. It does not store browsing history, read page content, or use analytics, telemetry or accounts. Offline mode disables every outbound request. The full policy is in [PRIVACY.md](PRIVACY.md) ([Español](PRIVACY.es.md)).

## Localization

All user-facing strings live in `extension/_locales/<lang>/messages.json` and are loaded through `browser.i18n`, with `__MSG_*__` in `manifest.json` and `data-i18n` attributes in the HTML pages (Firefox does not substitute `__MSG_*__` in the Settings page, so `applyLocale()` applies them in JS). Firefox picks the locale matching the browser language; `default_locale` is `en`, used when the browser language is not among the six shipped catalogs (`en`, `es`, `de`, `fr`, `it`, `pt_BR`). Numbers and dates follow `browser.i18n.getUILanguage()`.

The six catalogs are generated from a single registry in `scripts/build_locales.py`, which enforces identical keys and placeholders. Run `node scripts/check-i18n.mjs` as a guard before committing.

## Project layout

```
assets/
  cyberrank.png          1024x1024 source logo for the extension icons and README header
extension/
  manifest.json          MV3, Firefox 140+, default_locale en, gecko id hello@cybergems.org, Alt+Shift+R
  background.js          Event page: PSL, offline snapshot, sources, cache, badge, messages
  _locales/              Six message catalogs (en, es, de, fr, it, pt_BR)
  data/
    tranco*.json         Tranco top 1M: meta stub plus 10 row chunks (<5 MB each)
    umbrella*.json       Cisco Umbrella top 1M: meta stub plus 10 row chunks
    majestic*.json       Majestic Million top 1M: meta stub plus 10 row chunks
    psl.json             ICANN and PRIVATE Public Suffix List rules (173 KB)
  popup/                 Popup UI (HTML, CSS, JS)
  options/               Settings page
  icons/                 PNG icons 16, 32, 48, 96 and 128
scripts/
  build_locales.py       Generates the six _locales catalogs from one registry
  check-i18n.mjs         Guard for catalog parity and externalized strings
  i18n-stub.mjs          browser.i18n stub for the Node VM tests
  build_offline_data.py  Downloads the three lists and builds extension/data/*.json
  build_psl.py           Downloads the Public Suffix List and builds psl.json
  build_icons.py         Generates the PNG icons without dependencies
  smoke_test.mjs         Tests the background script in Node against the live APIs
  render_smoke.mjs       Tests popup rendering in Node with a DOM stub (no network)
  privacy_test.mjs       Tests privacy boundaries in Node (no network)
  build_preview.mjs      Generates a static headless preview of the popup
  capture_previews.mjs   Captures and crops the README screenshots at natural height
dist/
  cyberrank-1.0.0.zip   Package ready to load in Firefox
docs/
  popup-full.png, popup-offline.png, popup-loading.png, popup-scrollable.png
  amo-reviewer-notes.md  Reviewer notes for the addons.mozilla.org submission
  amo/screenshot-1.png   Popup capture of the extension UI for the AMO listing
  amo/listing.md, amo/listing.es.md  AMO listing copy in English and Spanish
```

### How it works

1. The popup gets the active tab's URL and sends `getReport` to the background script.
2. The background reduces the host to its registrable domain with the Public Suffix List (`blog.example.co.uk → example.co.uk`), including the **PRIVATE** section so blogs on platforms like Blogspot or GitHub Pages are not confused with the platform itself. The DNS lookup queries the visited host with retries on `www` and the apex.
3. **Progressive render**: the background immediately emits a `partial` message with the offline data and the popup paints it right away. Each network source is queried in parallel and sent with its own `kind: "source"` message as soon as it resolves; each row shows `Consulting…` only while waiting for its source. The final report arrives with `sendResponse`. Every message carries a `requestId` to discard stale loads.
4. Source timeouts are 6 to 12 s and the three DNS queries run in parallel, so no slow source blocks the others.
5. A failure in one source does not affect the others. The footer counter only sums sources with real data already displayed.
6. The report and the probe are cached by **host** in `browser.storage.local` (30 and 5 minutes). Pruning uses a durable index (`cache:index`) in storage, not in-memory counters, so it works even if Firefox unloads the event page between requests. The refresh button forces a fresh query.
7. The badge reads the cached live rank if present and otherwise loads only `tranco.json` from the snapshot. The three offline files load on demand. Badge labels are **at most 4 characters** (`1.0k`, `10k`, `995k`, `1M`) and empty when the site is in none of the lists. On settings changes, `storage.onChanged` refreshes the badges of open tabs.
8. All dynamic text passes through `esc()` before insertion.

Each offline list is stored as a meta stub (`<name>.json`) plus ten 100k-row chunks (`<name>-1.json` to `<name>-10.json`), so every file stays below the 5 MB limit used by `web-ext lint`.

## Rebuild data and validate

```bash
# Offline data (downloads ~100 MB into scripts/.cache; safe to delete afterwards)
# Add --no-cache to download fresh lists instead of reusing the cache
python scripts/build_offline_data.py --limit 1000000
python scripts/build_psl.py
python scripts/build_icons.py
python scripts/build_locales.py

# Localization guard (no network)
node scripts/check-i18n.mjs

# Real background test against the live APIs (needs network)
node scripts/smoke_test.mjs www.github.com

# Popup render test (all branches and links, no network)
node scripts/render_smoke.mjs

# Privacy boundary tests (no network)
node --test scripts/privacy_test.mjs

# Lint and package
npx web-ext lint --source-dir extension
npx web-ext build --source-dir extension --artifacts-dir dist --filename cyberrank-1.0.0.zip --overwrite-dest

# Static popup preview without opening Firefox -> scripts/.cache/preview.html
node scripts/build_preview.mjs
node scripts/build_preview.mjs --offline
node scripts/build_preview.mjs --loading
node scripts/build_preview.mjs --scrollable   # real layout, inner scrollbar

# Regenerate the README captures cropped to each popup's natural height
node scripts/capture_previews.mjs
```

Verification status during development:

- `web-ext lint`: 0 errors, 0 notices, 1 warning (`KEY_FIREFOX_ANDROID_UNSUPPORTED_BY_MIN_VERSION`): without `gecko_android` the linter assumes Firefox for Android 140, which predates `data_collection_permissions`. Desktop Firefox 140+ is the validated target.
- `check-i18n.mjs`: all 111 keys x 6 languages aligned, placeholders match, no missing `__MSG__` or `data-i18n` key, no Spanish prose left in extension source.
- `smoke_test.mjs` against `www.github.com`: 34/34 checks (PSL ICANN and PRIVATE, badge format capped at 4 characters, Tranco, Umbrella, Majestic, RDAP, Wayback, DNS/geo, HTTPS probe, host-keyed cache and on-disk index, pruning after simulating an event page restart, progress, live, snapshot and no-rank badge, offline mode even with a cached online report and 0 network calls).
- `render_smoke.mjs`: all popup branches (full, progressive, offline mode, all sources failing, apex domain and HTTPS redirect) with no reference errors, clean `https://` links, `target="_blank"` and `rel="noopener noreferrer"`, no domain leakage in offline mode, and the good/review pill for 3xx and 500 probe statuses.
- `privacy_test.mjs`: 9/9 checks (manifest opts out of private windows, no plaintext retry after TLS failure, opaque redirect reported as 3xx, normal HTTPS status and body cancel, API requests reject plaintext and block redirects, RDAP skips HTTP-only registries, network probe failures show a localized message, private senders and private tab events touch neither storage nor badges).
- The popup was reviewed with headless Chrome captures over mock data; it has not been clicked through inside Firefox.

## Package size

The packaged archive is about 33 MB (around 91 MB of JSON inside `extension/data/`) because it bundles the top 1,000,000 domains of Tranco, Cisco Umbrella and Majestic Million. Keeping the full 1M is deliberate: live Tranco already covers that range, so the offline fallback, the badge and the popup rows have the same coverage with or without network.

- Around 3M rows of JSON compress to about 33 MB in the zip.
- Each list is split into a meta stub plus ten 100k-row chunks so no non-binary file exceeds the 5 MB limit enforced by `web-ext lint`.
- Lowering the snapshots to the top 100k would shrink the zip to about 3 MB, but every site ranked between 100k and 1M would lose its offline rank, so 1M is the documented minimum.

Refresh the snapshots with `python scripts/build_offline_data.py --no-cache` when the upstream lists change.

## Known limitations

- The offline snapshots cover the top 1M of each source. For domains outside them, the snapshot rows show `—`; live Tranco covers the same top 1,000,000.
- The probe uses HTTPS only and reports the first response (3xx if a redirect status is hidden). Redirects are not followed and HTTP-only RDAP endpoints are skipped. Sites that block bots or require cookies may respond differently from a normal visit. CyberRank is disabled in private windows.
- Third-party data carries its own licenses (Majestic CC BY 3.0, Tranco citation required). Attributions are shown in Settings.
