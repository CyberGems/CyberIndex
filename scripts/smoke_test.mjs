#!/usr/bin/env node
/**
 * Smoke test for the CyberRank background script.
 *
 * Loads extension/background.js inside a Node VM with a minimal `browser`
 * stub (in-memory storage, local file fetch for moz-extension:// URLs) and
 * runs a real getReport request against the live free endpoints.
 *
 * Usage:
 *   node scripts/smoke_test.mjs [host]
 */

import fs from "node:fs/promises";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";
import { makeI18n } from "./i18n-stub.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const EXT = path.join(ROOT, "extension");
const host = process.argv[2] || "www.github.com";

const store = new Map();
const badgeState = new Map();
const progressMessages = [];
let messageListener = null;
let networkCalls = 0;

const browser = {
  i18n: makeI18n("en"),
  storage: {
    local: {
      async get(key) {
        if (key === null) return Object.fromEntries(store);
        if (typeof key === "string") return store.has(key) ? { [key]: store.get(key) } : {};
        if (Array.isArray(key)) return Object.fromEntries(key.filter((k) => store.has(k)).map((k) => [k, store.get(k)]));
        return {};
      },
      async set(obj) {
        for (const [k, v] of Object.entries(obj)) store.set(k, JSON.parse(JSON.stringify(v)));
      },
      async remove(keys) {
        for (const k of [].concat(keys)) store.delete(k);
      },
    },
    onChanged: { addListener() {} },
  },
  action: {
    async setBadgeText({ tabId, text }) {
      badgeState.set(`text:${tabId}`, text);
    },
    async setTitle({ tabId, title }) {
      badgeState.set(`title:${tabId}`, title);
    },
    async setBadgeBackgroundColor() {},
    async setBadgeTextColor() {},
  },
  tabs: {
    onUpdated: { addListener() {} },
    onActivated: { addListener() {} },
    async get() {
      return {};
    },
    async query() {
      return [];
    },
  },
  runtime: {
    getURL: (p) => `moz-extension://test/${p}`,
    onInstalled: { addListener() {} },
    async sendMessage(msg) {
      progressMessages.push(msg);
    },
    onMessage: {
      addListener(fn) {
        messageListener = fn;
      },
    },
  },
};

async function localFetch(url, options) {
  if (String(url).startsWith("moz-extension://test/")) {
    const rel = String(url).slice("moz-extension://test/".length);
    const text = await fs.readFile(path.join(EXT, rel), "utf8");
    return {
      ok: true,
      status: 200,
      json: async () => JSON.parse(text),
      text: async () => text,
    };
  }
  networkCalls += 1;
  return globalThis.fetch(url, options);
}

const context = vm.createContext({
  browser,
  fetch: localFetch,
  URL,
  AbortController,
  setTimeout,
  clearTimeout,
  performance,
  console,
});

const source = await fs.readFile(path.join(EXT, "background.js"), "utf8");
vm.runInContext(source, context, { filename: "background.js" });

function send(message) {
  return new Promise((resolve, reject) => {
    if (!messageListener) return reject(new Error("background.js did not register onMessage"));
    const timer = setTimeout(() => reject(new Error("timed out waiting for sendResponse")), 60000);
    const keepAlive = messageListener(message, {}, (response) => {
      clearTimeout(timer);
      resolve(response);
    });
    if (keepAlive !== true) reject(new Error("onMessage did not return true"));
  });
}

