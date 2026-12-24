# AMO reviewer notes: CyberRank 1.0.0

This file summarizes what the extension does, why it requests each permission and which network requests it makes. It is intended for the addons.mozilla.org review and can be pasted into the reviewer notes field.

## Summary

CyberRank shows the public ranking and public data for the website in the active tab. When the user opens the popup or presses Refresh, the background event page queries several public services (ranking lists, RDAP, DNS, IP geolocation, Wayback Machine, and optionally Open PageRank or Chrome UX Report if the user provides a key) and displays the result. The toolbar badge uses a bundled offline snapshot and the cached live rank, and performs no network requests.

There is no content script, no remote code, no analytics, no telemetry and no backend. All source files are plain JavaScript, HTML, CSS and JSON in the package; no bundler or minifier is involved.

## Permissions

- `<all_urls>` (host permission): needed to fetch the public APIs from the background script (MV3 requires host permissions for cross-origin requests), to run the HTTP GET probe against the visited host (`https://<host>/` and `http://<host>/`), and to read the active tab URL for the popup and the badge (host permissions grant tab URL access without the `tabs` permission). No page content is read and no script is injected.
- `storage`: stores the optional API keys, the offline mode setting and the short-lived report and probe cache locally.
- `clipboardWrite`: the header button copies the plain-text report to the clipboard.
- `browsingActivity` (data collection permission): the visited site's registrable domain is sent to the public APIs listed below when the user opens the popup or presses Refresh. Nothing is sent automatically in the background.

## Network requests

All requests originate from the background event page, use HTTPS, and happen only when the popup is opened or refreshed, except where noted.

| Endpoint | Purpose | Data sent |
|---|---|---|
| `tranco-list.eu/api/ranks/domain/<domain>` | live rank and 30-day history | visited domain |
| `data.iana.org/rdap/dns.json` and the registry RDAP endpoint | registration data | visited domain |
| `dns.google/resolve` | A record lookup | visited hostname |
| `ipwho.is/<ip>` | geolocation, ISP and ASN | resolved server IP |
| `web.archive.org/cdx/search/cdx` | first and last capture | visited domain |
| `openpagerank.keywordseverywhere.com/v1/domains/bulk` | optional score, only if the user saved a key | visited domain |
| `chromeuxreport.googleapis.com/v1/records:queryRecord` | optional Core Web Vitals, only if the user saved a key | visited origin |
| `https://<host>/` and `http://<host>/` | HTTP status and latency probe | normal GET request to the visited site |

In **Offline mode** (Settings > Offline mode) the extension makes no outbound network requests at all and shows only the bundled ranking snapshots. The toolbar badge never makes network requests: it reads the local snapshot and the cached live rank.

## Privacy

The privacy policy is in `PRIVACY.md` (English) and `PRIVACY.es.md` (Spanish). Optional API keys are stored only in `browser.storage.local` and are sent only to the matching official endpoint.

## How to test

1. Load the extension temporarily from `extension/manifest.json` (or install the signed build).
2. Visit a website such as `https://www.github.com` and open the popup from the toolbar icon or with `Alt+Shift+R`.
3. Check that the ranking sections fill progressively, that the footer links work and that the badge shows a rank.
4. Open Settings from the gear icon, enable Offline mode, reopen the popup and confirm that only snapshot rows are shown and no network requests are made (the browser network monitor shows none).
5. Optionally enter an Open PageRank or Chrome UX Report key in Settings and reopen the popup on a site to see those optional sections.
6. Use the copy button in the popup header to copy the plain-text report.

## Known limitations

- The bundled snapshots cover the top 1,000,000 domains of Tranco, Cisco Umbrella and Majestic Million; domains outside them show `—` in snapshot rows.
- Open PageRank and Chrome UX Report require the user's own free API keys.
- The HTTP probe and other requests go out from the browser, so sites that block bots or require cookies may respond differently from a normal visit.
- Desktop Firefox 140+ is the validated target. Firefox for Android is not tested.
