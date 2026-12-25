# CyberRank Privacy Policy

CyberRank is a Firefox extension by CyberGems that shows public ranking and public data for the website you are visiting. This policy explains what data the extension processes and where it goes.

Contact: hello@cybergems.org

## Data the extension processes

- **Visited domain**: when you open the popup or refresh it, the extension derives the registrable domain from the active tab's URL (for example `example.com`) and uses it to query the public sources listed below.
- **Server address**: the extension resolves the visited host's A record and sends that IP address to an IP geolocation service.
- **Server probe**: the extension sends an HTTPS GET request to the visited site itself to show the first response status and response time. Redirects are not followed; it never falls back to HTTP.
- **Settings**: the offline mode preference is stored only in this browser profile (`browser.storage.local`) and is never transmitted.
- **Local cache**: reports and probes are cached in `browser.storage.local` for 30 and 5 minutes so the popup does not repeat requests. You can clear it from Settings at any time.

## What the extension never collects

- No browsing history is stored or transmitted.
- No page content, form data, passwords, cookies or personal data are read.
- No accounts, analytics, telemetry or crash reporting are used.
- Nothing is sent to CyberGems servers: the project has no backend.

## Third-party services

Data is sent only when you open the popup or press refresh, and only over HTTPS. API redirects are not followed, and RDAP registries without an HTTPS endpoint are skipped. The extension sends the visited domain (or the resolved server IP) to:

- Tranco (tranco-list.eu): live rank and 30-day trend. Data sent: visited domain.
- IANA RDAP bootstrap and the registry RDAP server (data.iana.org): registration data. Data sent: visited domain.
- Google Public DNS (dns.google): A record lookup. Data sent: visited hostname.
- ipwho.is: IP geolocation, ISP and ASN. Data sent: resolved server IP.
- Wayback Machine CDX (web.archive.org): first and last capture. Data sent: visited domain.

The extension also links to third-party sites (the sources, ICANN Lookup and ipinfo.io) in new tabs; those sites are only contacted if you click a link.

## Offline mode

When **Offline mode** is enabled in Settings, the extension makes no outbound network requests and displays only the bundled ranking snapshots. The visited domain is not sent anywhere.

## Private browsing

CyberRank is disabled in private windows and does not process or cache private browsing data.

## Data retention

The extension keeps the offline mode setting and the short-lived cache locally in `browser.storage.local` until you clear them (Settings has a clear-cache button) or Firefox removes the extension. The extension itself does not retain data on any server.

## Permissions

- `storage`: saves the offline mode setting and the cache locally.
- `clipboardWrite`: lets the copy button write the plain-text report to the clipboard.
- `<all_urls>`: allows the HTTPS probe against the visited site, requests to the public APIs and reading the active tab URL for the badge and the popup report.
- `browsingActivity`: declares the processing of the visited domain described above.

## Changes and contact

Updates to this policy will be published in this repository. Questions can be sent to hello@cybergems.org.

Last updated: 2026-12-24.
