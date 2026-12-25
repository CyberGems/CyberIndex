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
for (let i = 38; i >= 0; i--) {
  const date = new Date(Date.UTC(2026, 11, 24 - i));
  const drift = Math.round(Math.sin(i / 4) * 2 + (38 - i) * 0.08);
  history.push({ date: date.toISOString().slice(0, 10), rank: 34 - drift });
}

const apexHost = process.argv.includes("--apex");
const offlineOnly = process.argv.includes("--offline");
const progressive = process.argv.includes("--loading");
const scrollable = process.argv.includes("--scrollable");

const mock = {
  host: "www.github.com",
  domain: "github.com",
  generatedAt: "2026-12-24T23:51:55Z",
  offline: {
    meta: { generated: "2026-12-24T12:26:10Z", limit: 1000000 },
    ranks: { tranco: 31, umbrella: 1716, majestic: 10 },
  },
  sources: {
    tranco: { ok: true, data: { rank: 31, date: "2026-12-24", delta: 3, days: 38, history } },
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
  configured: { offlineOnly: false },
  offlineOnly: false,
  fromCache: false,
};

if (offlineOnly) {
  mock.configured = { offlineOnly: true };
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
            for (const [name, def] of Object.entries(entry.placeholders || {})) {
              let content = def.content || "";
              for (let i = 0; i < (subs ? subs.length : 0); i++) {
                content = content.split("$" + (i + 1)).join(subs[i] === undefined ? "" : String(subs[i]));
              }
              message = message.split("$" + name.toUpperCase() + "$").join(content);
            }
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
console.log(`Preview written to ${OUT}${offlineOnly ? " (offline-only state)" : ""}`);