const checks = [];
function check(name, condition, detail = "") {
  checks.push({ name, ok: Boolean(condition), detail });
  console.log(`${condition ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
}

// --- PSL / registrable domain checks --------------------------------------
const pslCases = [
  ["www.github.com", "github.com"],
  ["blog.example.co.uk", "example.co.uk"],
  ["a.b.ck", "a.b.ck"],
  ["www.ck", "www.ck"],
  ["news.bbc.co.uk", "bbc.co.uk"],
];
for (const [input, expected] of pslCases) {
  const actual = await vm.runInContext(`registrableDomain(${JSON.stringify(input)})`, context);
  check(`PSL ${input} -> ${expected}`, actual === expected, `got ${actual}`);
}
for (const priv of ["viaje-maria.blogspot.com", "mi-bloque.github.io"]) {
  const actual = await vm.runInContext(`registrableDomain(${JSON.stringify(priv)})`, context);
  check(`PSL PRIVATE ${priv} kept`, actual === priv, `got ${actual}`);
}

// --- compactRank boundary cases ---------------------------------------------
const compactChecks = await vm.runInContext(`(() => {
  const exact = [[null, ""], [999, "999"], [1005, "1.0k"], [9949, "9.9k"], [9994, "10k"], [10000, "10k"], [999999, "1M"], [1000000, "1M"]];
  const exactOk = exact.every(([input, want]) => compactRank(input) === want);
  let tooWide = 0;
  for (let r = 1; r <= 1000000; r += 7) if (String(compactRank(r)).length > 4) tooWide++;
  for (const r of [9993, 9994, 9995, 9999, 994999, 995000, 999499, 999500, 999999]) if (String(compactRank(r)).length > 4) tooWide++;
  return { exactOk, tooWide };
})()`, context);
check("compactRank exact cases", compactChecks.exactOk);
check("compactRank never exceeds 4 chars", compactChecks.tooWide === 0, `tooWide=${compactChecks.tooWide}`);

// --- Live report ----------------------------------------------------------
console.log(`\nRequesting report for ${host} ...`);
const started = Date.now();
const response = await send({ type: "getReport", host, force: true });
const elapsed = Date.now() - started;
check("getReport ok", response && response.ok, response && response.error);
if (!response || !response.ok) process.exit(1);

const report = response.report;
console.log(JSON.stringify(report, null, 2));
console.log(`\nReport built in ${elapsed} ms`);

const expectedDomain = await vm.runInContext(`registrableDomain(${JSON.stringify(host)})`, context);
check("domain resolved", report.domain === expectedDomain, report.domain);
check("configured flags", report.configured && report.configured.openPageRank === false && report.configured.crux === false && report.configured.offlineOnly === false, JSON.stringify(report.configured));
check("offline Tranco rank", report.offline.ranks.tranco > 0, String(report.offline.ranks.tranco));
check("offline Umbrella rank", report.offline.ranks.umbrella > 0, String(report.offline.ranks.umbrella));
check("offline Majestic rank", report.offline.ranks.majestic > 0, String(report.offline.ranks.majestic));
check("Tranco live", report.sources.tranco.ok && report.sources.tranco.data.rank > 0, JSON.stringify(report.sources.tranco.ok ? { rank: report.sources.tranco.data.rank, delta: report.sources.tranco.data.delta, points: report.sources.tranco.data.history.length } : report.sources.tranco));
check("Open PageRank not queried without key", report.sources.openPageRank === undefined);
check("CrUX not queried without key", report.sources.crux === undefined);
check("RDAP", report.sources.rdap.ok && Boolean(report.sources.rdap.data.registrar || report.sources.rdap.data.created), report.sources.rdap.ok ? `${report.sources.rdap.data.registrar || "?"} / ${report.sources.rdap.data.created || "?"}` : report.sources.rdap.error);
check("Wayback", report.sources.wayback.ok && report.sources.wayback.data.found, report.sources.wayback.ok ? `${report.sources.wayback.data.first}..${report.sources.wayback.data.last}` : report.sources.wayback.error);
check("DNS + geo", report.sources.serverGeo.ok && Boolean(report.sources.serverGeo.data.ip), report.sources.serverGeo.ok ? `${report.sources.serverGeo.data.ip} ${report.sources.serverGeo.data.isp || ""}` : report.sources.serverGeo.error);
check("HTTP probe", report.probe.ok && report.probe.data.reachable, report.probe.ok ? `HTTP ${report.probe.data.status} in ${report.probe.data.ms} ms` : report.probe.error);

// --- Progressive notifications ---------------------------------------------
const partialMsg = progressMessages.find((m) => m.type === "reportProgress" && m.kind === "partial");
const sourceMsg = progressMessages.find((m) => m.type === "reportProgress" && m.kind === "source");
check("progress emits offline partial first", Boolean(partialMsg) && (!sourceMsg || progressMessages.indexOf(partialMsg) < progressMessages.indexOf(sourceMsg)) && partialMsg.report.offline.ranks.tranco > 0);
check("progress emits per-source results", Boolean(sourceMsg && sourceMsg.source), sourceMsg ? sourceMsg.source : "none");

// --- Cache behaviour ------------------------------------------------------
const second = await send({ type: "getReport", host, force: false });
check("second call served from cache", second.ok && second.report.fromCache === true);
check("report cached by host", store.has(`cache:report:${host}`));
check("live rank cached for badge", store.has(`cache:liverank:${expectedDomain}`));
check("cache index persisted in storage", store.has("cache:index") && Boolean(store.get("cache:index")[`cache:report:${host}`]));

// Badge should prefer the cached live rank, with no new network call.
await vm.runInContext(
  `updateBadgeForTab(7, ${JSON.stringify(`https://${host}/`)})`,
  context
);
check("badge uses live rank", badgeState.get("title:7")?.includes("(live)"), badgeState.get("title:7"));

// --- Offline-only mode ----------------------------------------------------
store.set("settings", { openPageRankKey: "", cruxKey: "", offlineOnly: true });
// Seed a stale ONLINE cached report to make sure the cache path cannot leak it.
store.set(`cache:report:${host}`, { savedAt: Date.now(), value: report });
const beforeOffline = networkCalls;
const offline = await send({ type: "getReport", host, force: false });
check("offline-only flag", offline.ok && offline.report.offlineOnly === true);
check("offline-only makes no external calls", Object.keys(offline.report.sources || {}).length === 0 && offline.report.probe === null && networkCalls === beforeOffline, `network calls=${networkCalls - beforeOffline}`);
check("offline-only keeps offline ranks", offline.report.offline.ranks.tranco > 0);
await vm.runInContext(
  `updateBadgeForTab(8, ${JSON.stringify(`https://${host}/`)})`,
  context
);
check("badge uses snapshot in offline-only mode", badgeState.get("title:8")?.includes("(snapshot)"), badgeState.get("title:8"));

// A domain outside the bundled snapshot must fall back to the snapshot limit
// in the tooltip, not to a generic placeholder.
await vm.runInContext(
  `updateBadgeForTab(9, "https://zz-unranked-smoke-424242.example/")`,
  context
);
check("badge outside snapshot shows the limit", badgeState.get("title:9")?.includes("100k"), badgeState.get("title:9"));
store.set("settings", { openPageRankKey: "", cruxKey: "", offlineOnly: false });

// --- Pruning survives a simulated event page restart ----------------------
// Fill the cache well beyond MAX_CACHE_ENTRIES, then evaluate background.js in a
// fresh VM context sharing the same store: this simulates Firefox unloading and
// reloading the MV3 event page with in-memory counters reset.
for (let i = 0; i < 85; i++) {
  await vm.runInContext(`setCached("cache:prune-test:${i}", { index: ${i} })`, context);
}
const context2 = vm.createContext({
  browser,
  fetch: localFetch,
  URL,
  AbortController,
  setTimeout,
  clearTimeout,
  performance,
  console,
});
vm.runInContext(source, context2, { filename: "background-restarted.js" });
await vm.runInContext(`setCached("cache:prune-new", { ok: true })`, context2);
const idxAfter = store.get("cache:index");
check("prune works after event page restart and caps entries", Object.keys(idxAfter).length === 80, `entries=${Object.keys(idxAfter).length}`);

const clearRes = await send({ type: "clearCache" });
check("clearCache removes index too", clearRes.ok && !store.has("cache:index"));

const failed = checks.filter((c) => !c.ok);
console.log(`\n${checks.length - failed.length}/${checks.length} checks passed`);

// --- Invalid optional keys should surface as per-source errors ------------
if (process.env.FAKE_KEYS === "1") {
  store.set("settings", { openPageRankKey: "fake-key", cruxKey: "fake-key", offlineOnly: false });
  const bad = await send({ type: "getReport", host, force: true });
  const s = bad.report.sources;
  const badChecks = [
    ["Open PageRank invalid key handled", s.openPageRank.ok === false, s.openPageRank.error],
    ["CrUX invalid key handled", s.crux.ok === false, s.crux.error],
  ];
  console.log("\nInvalid-key checks:");
  for (const [name, ok, detail] of badChecks) {
    console.log(`${ok ? "PASS" : "FAIL"}  ${name}  (${detail})`);
    if (!ok) failed.push({ name });
  }
}

process.exit(failed.length ? 1 : 0);
