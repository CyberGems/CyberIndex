#!/usr/bin/env node
/** Deterministic, network-free regression tests for the privacy boundaries. */
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import { test } from "node:test";
import vm from "node:vm";

const source = await fs.readFile(new URL("../extension/background.js", import.meta.url), "utf8");
const manifest = JSON.parse(await fs.readFile(new URL("../extension/manifest.json", import.meta.url), "utf8"));

function setup(fetchImpl = async () => { throw new Error("unexpected fetch"); }) {
  const calls = [];
  const reads = [];
  const writes = [];
  const badges = [];
  const handlers = {};
  const event = (name) => ({ addListener(fn) { handlers[name] = fn; } });
  const browser = {
    i18n: { getMessage: (key) => key },
    storage: {
      local: {
        async get(key) { reads.push(key); return { settings: { offlineOnly: true } }; },
        async set(value) { writes.push(value); },
        async remove() {},
      },
      onChanged: event("storage"),
    },
    action: {
      async setBadgeText(value) { badges.push(value); },
      async setTitle(value) { badges.push(value); },
    },
    tabs: {
      onUpdated: event("updated"),
      onActivated: event("activated"),
      async get() { return { id: 7, incognito: true, url: "https://private.example/" }; },
      async query() { return [{ id: 7, incognito: true, url: "https://private.example/" }]; },
    },
    runtime: {
      getURL: (p) => `moz-extension://test/${p}`,
      onInstalled: event("installed"),
      onMessage: event("message"),
      async sendMessage() {},
    },
  };
  const context = vm.createContext({
    browser, URL, AbortController, setTimeout, clearTimeout, performance,
    fetch: async (url, options) => {
      calls.push({ url: String(url), options });
      return fetchImpl(String(url), options);
    },
  });
  vm.runInContext(source, context);
  return {
    calls, reads, writes, badges, handlers,
    eval: (code) => vm.runInContext(code, context),
  };
}

test("manifest opts out of private windows", () => {
  assert.equal(manifest.incognito, "not_allowed");
});

test("TLS failure never retries in plaintext", async () => {
  const h = setup(async () => { throw new Error("TLS failure"); });
  const result = await h.eval('probeSite("example.test")');
  assert.equal(result.reachable, false);
  assert.deepEqual(h.calls.map(c => c.url), ["https://example.test/"]);
  assert.equal(h.calls[0].options.credentials, "omit");
  assert.equal(h.calls[0].options.redirect, "manual");
});

test("probe network failure reports a localized message instead of a raw browser error", async () => {
  const h = setup(async () => { throw new TypeError("NetworkError when attempting to fetch resource."); });
  const result = await h.eval('probeSite("example.test")');
  assert.equal(result.reachable, false);
  assert.equal(result.error, "noResponseShort");
  assert.deepEqual(h.calls.map(c => c.url), ["https://example.test/"]);
});

test("probe stops at a redirect, including an opaque HTTPS-to-HTTP redirect", async () => {
  const h = setup(async (_, options) => {
    assert.equal(options.redirect, "manual");
    return { type: "opaqueredirect", status: 0, statusText: "", url: "" };
  });
  const result = await h.eval('probeSite("example.test")');
  assert.equal(result.reachable, true);
  assert.equal(result.status, "3xx");
  assert.equal(result.url, "https://example.test/");
  assert.deepEqual(h.calls.map(c => c.url), ["https://example.test/"]);
});

test("normal HTTPS response keeps its status and cancels the body", async () => {
  let cancelled = false;
  const h = setup(async () => ({ status: 200, statusText: "OK", body: { async cancel() { cancelled = true; } } }));
  const result = await h.eval('probeSite("example.test")');
  assert.equal(result.status, 200);
  assert.equal(result.reachable, true);
  assert.equal(cancelled, true);
});

test("API requests reject a plaintext URL before fetch and cannot follow redirects", async () => {
  const h = setup(async (_, options) => {
    assert.equal(options.redirect, "error");
    throw new Error("redirect blocked");
  });
  await assert.rejects(h.eval('request("http://example.test/")'), /HTTPS is required/);
  assert.equal(h.calls.length, 0);
  await assert.rejects(h.eval('request("https://example.test/", { redirect: "follow" })'), /redirect blocked/);
  assert.deepEqual(h.calls.map(c => c.url), ["https://example.test/"]);
});

test("RDAP ignores HTTP-only registries and selects HTTPS from mixed endpoints", async () => {
  const h = setup(async (url) => {
    assert.equal(url, "https://data.iana.org/rdap/dns.json");
    return { ok: true, status: 200, text: async () => JSON.stringify({
      services: [
        [["plain"], ["http://plain.example/"]],
        [["mixed"], ["http://mixed.example/", "https://mixed.example/"]],
      ],
    }) };
  });
  const unsupported = await h.eval('sourceRdap("example.plain")');
  assert.equal(unsupported.supported, false);
  assert.equal(await h.eval('(async () => (await loadRdapBootstrap()).get("mixed"))()'), "https://mixed.example");
  assert.equal(h.calls.length, 1);
});

test("private sender is rejected before even reading storage in offline mode", async () => {
  const h = setup();
  const result = await new Promise(resolve => {
    assert.equal(h.handlers.message({ type: "getReport", host: "private.example" }, { tab: { incognito: true } }, resolve), true);
  });
  assert.equal(result.ok, false);
  assert.equal(h.calls.length, 0);
  assert.equal(h.reads.length, 0);
  assert.equal(h.writes.length, 0);
});

test("private tab events and badge refresh do not read or modify storage", async () => {
  const h = setup();
  h.handlers.updated(7, { status: "complete" }, { incognito: true, url: "https://private.example/" });
  h.handlers.activated({ tabId: 7 });
  await h.eval("refreshAllBadges()");
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(h.calls.length, 0);
  assert.equal(h.reads.length, 0);
  assert.equal(h.writes.length, 0);
  assert.equal(h.badges.length, 0);
});
