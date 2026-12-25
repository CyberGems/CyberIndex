#!/usr/bin/env node
/**
 * Render smoke test for the popup.
 *
 * Evaluates the real extension/popup/popup.js in a Node VM with a minimal DOM
 * stub and exercises every rendering branch (full, progressive partials,
 * offline-only, all-sources-failing, apex host, HTTPS redirect).
 * Catches ReferenceErrors and broken markup that node --check cannot see.
 *
 * Usage:
 *   node scripts/render_smoke.mjs
 */

import fs from "node:fs/promises";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";
import { makeI18n } from "./i18n-stub.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const POPUP_DIR = path.join(ROOT, "extension", "popup");

function makeElement() {
  const listeners = {};
  return {
    textContent: "",
    hidden: false,
    title: "",
    disabled: false,
    scrollTop: 0,
    style: {},
    classList: { add() {}, remove() {}, toggle() {} },
    setAttribute() {},
    addEventListener(type, fn) {
      (listeners[type] ||= []).push(fn);
    },
    appendChild() {},
    replaceChildren() {},
  };
}

const elements = new Map();
const history = [];
for (let i = 29; i >= 0; i--) {
  const date = new Date(Date.UTC(2026, 11, 19 - i));
  history.push({ date: date.toISOString().slice(0, 10), rank: 33 - i });
}

const fullReport = {
  host: "www.github.com",
  domain: "github.com",
  generatedAt: new Date().toISOString(),
  offline: { meta: { generated: "2026-12-20T00:00:00Z", limit: 100000 }, ranks: { tranco: 30, umbrella: 1770, majestic: 10 } },
  sources: {
    tranco: { ok: true, data: { rank: 31, date: "2026-12-19", delta: 3, days: 37, history } },
    rdap: {
      ok: true,
      data: { supported: true, registrar: "MarkMonitor Inc.", created: "2007-10-09T18:20:50Z", expires: "2027-10-09T18:20:50Z", statuses: ["client delete prohibited"], nameservers: ["DNS1.P08.NSONE.NET"] },
    },
    wayback: { ok: true, data: { found: true, first: "20080514210148", last: "20261224072034" } },
    serverGeo: { ok: true, data: { ip: "140.82.114.3", country: "United States", city: "San Francisco", region: "California", isp: "GitHub, Inc.", asn: 36459 } },
  },
  probe: { ok: true, data: { reachable: true, status: 200, statusText: "OK", ms: 444, url: "https://github.com/" } },
  configured: { offlineOnly: false },
  offlineOnly: false,
  fromCache: false,
};

let currentListener = null;

const documentStub = {
  getElementById(id) {
    if (!elements.has(id)) elements.set(id, makeElement());
    return elements.get(id);
  },
  createElement() {
    return { ...makeElement(), select() {}, remove() {} };
  },
  importNode(node) {
    return node;
  },
  querySelectorAll() {
    return [];
  },
  body: { appendChild() {} },
  addEventListener() {},
};

const browserStub = {
  i18n: makeI18n("en"),
  tabs: { query: async () => [{ id: 1, url: "https://github.com/", favIconUrl: "" }] },
  runtime: {
    onMessage: { addListener(fn) { currentListener = fn; } },
    sendMessage: async () => ({ ok: true, report: JSON.parse(JSON.stringify(fullReport)) }),
    openOptionsPage() {},
  },
};

const ctx = vm.createContext({
  document: documentStub,
  browser: browserStub,
  DOMParser: class {
    parseFromString() {
      return { body: { childNodes: [] } };
    }
  },
  Element: class {},
  navigator: { clipboard: { writeText: async () => {} } },
  Intl,
  URL,
  setTimeout,
  clearTimeout,
});

const source = await fs.readFile(path.join(POPUP_DIR, "popup.js"), "utf8");
vm.runInContext(source, ctx, { filename: "popup.js" });
await new Promise((r) => setTimeout(r, 50)); // let initial init() settle

// Capture setContent HTML directly so we can inspect the generated markup.
vm.runInContext(`globalThis.__html = ""; setContent = (h) => { globalThis.__html = h; };`, ctx);

