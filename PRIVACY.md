# CyberRank Privacy Policy

CyberRank is a Firefox extension by CyberGems that shows public ranking and public data for the website you are visiting. This policy explains what data the extension processes and where it goes.

Contact: hello@cybergems.org

## Data the extension processes

- **Visited domain**: when you open the popup or refresh it, the extension derives the registrable domain from the active tab's URL (for example `example.com`) and uses it to query the public sources listed below.
- **Server address**: the extension resolves the visited host's A record and sends that IP address to an IP geolocation service.
- **Server probe**: the extension sends an HTTP GET request to the visited site itself to show its status code and response time.
- **Settings and API keys**: optional Open PageRank and Chrome UX Report keys that you enter are stored only in this browser profile (`browser.storage.local`). They are never sent anywhere except the matching official API.
- **Local cache**: reports and probes are cached in `browser.storage.local` for 30 and 5 minutes so the popup does not repeat requests. You can clear it from Settings at any time.

## What the extension never collects

- No browsing history is stored or transmitted.
- No page content, form data, passwords, cookies or personal data are read.
- No accounts, analytics, telemetry or crash reporting are used.
- Nothing is sent to CyberGems servers: the project has no backend.

## Third-party services

Data is sent only when you open the popup or press refresh, and only over HTTPS. The extension sends the visited domain (or the resolved server IP) to:

| Service | Purpose | Data sent |
|---|---|---|
| Tranco (tranco-list.eu) | live rank and 30-day trend | visited domain |
| IANA RDAP bootstrap and the registry RDAP server (data.iana.org) | registration data | visited domain |
| Google Public DNS (dns.google) | A record lookup | visited hostname |
| ipwho.is | IP geolocation, ISP and ASN | resolved server IP |
| Wayback Machine CDX (web.archive.org) | first and last capture | visited domain |
| Open PageRank (keywordseverywhere.com) | optional, only with your key | visited domain |
| Chrome UX Report (googleapis.com) | optional, only with your key | visited origin |

The extension also links to third-party sites (the sources, ICANN Lookup, ipinfo.io, PageSpeed Insights and paid traffic tools) in new tabs; those sites are only contacted if you click a link.

## Offline mode

When **Offline mode** is enabled in Settings, the extension makes no outbound network requests and displays only the bundled ranking snapshots. The visited domain is not sent anywhere.

## Data retention

The extension keeps settings, optional keys and the short-lived cache locally in `browser.storage.local` until you clear them (Settings has a clear-cache button) or Firefox removes the extension. The extension itself does not retain data on any server.

## Permissions

- `storage`: saves settings, optional keys and cache locally.
- `tabs`: reads the active tab URL to show the badge and the popup report.
- `clipboardWrite`: lets the copy button write the plain-text report to the clipboard.
- `<all_urls>`: allows the HTTP probe against the visited site and requests to the public APIs.
- `browsingActivity`: declares the processing of the visited domain described above.

## Changes and contact

Updates to this policy will be published in this repository. Questions can be sent to hello@cybergems.org.

Last updated: 2026-12-24.
