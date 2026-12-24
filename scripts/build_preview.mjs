#!/usr/bin/env node
/**
 * Build a static preview of the popup with mock data so the UI can be opened
 * in any browser (or captured with headless Chrome) without loading Firefox.
 *
 * Usage:
 *   node scripts/build_preview.mjs
 *   -> scripts/.cache/preview.html
 */

import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const EXT = path.join(ROOT, "extension");
const OUT = path.join(ROOT, "scripts", ".cache", "preview.html");

const history = [];
for (let i = 29; i >= 0; i--) {
  const date = new Date(Date.UTC(2026, 11, 19 - i));
  const drift = Math.round(Math.sin(i / 3) * 4 + (29 - i) * 0.12);
  history.push({ date: date.toISOString().slice(0, 10), rank: 33 - drift });
}

const missingKeys = process.argv.includes("--missing");
const apexHost = process.argv.includes("--apex");
const offlineOnly = process.argv.includes("--offline");
const progressive = process.argv.includes("--loading");
const scrollable = process.argv.includes("--scrollable");

const mock = {
  host: "www.github.com",
  domain: "github.com",
  generatedAt: "2026-12-20T00:20:00Z",
  offline: {
    meta: { generated: "2026-12-20T00:12:38Z", limit: 100000 },
    ranks: { tranco: 30, umbrella: 1770, majestic: 10 },
  },
  sources: {
    tranco: { ok: true, data: { rank: 30, date: "2026-12-19", delta: 3, days: 29, history } },
    radar: {
      ok: true,
      data: {
        ranked: true,
        rank: null,
        bucket: "2000",
        categories: ["Technology", "Software"],
        topLocations: [
          { code: "US", name: "United States", rank: 2 },
          { code: "IN", name: "India", rank: 5 },
          { code: "DE", name: "Germany", rank: 7 },
        ],
      },
    },
    openPageRank: {
      ok: true,
      data: { found: true, score: 9.12, rank: 41, referringDomains: 412345, asOf: "2026-12-01" },
    },
    crux: {
      ok: true,
      data: {
        found: true,
        lcp: 2100,
        inp: 180,
        cls: 0.04,
        fcp: 1300,
        period: { firstDate: "2026-11-01", lastDate: "2026-11-30" },
      },
    },
    rdap: {
      ok: true,
      data: {
        supported: true,
        registrar: "MarkMonitor Inc.",
        created: "2007-10-09T18:20:50Z",
        expires: "2027-10-09T18:20:50Z",
        updated: null,
        statuses: ["client delete prohibited", "client transfer prohibited", "client update prohibited"],
        nameservers: ["DNS1.P08.NSONE.NET", "DNS2.P08.NSONE.NET"],
      },
    },
    wayback: { ok: true, data: { found: true, first: "20080514210148", last: "20261219010524" } },
    serverGeo: {
      ok: true,
      data: {
        ip: "140.82.112.4",
        country: "United States",
        countryCode: "US",
        city: "San Francisco",
        region: "California",
        isp: "GitHub, Inc.",
        asn: 36459,
      },
    },
  },
  probe: { ok: true, data: { reachable: true, status: 200, statusText: "OK", ms: 225, url: "https://github.com/" } },
  configured: { radar: true, openPageRank: true, crux: true, offlineOnly: false },
  offlineOnly: false,
  fromCache: false,
};

if (missingKeys) {
  // Default experience without API keys: unconfigured sources are hidden.
  mock.configured = { radar: false, openPageRank: false, crux: false, offlineOnly: false };
  mock.sources.radar = { ok: true, data: { missingKey: true } };
  mock.sources.openPageRank = { ok: true, data: { missingKey: true } };
  mock.sources.crux = { ok: true, data: { missingKey: true } };
}

if (offlineOnly) {
  mock.configured = { radar: false, openPageRank: false, crux: false, offlineOnly: true };
  mock.offlineOnly = true;
  mock.sources = {};
  mock.probe = null;
}

if (apexHost) {
  // Visited an apex domain: host equals domain, so the header hides the subtitle.
  mock.host = "github.com";
}

const catalog = JSON.parse(await fs.readFile(path.join(EXT, "_locales", "en", "messages.json"), "utf8"));
let html = await fs.readFile(path.join(EXT, "popup", "popup.html"), "utf8");
// Firefox substitutes __MSG_key__ from _locales; do the same for the static preview.
html = html.replace(/__MSG_([A-Za-z0-9_]+)__/g, (_, key) => (catalog[key] ? catalog[key].message : key));
html = html.replace(
  '<link rel="stylesheet" href="popup.css" />',
  `<link rel="stylesheet" href="../../extension/popup/popup.css" />
    ${
      scrollable
        ? "<!-- Real popup layout, single inner scrollbar. -->"
        : `<style>
      /* Preview only: let the whole popup render without the inner scroll. */
      html, body { max-height: none !important; overflow: visible !important; }
      #app { max-height: none !important; overflow: visible !important; }
      #content { max-height: none !important; overflow: visible !important; }
    </style>`
    }`
);
html = html.replace(
  '<script src="popup.js"></script>',
  `<script>
      const __listeners = [];
      const __report = ${JSON.stringify(mock)};
      const __progressive = ${JSON.stringify(progressive)};
      const __catalog = ${JSON.stringify(catalog)};
      window.browser = {
        i18n: {
          getUILanguage: () => "en",
          getMessage: (key, subs) => {
            const entry = __catalog[key];
            if (!entry) return "";
            let message = entry.message;
            const names = entry.placeholders ? Object.keys(entry.placeholders) : [];
            names.forEach((name, i) => {
              const value = subs && subs[i] !== undefined ? String(subs[i]) : "";
              message = message.replace(new RegExp("\\\\$" + name.toUpperCase() + "\\\\$", "g"), value);
            });
            return message;
          },
        },
        tabs: { query: async () => [{ id: 1, url: "https://github.com/", favIconUrl: "" }] },
        runtime: {
          onMessage: { addListener: (fn) => __listeners.push(fn) },
          sendMessage: async (msg) => {
            if (!__progressive) return { ok: true, report: __report };
            // Simulate progressive arrival: emit partial + some sources, then
            // never resolve sendMessage so the intermediate UI stays on screen.
            const base = { ...__report, sources: { tranco: __report.sources.tranco } };
            const pending = ["serverGeo", "rdap", "wayback", "probe"];
            setTimeout(() => {
              for (const fn of __listeners) fn({ type: "reportProgress", kind: "partial", requestId: msg.requestId, host: msg.host, report: base, pending });
            }, 30);
            return new Promise(() => {});
          },
          openOptionsPage: () => {},
        },
      };
    </script>
    <script src="../../extension/popup/popup.js"></script>`
);

await fs.mkdir(path.dirname(OUT), { recursive: true });
await fs.writeFile(OUT, html, "utf8");
console.log(`Preview written to ${OUT}${offlineOnly ? " (offline-only state)" : missingKeys ? " (no-keys state)" : ""}`);
