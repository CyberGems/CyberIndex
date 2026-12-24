# CyberRank

[Español](README.es.md)

A Firefox extension from the [CyberGems](https://cybergems.org) suite that shows the public ranking and data for the site you visit. It was built as a replacement for **Blexb - Alexa Rank Alternative**, whose last release was in February 2023 and whose backend (`blexb.com`) no longer exists.

It uses every free source that could be integrated without registration, plus two optional ones that only need a free API key. The interface is available in English, Spanish, German, French, Italian and Portuguese (Brazil), and follows the browser language automatically with English as the fallback.

![Popup with all sources](docs/popup-full.png)

## What it shows

| Section | Source | Access | License / note |
|---|---|---|---|
| Exact rank and 30-day trend | [Tranco](https://tranco-list.eu/) | Free, no key. API 1 request/second | Research list; cite the NDSS 2019 paper |
| Ranking (snapshot) | [Cisco Umbrella](https://umbrella-static.s3-us-west-1.amazonaws.com/index.html) | Bundled in the extension (top 1M) | Free DNS-based list |
| Ranking (snapshot) | [Majestic Million](https://majestic.com/reports/majestic-million) | Bundled in the extension (top 1M) | CC BY 3.0 |
| 0-10 score, rank, referring domains | [Open PageRank](https://keywordseverywhere.com/openpagerank) | Optional free key (30,000 domains/month) | Common Crawl graph |
| Real Core Web Vitals (LCP, INP, CLS) | [Chrome UX Report API](https://developer.chrome.com/docs/crux/api) | Optional free Google Cloud key | CC BY 4.0 |
| Registrar, creation, expiration, nameservers | RDAP via [IANA bootstrap](https://data.iana.org/rdap/dns.json) | Free, no key | Varies by TLD |
| First and last capture | [Wayback Machine CDX](https://web.archive.org/cdx/) | Free, no key | |
| IP, provider, ASN and location | [Google DNS](https://dns.google/) + [ipwho.is](https://ipwho.is/) | Free, no key | |
| HTTP status and latency | Own probe from the background script | Free, no key | May fail if the site blocks requests |

The **toolbar badge** shows the rank (`30`, `1.2k`, `120k`) and updates when you switch tabs. It uses the live Tranco result if cached and the offline snapshot otherwise; the tooltip indicates which one (`(live)` or `(snapshot)`).

Sources that require a key (Open PageRank and CrUX) and the paid-services block **stay hidden** until you configure at least one key. A discreet button in the footer opens Settings to enable them. Settings also includes an **offline mode** that disables all outbound network traffic and shows only the offline snapshot.

Every source row has a `↗` link to open it in a new tab and cross-check the data (Tranco API, official Umbrella and Majestic pages, Open PageRank, the IP on ipinfo.io, the registration on ICANN Lookup, the Wayback calendar and the origin on PageSpeed Insights). In offline mode the links point to each service's general homepage and never carry the domain in the URL.

The hero chart shows the **start and end dates** below the axis, a baseline and the position range for the period (`best #… · worst #…`).

The popup has **a single vertical scrollbar** (the styled inner one on `#content`) and **no horizontal scrollbar**: `html`, `body` and `#app` use `overflow: hidden` and a 540 px max height so Firefox does not add its own document scrollbar. The header, footer and optional-sources button stay fixed.

What it **does not** include: bounce rate, visits, visitor countries, traffic sources, keywords and similar sites. Those are commercial datasets from Similarweb, Semrush, Ahrefs or DataForSEO and have no free public equivalent. The popup explains this and links to those tools.

![Popup without optional keys](docs/popup-no-keys.png)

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

## Optional API keys

Enter them in **Settings** (the gear in the popup or the optional-sources button in the footer; it opens in its own tab) and they are stored only in `browser.storage.local`. They are sent only to each service's official endpoint. Changing any setting clears the cache automatically.

The `Alt+Shift+R` shortcut opens the popup (change it in `about:addons` → gear icon → «Manage Extension Shortcuts»). The copy button in the header writes a plain-text summary to the clipboard. Settings also includes the source attributions and licenses and the **offline mode** switch.

- **Open PageRank**: free key from Keywords Everywhere. [Create a key](https://keywordseverywhere.com/account/openpagerank)
- **CrUX**: enable the Chrome UX Report API in Google Cloud and create an API key. [Documentation](https://developer.chrome.com/docs/crux/api)

Keys cannot be bundled inside the extension: anyone could extract them from the package. That is why they are optional and entered by the user.

## Privacy

CyberRank sends the visited site's registrable domain (and the resolved server IP to ipwho.is) only to the public sources listed above, and only when you open the popup or refresh it. It does not store browsing history, read page content, or use analytics, telemetry or accounts. Optional keys stay in `browser.storage.local` and go only to the matching API. Offline mode disables every outbound request. The full policy is in [PRIVACY.md](PRIVACY.md) ([Español](PRIVACY.es.md)).

## Localization

All user-facing strings live in `extension/_locales/<lang>/messages.json` and are loaded through `browser.i18n`, with `__MSG_*__` in `manifest.json` and `data-i18n` attributes in the HTML pages (Firefox does not substitute `__MSG_*__` in the Settings page, so `applyLocale()` applies them in JS). Firefox picks the locale matching the browser language; `default_locale` is `en`, used when the browser language is not among the six shipped catalogs (`en`, `es`, `de`, `fr`, `it`, `pt_BR`). Numbers and dates follow `browser.i18n.getUILanguage()`.

The six catalogs are generated from a single registry in `scripts/build_locales.py`, which enforces identical keys and placeholders. Run `node scripts/check-i18n.mjs` as a guard before committing.

## Project layout

```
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
  build_preview.mjs      Generates a static headless preview of the popup
  capture_previews.mjs   Captures and crops the README screenshots at natural height
dist/
  cyberrank-1.0.0.zip   Package ready to load in Firefox
docs/
  popup-full.png, popup-no-keys.png, popup-offline.png, popup-loading.png
  popup-scrollable.png
  amo-reviewer-notes.md  Reviewer notes for the addons.mozilla.org submission
  amo/screenshot-1.png   Real Firefox capture of the popup for the AMO listing
  amo/listing.md, amo/listing.es.md  AMO listing copy in English and Spanish
```

### How it works

1. The popup gets the active tab's URL and sends `getReport` to the background script.
2. The background reduces the host to its registrable domain with the Public Suffix List (`blog.example.co.uk → example.co.uk`), including the **PRIVATE** section so blogs on platforms like Blogspot or GitHub Pages are not confused with the platform itself. CrUX and DNS query the visited host with retries on `www` and the apex.
3. **Progressive render**: the background immediately emits a `partial` message with the offline data and the popup paints it right away. Each network source is queried in parallel and sent with its own `kind: "source"` message as soon as it resolves; each row shows `Consulting…` only while waiting for its source. The final report arrives with `sendResponse`. Every message carries a `requestId` to discard stale loads.
4. Source timeouts are 6 to 12 s and the three DNS queries run in parallel, so no slow source blocks the others.
5. Sources that need a key and do not have one **are not queried** (no `missingKey` requests go out). A failure in one source does not affect the others. The footer counter only sums sources with real data already displayed.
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

# Also test invalid keys to verify error handling
FAKE_KEYS=1 node scripts/smoke_test.mjs www.github.com

# Popup render test (all branches and links, no network)
node scripts/render_smoke.mjs

# Lint and package
npx web-ext lint --source-dir extension
npx web-ext build --source-dir extension --artifacts-dir dist --filename cyberrank-1.0.0.zip --overwrite-dest

# Static popup preview without opening Firefox -> scripts/.cache/preview.html
node scripts/build_preview.mjs
node scripts/build_preview.mjs --missing
node scripts/build_preview.mjs --offline
node scripts/build_preview.mjs --loading
node scripts/build_preview.mjs --scrollable   # real layout, inner scrollbar

# Regenerate the README captures cropped to each popup's natural height
node scripts/capture_previews.mjs
```

Verification status during development:

- `web-ext lint`: 0 errors, 0 warnings, 0 notices.
- `check-i18n.mjs`: all 142 keys x 6 languages aligned, placeholders match, no missing `__MSG__` or `data-i18n` key, no Spanish prose left in extension source.
- `smoke_test.mjs` against `www.github.com`: 36/36 checks (PSL ICANN and PRIVATE, badge format capped at 4 characters, Tranco, Umbrella, Majestic, RDAP, Wayback, DNS/geo, HTTP probe, host-keyed cache and on-disk index, pruning after simulating an event page restart, progress, live, snapshot and no-rank badge, offline mode even with a cached online report and 0 network calls) plus 2/2 with invalid keys.
- `render_smoke.mjs`: all popup branches (with keys, without keys, progressive, offline mode, all sources failing and apex domain) with no reference errors, clean `https://` links, `target="_blank"` and `rel="noopener noreferrer"`, and no domain leakage in offline mode.
- Sources with keys (Open PageRank, CrUX) have not been tested with valid keys because none were available. Their parsing follows the official documentation and the invalid-key case is tested.
- The popup was reviewed with headless Chrome captures over mock data; it has not been clicked through inside Firefox.

## Package size

The packaged archive is about 33 MB (around 91 MB of JSON inside `extension/data/`) because it bundles the top 1,000,000 domains of Tranco, Cisco Umbrella and Majestic Million. Keeping the full 1M is deliberate: live Tranco already covers that range, so the offline fallback, the badge and the popup rows have the same coverage with or without network.

- Around 3M rows of JSON compress to about 33 MB in the zip.
- Each list is split into a meta stub plus ten 100k-row chunks so no non-binary file exceeds the 5 MB limit enforced by `web-ext lint`.
- Lowering the snapshots to the top 100k would shrink the zip to about 3 MB, but every site ranked between 100k and 1M would lose its offline rank, so 1M is the documented minimum.

Refresh the snapshots with `python scripts/build_offline_data.py --no-cache` when the upstream lists change.

## Known limitations

- The offline snapshots cover the top 1M of each source. For domains outside them, the snapshot rows show `—`; live Tranco covers the same top 1,000,000.
- The CrUX popularity bucket (top 1k, 10k, 100k…) is only available in BigQuery, not in its API. The extension therefore shows only Core Web Vitals.
- The HTTP probe and other requests go out from the browser: sites that block bots or require cookies may respond differently from a normal visit.
- Third-party data carries its own licenses (Majestic CC BY 3.0, CrUX CC BY 4.0, Tranco citation required). Attributions are shown in Settings.