let failures = 0;
function check(name, cond, detail = "") {
  console.log(`${cond ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
  if (!cond) failures++;
}

function inspect(label, html) {
  const ok = typeof html === "string" && html.includes("<section") && !html.includes("error-title");
  check(`${label}: renders sections`, ok);

  const anchors = [...html.matchAll(/<a\b[^>]*>/g)].map((m) => m[0]);
  const badHref = anchors.filter((a) => {
    const href = (a.match(/href="([^"]*)"/) || [])[1] || "";
    return !href.startsWith("https://") || /undefined|null|\[object/.test(href);
  });
  check(`${label}: all links are clean https URLs`, badHref.length === 0, badHref[0] || "");

  const missingRel = anchors.filter(
    (a) => !/target="_blank"/.test(a) || !/rel="noopener noreferrer"/.test(a)
  );
  check(`${label}: external links open safely in new tabs`, missingRel.length === 0);

  // A stray "$" means an i18n placeholder was not substituted correctly.
  const text = html.replace(/<[^>]*>/g, "");
  const strayDollar = /\d\$|\$\s|[a-z]\$\b/i.test(text);
  check(`${label}: no stray placeholder dollars`, !strayDollar, strayDollar ? text.match(/.{0,20}\$.{0,20}/)?.[0] : "");
}

const scenarios = {
  "full": () => {
    vm.runInContext(`pendingSet = new Set(); renderReport(${JSON.stringify(fullReport)});`, ctx);
    return vm.runInContext("globalThis.__html", ctx);
  },
  "HTTPS redirect": () => {
    const r = JSON.parse(JSON.stringify(fullReport));
    r.probe.data.status = "3xx";
    vm.runInContext(`pendingSet = new Set(); renderReport(${JSON.stringify(r)});`, ctx);
    const html = vm.runInContext("globalThis.__html", ctx);
    const text = vm.runInContext(`reportAsText(${JSON.stringify(r)})`, ctx);
    check("redirect: displays status family in popup and copied report", html.includes("HTTP 3xx") && text.includes("HTTP 3xx"));
    check(
      "redirect: hidden redirect status counts as a good response",
      /HTTP 3xx[^<]*<\/span>\s*<span class="pill live">/.test(html),
      (html.match(/HTTP 3xx[\s\S]{0,160}/) || [""])[0]
    );
    const bad = JSON.parse(JSON.stringify(fullReport));
    bad.probe.data.status = 500;
    vm.runInContext(`pendingSet = new Set(); renderReport(${JSON.stringify(bad)});`, ctx);
    const badHtml = vm.runInContext("globalThis.__html", ctx);
    check(
      "server error: 500 keeps the review pill",
      /HTTP 500[^<]*<\/span>\s*<span class="pill err">/.test(badHtml),
      (badHtml.match(/HTTP 500[\s\S]{0,160}/) || [""])[0]
    );
    return html;
  },
  "progressive partial": () => {
    vm.runInContext(
      `applyProgress({ kind: "partial", host: "www.github.com", report: ${JSON.stringify(fullReport)}, pending: ["probe", "rdap"] })`,
      ctx
    );
    const html = vm.runInContext("globalThis.__html", ctx);
    check("progressive: pending rows show Consulting", html.includes("Consulting…"));
    return html;
  },
  "progressive source updates": () => {
    if (currentListener) {
      // Exercise the runtime.onMessage path too.
      currentListener({ type: "reportProgress", kind: "source", host: "www.github.com", source: "probe", value: fullReport.probe });
    }
    vm.runInContext(`applyProgress({ kind: "source", source: "rdap", value: ${JSON.stringify(fullReport.sources.rdap)} })`, ctx);
    return vm.runInContext("globalThis.__html", ctx);
  },
  "offline only": () => {
    const r = JSON.parse(JSON.stringify(fullReport));
    r.offlineOnly = true;
    r.configured = { offlineOnly: true };
    vm.runInContext(`pendingSet = new Set(); renderReport(${JSON.stringify(r)});`, ctx);
    const html = vm.runInContext("globalThis.__html", ctx);
    const domainLinks = [...html.matchAll(/<a\b[^>]*href="([^"]*)"/g)].filter((m) => /github\.com/.test(m[1]));
    check("offline only: no link leaks the domain", domainLinks.length === 0, domainLinks.length ? domainLinks[0][1] : "");
    return html;
  },
  "all sources failing": () => {
    const r = JSON.parse(JSON.stringify(fullReport));
    for (const k of Object.keys(r.sources)) r.sources[k] = { ok: false, error: "boom" };
    r.probe = { ok: true, data: { reachable: false, error: "boom" } };
    vm.runInContext(`pendingSet = new Set(); renderReport(${JSON.stringify(r)});`, ctx);
    return vm.runInContext("globalThis.__html", ctx);
  },
  "apex host": () => {
    const r = JSON.parse(JSON.stringify(fullReport));
    r.host = r.domain;
    vm.runInContext(`pendingSet = new Set(); renderReport(${JSON.stringify(r)});`, ctx);
    return vm.runInContext("globalThis.__html", ctx);
  },
};

for (const [label, run] of Object.entries(scenarios)) {
  try {
    const html = run();
    inspect(label, html);
  } catch (err) {
    check(`${label}: no exception`, false, err.message);
  }
}

console.log(`\n${failures === 0 ? "All popup render checks passed" : `${failures} check(s) failed`}`);
process.exit(failures ? 1 : 0);
