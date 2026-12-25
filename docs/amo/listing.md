# CyberRank: AMO listing copy (English)

Copy-paste reference for the addons.mozilla.org submission form.

## Name

CyberRank

## Summary (short description)

See how popular any website is and inspect its public data: domain registration, history, server location and site status.

## Description (long)

CyberRank shows the public ranking and public data of the website in your active tab, without accounts, telemetry or a CyberGems backend.

Open the popup (toolbar button or `Alt+Shift+R`) to see:

- **Live Tranco rank and 30-day trend**, with a sparkline and the position change.
- **Offline ranking snapshots** of Cisco Umbrella and Majestic Million, covering the top 1,000,000 domains each.
- **Registration data** via RDAP: registrar, creation and expiration dates, status and nameservers.
- **Wayback Machine** first and last capture.
- **DNS, IP, provider, ASN and location** for the visited host.
- **HTTPS status and latency** from a probe made by the extension (first response only; redirects are not followed).

The toolbar badge shows the compact rank of the active tab using the cached live result or the bundled snapshot. The popup renders progressively, has a copy-report button and links each row to its source so you can cross-check the data.

**Offline mode** in Settings disables every outbound network request and shows only the bundled snapshots. The interface is available in English, Spanish, German, French, Italian and Brazilian Portuguese.

Privacy: the visited domain is sent only to these public sources when you open the popup or refresh it. No API keys, accounts or telemetry are involved. The extension is disabled in private windows. See the privacy policy for the full list of endpoints and data.

Source code and license: GPL-3.0, repository at https://github.com/CyberGems/CyberRank.

## Category

- Primary: Search Tools
- Secondary: Web Development

## Tags (suggested)

ranking, tranco, website analysis, domain data, alexa alternative, seo

## License

GNU General Public License v3.0 (GPL-3.0)

## Links

- Homepage: https://github.com/CyberGems/CyberRank
- Support email: hello@cybergems.org
- Support site: https://github.com/CyberGems/CyberRank/issues
- Privacy policy: https://github.com/CyberGems/CyberRank/blob/main/PRIVACY.md
- Reviewer notes: https://github.com/CyberGems/CyberRank/blob/main/docs/amo-reviewer-notes.md

## Release notes 1.0.0

First public release.

- Popup with Tranco live rank and 30-day trend, Cisco Umbrella, Majestic Million, RDAP, Wayback Machine, DNS/IP geolocation, and HTTPS status and latency.
- Toolbar badge with the compact rank for the active tab.
- Offline mode and bundled top-1,000,000 snapshots of Tranco, Cisco Umbrella and Majestic Million.
- Copy report, sparkline, progressive rendering and source links.
- Six interface languages: English, Spanish, German, French, Italian and Brazilian Portuguese.
