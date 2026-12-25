# AMO reviewer notes: CyberRank 1.0.0

CyberRank shows the public ranking and public data of the website in the active tab. On popup open or Refresh, the background event page queries public services (Tranco, RDAP, DNS, IP geolocation, Wayback Machine) and shows them alongside bundled ranking snapshots. The toolbar badge uses only the local snapshot and cached live rank, with no network requests. No content script, remote code, analytics, telemetry or backend; plain JS/HTML/CSS/JSON, no bundler or minifier.

## Permissions
- <all_urls>: fetch public APIs from the background (MV3 requires host permissions for cross-origin requests), run an HTTPS GET probe on the visited host (https://<host>/), and read the active tab URL for the popup and badge. No page content is read, no script injected.
- storage: offline-mode setting and short-lived report/probe cache.
- clipboardWrite: copy button for the plain-text report.
- browsingActivity: registrable domain sent to the APIs below only when the popup is opened or refreshed, never in the background.

## Network requests (HTTPS, background only, on popup open/Refresh)
- tranco-list.eu/api/ranks/domain/<domain>: live rank and 30-day history; visited domain.
- data.iana.org/rdap/dns.json + registry RDAP endpoint: registration data; visited domain.
- dns.google/resolve: A record; visited hostname.
- ipwho.is/<ip>: geolocation, ISP, ASN; resolved server IP.
- web.archive.org/cdx/search/cdx: first/last capture; visited domain.
- https://<host>/: first response status and latency; HTTPS GET only, no redirects or HTTP fallback.

API redirects are blocked; RDAP registries without HTTPS endpoints are skipped. Private windows are disabled through the manifest (incognito: not_allowed).

In Offline mode (Settings) the extension makes zero outbound requests and shows only bundled snapshots. Privacy policy: PRIVACY.md (EN) and PRIVACY.es.md (ES).

## How to test
1. Load extension/manifest.json or the signed build; visit https://www.github.com and open the popup (Alt+Shift+R).
2. Check progressive sections, footer links and the rank badge.
3. In Settings enable Offline mode, reopen the popup and confirm snapshot rows only and no network requests.
4. Confirm CyberRank cannot be enabled in private windows. Use the copy button in a regular window.

## Known limitations
- Bundled snapshots cover the top 1,000,000 domains of Tranco, Cisco Umbrella and Majestic Million; others show a dash.
- Requests come from the browser, so sites that block bots may respond differently.
- Validated on desktop Firefox 140+; Firefox for Android is not tested.
