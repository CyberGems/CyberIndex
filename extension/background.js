"use strict";

/**
 * CyberIndex background script (Firefox MV3 event page).
 *
 * Aggregates free public data sources for the active site and keeps the
 * toolbar badge updated from the bundled offline snapshot or the live rank.
 */

const REPORT_TTL_MS = 30 * 60 * 1000; // full report cache
const PROBE_TTL_MS = 5 * 60 * 1000; // live server probe cache
const LIVE_RANK_TTL_MS = 30 * 60 * 1000; // live Tranco rank for the badge
const MAX_CACHE_ENTRIES = 80;
const CACHE_INDEX_KEY = "cache:index"; // durable key->savedAt index; survives event page restarts

const DEFAULT_SETTINGS = {
  radarToken: "",
  openPageRankKey: "",
  cruxKey: "",
  offlineOnly: false,
};

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------

async function getSettings() {
  const stored = await browser.storage.local.get("settings");
  return { ...DEFAULT_SETTINGS, ...(stored.settings || {}) };
}

function friendlyError(err) {
  if (!err) return "Error desconocido";
  if (err.name === "AbortError") return "Tiempo de espera agotado";
  return err.message || String(err);
}

async function request(url, options = {}, timeoutMs = 12000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      cache: "no-store",
      credentials: "omit",
      ...options,
      signal: controller.signal,
    });
    const text = await res.text();
    let json = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch (_) {
      // Response was not JSON; keep raw text for error messages.
    }
    return { ok: res.ok, status: res.status, json, text };
  } finally {
    clearTimeout(timer);
  }
}

async function safe(fn) {
  try {
    return { ok: true, data: await fn() };
  } catch (err) {
    return { ok: false, error: friendlyError(err) };
  }
}

async function getCached(key, ttlMs) {
  const stored = await browser.storage.local.get(key);
  const entry = stored[key];
  if (!entry || typeof entry.savedAt !== "number") return null;
  if (Date.now() - entry.savedAt > ttlMs) return null;
  return entry.value;
}

// Cache index lives in storage (not in memory) so it survives MV3 event page
// shutdowns and does not require reading every cache entry on each write.
async function getCacheIndex() {
  const stored = await browser.storage.local.get(CACHE_INDEX_KEY);
  const index = stored[CACHE_INDEX_KEY];
  return index && typeof index === "object" ? index : {};
}

async function setCached(key, value) {
  const savedAt = Date.now();
  const index = { ...(await getCacheIndex()), [key]: savedAt };
  await browser.storage.local.set({ [key]: { savedAt, value }, [CACHE_INDEX_KEY]: index });
  if (Object.keys(index).length > MAX_CACHE_ENTRIES) await pruneCache();
}

async function pruneCache() {
  const index = await getCacheIndex();
  const entries = Object.entries(index).sort((a, b) => a[1] - b[1]);
  if (entries.length <= MAX_CACHE_ENTRIES) return;
  const remove = entries.slice(0, entries.length - MAX_CACHE_ENTRIES).map(([key]) => key);
  await browser.storage.local.remove(remove);
  const next = {};
  for (const [key, ts] of entries.slice(entries.length - MAX_CACHE_ENTRIES)) next[key] = ts;
  await browser.storage.local.set({ [CACHE_INDEX_KEY]: next });
}

// ---------------------------------------------------------------------------
// Public Suffix List: host -> registrable (pay-level) domain
// ---------------------------------------------------------------------------

let pslPromise = null;

function loadPsl() {
  if (!pslPromise) {
    pslPromise = fetch(browser.runtime.getURL("data/psl.json"))
      .then((res) => res.json())
      .then((json) => {
        const rules = new Set();
        const wildcards = new Set();
        const exceptions = new Set();
        for (const rule of json.rules || []) {
          if (rule.startsWith("!")) exceptions.add(rule.slice(1));
          else if (rule.startsWith("*.")) wildcards.add(rule.slice(2));
          else rules.add(rule);
        }
        return { rules, wildcards, exceptions };
      });
  }
  return pslPromise;
}

async function registrableDomain(host) {
  const clean = String(host || "").toLowerCase().replace(/\.$/, "");
  if (!clean) return clean;
  if (clean === "localhost" || clean.includes(":") || /^\d{1,3}(\.\d{1,3}){3}$/.test(clean)) {
    return clean;
  }

  const psl = await loadPsl();
  const labels = clean.split(".");
  const n = labels.length;
  let suffixLen = 1; // implicit "*" rule
  let exceptionAt = -1;

  for (let i = 0; i < n; i++) {
    const suffix = labels.slice(i).join(".");
    const len = n - i;
    if (psl.exceptions.has(suffix)) {
      exceptionAt = i;
      break;
    }
    if (psl.rules.has(suffix) && len > suffixLen) suffixLen = len;
    if (i + 1 < n) {
      const parent = labels.slice(i + 1).join(".");
      if (psl.wildcards.has(parent) && len > suffixLen) suffixLen = len;
    }
  }
  if (exceptionAt >= 0) suffixLen = n - exceptionAt - 1;
  if (n <= suffixLen) return clean; // the host itself is a public suffix
  return labels.slice(-(suffixLen + 1)).join(".");
}

// ---------------------------------------------------------------------------
// Bundled offline snapshot (Tranco, Cisco Umbrella, Majestic Million)
// Each file loads on demand so the badge only parses tranco.json.
// ---------------------------------------------------------------------------

const offlineFiles = new Map();

function loadOfflineFile(name) {
  if (!offlineFiles.has(name)) {
    offlineFiles.set(
      name,
      fetch(browser.runtime.getURL(`data/${name}.json`))
        .then((res) => res.json())
        .then((json) => ({
          meta: json.meta,
          map: new Map((json.rows || []).map(([domain, rank]) => [domain, rank])),
        }))
    );
  }
  return offlineFiles.get(name);
}

async function loadOffline() {
  const [tranco, umbrella, majestic] = await Promise.all([
    loadOfflineFile("tranco"),
    loadOfflineFile("umbrella"),
    loadOfflineFile("majestic"),
  ]);
  return {
    meta: {
      generated: tranco.meta.generated,
      limit: tranco.meta.limit,
      sources: {
        tranco: tranco.meta,
        umbrella: umbrella.meta,
        majestic: majestic.meta,
      },
    },
    tranco: tranco.map,
    umbrella: umbrella.map,
    majestic: majestic.map,
  };
}

/** Lowest rank found for the host or any of its parent domains. */
function lookupRank(map, host) {
  const labels = String(host || "").toLowerCase().split(".");
  let best = null;
  for (let i = 0; i < labels.length - 1; i++) {
    const candidate = labels.slice(i).join(".");
    const rank = map.get(candidate);
    if (rank && (best === null || rank < best)) best = rank;
  }
  return best;
}

// ---------------------------------------------------------------------------
// Data sources
// ---------------------------------------------------------------------------

async function sourceTranco(domain) {
  const res = await request(`https://tranco-list.eu/api/ranks/domain/${encodeURIComponent(domain)}`);
  if (!res.ok) throw new Error(`Tranco respondió HTTP ${res.status}`);
  const ranks = Array.isArray(res.json && res.json.ranks) ? res.json.ranks : [];
  if (!ranks.length) {
    return { rank: null, history: [], note: "Fuera del top 1.000.000 de Tranco" };
  }
  const history = ranks
    .filter((item) => item && item.date && Number.isFinite(Number(item.rank)))
    .map((item) => ({ date: item.date, rank: Number(item.rank) }))
    .sort((a, b) => a.date.localeCompare(b.date));
  if (!history.length) {
    return { rank: null, history: [], note: "Fuera del top 1.000.000 de Tranco" };
  }
  const latest = history[history.length - 1];
  const oldest = history[0];
  const days =
    history.length > 1
      ? Math.max(1, Math.round((Date.parse(latest.date) - Date.parse(oldest.date)) / 86400000))
      : 0;
  return {
    rank: latest.rank,
    date: latest.date,
    history,
    // Positive delta means the site climbed (the rank number went down).
    delta: oldest.rank - latest.rank,
    days,
  };
}

async function sourceRadar(domain, token) {
  if (!token) return { missingKey: true };
  const url =
    `https://api.cloudflare.com/client/v4/radar/ranking/domain/${encodeURIComponent(domain)}` +
    "?limit=5&includeTopLocations=true&format=json";
  const res = await request(url, { headers: { Authorization: `Bearer ${token}` } });
  const json = res.json;
  if (!res.ok || !json || !json.success) {
    const message = (json && json.errors && json.errors[0] && json.errors[0].message) || `HTTP ${res.status}`;
    throw new Error(message);
  }
  const details = json.result && json.result.details_0;
  if (!details) return { ranked: false };
  return {
    ranked: true,
    rank: typeof details.rank === "number" ? details.rank : null,
    bucket: details.bucket || null,
    categories: (details.categories || []).map((item) => item.name).filter(Boolean),
    topLocations: (details.top_locations || []).map((item) => ({
      code: item.locationCode,
      name: item.locationName,
      rank: item.rank,
    })),
  };
}

async function sourceOpenPageRank(domain, key) {
  if (!key) return { missingKey: true };
  const res = await request("https://openpagerank.keywordseverywhere.com/v1/domains/bulk", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ domains: [domain], include_history: false }),
  });
  if (!res.ok) {
    const message = (res.json && res.json.error && res.json.error.message) || `HTTP ${res.status}`;
    throw new Error(message);
  }
  const item = res.json && res.json.results && res.json.results[0];
  if (!item) return { found: false };
  return {
    found: true,
    score: item.open_page_rank,
    rank: item.rank,
    referringDomains: item.referring_domains,
    asOf: res.json.as_of || null,
  };
}

async function sourceCrux(host, domain, key) {
  if (!key) return { missingKey: true };
  // CrUX is keyed by origin, so try the visited host first, then www and apex.
  const origins = [...new Set([`https://${host}`, `https://www.${domain}`, `https://${domain}`])];
  for (const origin of origins) {
    const url = `https://chromeuxreport.googleapis.com/v1/records:queryRecord?key=${encodeURIComponent(key)}`;
    const res = await request(
      url,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ origin }),
      },
      6000
    );
    if (!res.ok) {
      if (res.status === 404) continue;
      const message = (res.json && res.json.error && res.json.error.message) || `HTTP ${res.status}`;
      throw new Error(message);
    }
    const metrics = (res.json && res.json.record && res.json.record.metrics) || {};
    const p75 = (name) => {
      const value = metrics[name] && metrics[name].percentiles && metrics[name].percentiles.p75;
      return value === undefined || value === null ? null : Number(value);
    };
    return {
      found: true,
      origin,
      lcp: p75("largest_contentful_paint"),
      inp: p75("interaction_to_next_paint"),
      cls: p75("cumulative_layout_shift"),
      fcp: p75("first_contentful_paint"),
      period: (res.json.record && res.json.record.collectionPeriod) || null,
    };
  }
  return { found: false };
}

let rdapBootstrapPromise = null;

function loadRdapBootstrap() {
  if (!rdapBootstrapPromise) {
    rdapBootstrapPromise = request("https://data.iana.org/rdap/dns.json", {}, 10000)
      .then((res) => {
        if (!res.ok || !res.json) throw new Error(`Bootstrap RDAP respondió HTTP ${res.status}`);
        const map = new Map();
        for (const service of res.json.services || []) {
          const tlds = service[0] || [];
          const urls = service[1] || [];
          if (!urls.length) continue;
          // Prefer an HTTPS endpoint when the registry offers both.
          const base = urls.find((url) => String(url).startsWith("https://")) || urls[0];
          for (const tld of tlds) map.set(String(tld).toLowerCase(), String(base).replace(/\/+$/, ""));
        }
        return map;
      })
      .catch((err) => {
        // Do not cache a failed bootstrap promise for the whole event page life.
        rdapBootstrapPromise = null;
        throw err;
      });
  }
  return rdapBootstrapPromise;
}

async function sourceRdap(domain) {
  const tld = domain.split(".").pop().toLowerCase();
  const bootstrap = await loadRdapBootstrap();
  const base = bootstrap.get(tld);
  if (!base) return { supported: false, note: `El TLD .${tld} no publica RDAP` };

  const res = await request(
    `${base}/domain/${encodeURIComponent(domain)}`,
    { headers: { Accept: "application/rdap+json" } },
    12000
  );
  if (!res.ok || !res.json) throw new Error(`RDAP respondió HTTP ${res.status}`);
  const json = res.json;

  const events = {};
  for (const event of json.events || []) {
    if (event && event.eventAction && event.eventDate) events[event.eventAction] = event.eventDate;
  }

  const findRegistrar = (entities) => {
    for (const entity of entities || []) {
      const roles = entity.roles || [];
      if (roles.includes("registrar")) {
        const vcard = (entity.vcardArray && entity.vcardArray[1]) || [];
        const fn = vcard.find((entry) => Array.isArray(entry) && entry[0] === "fn");
        if (fn && fn[3]) return fn[3];
      }
      const nested = findRegistrar(entity.entities);
      if (nested) return nested;
    }
    return null;
  };

  return {
    supported: true,
    registrar: findRegistrar(json.entities),
    created: events.registration || null,
    expires: events.expiration || null,
    updated: events["last changed"] || events["last update of RDAP database"] || null,
    statuses: Array.isArray(json.status) ? json.status : [],
    nameservers: (json.nameservers || []).map((ns) => ns.ldhName).filter(Boolean),
  };
}

async function sourceWayback(domain) {
  const base = "https://web.archive.org/cdx/search/cdx";
  const query = `url=${encodeURIComponent(domain)}&output=json&fl=timestamp&filter=statuscode:200`;
  const [firstRes, lastRes] = await Promise.all([
    request(`${base}?${query}&limit=1`, {}, 12000),
    request(`${base}?${query}&limit=-1`, {}, 12000),
  ]);
  const parse = (res) => {
    if (!res.ok || !Array.isArray(res.json)) return null;
    const row = res.json[1];
    return row && row[0] ? String(row[0]) : null;
  };
  const first = parse(firstRes);
  const last = parse(lastRes);
  if (!first && !last) return { found: false };
  return { found: true, first, last: last || first };
}

async function sourceServerGeo(host, domain) {
  // Many sites only publish an A record on www or on the apex. Query the three
  // candidates in parallel and pick the first preferred one that answers.
  const names = [...new Set([host, `www.${domain}`, domain])];
  const results = await Promise.all(
    names.map(async (name) => {
      try {
        const dns = await request(
          `https://dns.google/resolve?name=${encodeURIComponent(name)}&type=A`,
          {},
          6000
        );
        if (!dns.ok || !dns.json) return { error: `DNS respondió HTTP ${dns.status}` };
        const answers = (dns.json.Answer || []).filter(
          (answer) => answer.type === 1 && /^\d{1,3}(\.\d{1,3}){3}$/.test(String(answer.data))
        );
        return { ip: answers.length ? answers[0].data : null };
      } catch (err) {
        return { error: friendlyError(err) };
      }
    })
  );

  let ip = null;
  let dnsError = null;
  for (const item of results) {
    if (item.ip) {
      ip = item.ip;
      break;
    }
    if (item.error && !dnsError) dnsError = item.error;
  }
  if (!ip) {
    if (dnsError) throw new Error(dnsError);
    return { ip: null, note: "Sin registro A" };
  }

  let geo = null;
  try {
    const geoRes = await request(`https://ipwho.is/${encodeURIComponent(ip)}`, {}, 6000);
    if (geoRes.ok && geoRes.json && geoRes.json.success !== false) geo = geoRes.json;
  } catch (_) {
    // Geolocation is best-effort; the IP is still useful on its own.
  }
  return {
    ip,
    country: (geo && geo.country) || null,
    countryCode: (geo && geo.country_code) || null,
    city: (geo && geo.city) || null,
    region: (geo && geo.region) || null,
    isp: (geo && geo.connection && (geo.connection.isp || geo.connection.org)) || null,
    asn: (geo && geo.connection && geo.connection.asn) || null,
  };
}

async function probeSite(host) {
  const started = performance.now();
  let lastError = null;
  for (const url of [`https://${host}/`, `http://${host}/`]) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const res = await fetch(url, {
        method: "GET",
        redirect: "follow",
        cache: "no-store",
        credentials: "omit",
        signal: controller.signal,
      });
      const ms = Math.round(performance.now() - started);
      try {
        if (res.body) res.body.cancel();
      } catch (_) {
        // Body already consumed or locked; nothing to do.
      }
      clearTimeout(timer);
      return {
        reachable: true,
        status: res.status,
        statusText: res.statusText || "",
        ms,
        url: res.url || url,
      };
    } catch (err) {
      clearTimeout(timer);
      lastError = err;
      if (err && err.name === "AbortError") break; // timeout: skip the HTTP fallback
    }
  }
  return {
    reachable: false,
    error: lastError && lastError.name === "AbortError"
      ? "Tiempo de espera agotado"
      : (lastError && lastError.message) || "Sin respuesta",
  };
}

async function getProbe(host, force) {
  const key = `cache:probe:${host}`;
  if (!force) {
    const cached = await getCached(key, PROBE_TTL_MS);
    if (cached) return cached;
  }
  const result = await safe(() => probeSite(host));
  await setCached(key, result);
  return result;
}

// ---------------------------------------------------------------------------
// Report assembly
// ---------------------------------------------------------------------------

async function getReport(host, force, hooks = {}) {
  const domain = await registrableDomain(host);
  const [settings, offline] = await Promise.all([getSettings(), loadOffline()]);

  const offlineRanks = {
    tranco: lookupRank(offline.tranco, host),
    umbrella: lookupRank(offline.umbrella, host),
    majestic: lookupRank(offline.majestic, host),
  };
  const offlineMeta = {
    generated: offline.meta && offline.meta.generated,
    limit: offline.meta && offline.meta.limit,
  };
  const configured = {
    radar: Boolean(settings.radarToken),
    openPageRank: Boolean(settings.openPageRankKey),
    crux: Boolean(settings.cruxKey),
    offlineOnly: Boolean(settings.offlineOnly),
  };
  const requestId = hooks.requestId === undefined ? null : hooks.requestId;
  const emit = (msg) => {
    if (typeof hooks.emit === "function") hooks.emit({ requestId, host, ...msg });
  };

  const cacheKey = `cache:report:${host}`;

  // Offline-only mode: never contact any third-party API or the visited site.
  // Checked BEFORE the cache so a cached online report can never leak.
  if (configured.offlineOnly) {
    const report = {
      host,
      domain,
      generatedAt: new Date().toISOString(),
      offline: { meta: offlineMeta, ranks: offlineRanks },
      sources: {},
      probe: null,
      configured,
      offlineOnly: true,
      fromCache: false,
    };
    await setCached(cacheKey, report);
    return report;
  }

  // Cache is keyed by host so subdomains never inherit each other's ranks or probe.
  const cached = force ? null : await getCached(cacheKey, REPORT_TTL_MS);
  if (cached) {
    const freshProbe = await getCached(`cache:probe:${host}`, PROBE_TTL_MS);
    const base = {
      ...cached,
      host,
      domain,
      offline: { meta: offlineMeta, ranks: offlineRanks },
      probe: freshProbe || cached.probe || null,
      configured,
      offlineOnly: false,
      fromCache: true,
    };
    if (freshProbe) return base;
    // Serve cached data right away and refresh only the expired probe.
    emit({ kind: "partial", report: base, pending: ["probe"] });
    const probe = await getProbe(host, true);
    return { ...base, probe };
  }

  const pending = ["tranco", "serverGeo", "rdap", "wayback", "probe"];
  if (configured.radar) pending.push("radar");
  if (configured.openPageRank) pending.push("openPageRank");
  if (configured.crux) pending.push("crux");

  const base = {
    host,
    domain,
    generatedAt: new Date().toISOString(),
    offline: { meta: offlineMeta, ranks: offlineRanks },
    sources: {},
    probe: null,
    configured,
    offlineOnly: false,
    fromCache: false,
  };

  // Emit offline data immediately so the popup never waits on the network.
  emit({ kind: "partial", report: base, pending });

  const sources = {};
  const runSource = async (key, fn) => {
    const result = await safe(fn);
    sources[key] = result;
    emit({ kind: "source", source: key, value: result });
    if (key === "tranco" && result.ok && result.data && result.data.rank) {
      await setCached(`cache:liverank:${domain}`, result.data.rank);
      if (hooks.onTranco && typeof hooks.onTranco === "function") hooks.onTranco(result.data.rank);
    }
    return result;
  };
  let probe = null;
  const runProbe = async () => {
    probe = await getProbe(host, true);
    emit({ kind: "source", source: "probe", value: probe });
    return probe;
  };

  const jobs = [
    runSource("tranco", () => sourceTranco(domain)),
    runSource("serverGeo", () => sourceServerGeo(host, domain)),
    runSource("rdap", () => sourceRdap(domain)),
    runSource("wayback", () => sourceWayback(domain)),
    runProbe(),
  ];
  if (configured.radar) jobs.push(runSource("radar", () => sourceRadar(domain, settings.radarToken)));
  if (configured.openPageRank) jobs.push(runSource("openPageRank", () => sourceOpenPageRank(domain, settings.openPageRankKey)));
  if (configured.crux) jobs.push(runSource("crux", () => sourceCrux(host, domain, settings.cruxKey)));

  await Promise.all(jobs);

  const report = {
    ...base,
    sources,
    probe,
    generatedAt: new Date().toISOString(),
  };
  await setCached(cacheKey, report);
  return report;
}

// ---------------------------------------------------------------------------
// Toolbar badge
// ---------------------------------------------------------------------------

function compactRank(rank) {
  if (rank === null || rank === undefined || Number.isNaN(rank)) return "";
  if (rank < 1000) return String(rank);
  if (rank < 10000) {
    const scaled = Math.round(rank / 100) / 10;
    return scaled >= 10 ? "10k" : `${scaled.toFixed(1)}k`;
  }
  if (rank < 995000) return `${Math.round(rank / 1000)}k`;
  return "1M";
}

async function updateBadgeForTab(tabId, url) {
  let host = null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") host = parsed.hostname;
  } catch (_) {
    // Not a parsable URL (about:blank, chrome://, etc.).
  }

  if (!host) {
    await browser.action.setBadgeText({ tabId, text: "" });
    await browser.action.setTitle({ tabId, title: "CyberIndex" });
    return;
  }

  const settings = await getSettings();
  const domain = await registrableDomain(host);
  let rank = null;
  let state = "snapshot";

  if (!settings.offlineOnly) {
    const live = await getCached(`cache:liverank:${domain}`, LIVE_RANK_TTL_MS);
    if (typeof live === "number") {
      rank = live;
      state = "en vivo";
    }
  }
  if (rank === null) {
    const tranco = await loadOfflineFile("tranco");
    rank = lookupRank(tranco.map, host);
  }

  const limitK = trancoLimitK();
  await browser.action.setBadgeText({ tabId, text: compactRank(rank) });
  await browser.action.setTitle({
    tabId,
    title: rank
      ? `CyberIndex — ${domain} · #${rank} (${state})`
      : `CyberIndex — ${domain} · fuera del top ${limitK ? `${limitK}k` : "offline"} (snapshot)`,
  });
}

function trancoLimitK() {
  const tranco = offlineFiles.get("tranco");
  return tranco && tranco.meta && tranco.meta.limit ? Math.round(tranco.meta.limit / 1000) : null;
}

browser.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if ((changeInfo.status === "complete" || changeInfo.url) && tab && tab.url) {
    updateBadgeForTab(tabId, tab.url).catch(() => {});
  }
});

browser.tabs.onActivated.addListener(({ tabId }) => {
  browser.tabs
    .get(tabId)
    .then((tab) => (tab && tab.url ? updateBadgeForTab(tabId, tab.url) : null))
    .catch(() => {});
});

browser.runtime.onInstalled.addListener(() => {
  browser.storage.local
    .get("settings")
    .then((stored) => {
      // Drop cached entries without an index from previous versions.
      if (stored.settings) {
        return browser.storage.local.get(null).then((all) => {
          const keys = Object.keys(all).filter((key) => key.startsWith("cache:"));
          return keys.length ? browser.storage.local.remove(keys) : null;
        });
      }
      return browser.storage.local.set({ settings: DEFAULT_SETTINGS });
    })
    .catch(() => {});
  browser.action.setBadgeBackgroundColor({ color: "#4f46e5" }).catch(() => {});
  if (browser.action.setBadgeTextColor) {
    browser.action.setBadgeTextColor({ color: "#ffffff" }).catch(() => {});
  }
});

async function refreshAllBadges() {
  const tabs = await browser.tabs.query({});
  for (const tab of tabs || []) {
    if (tab && Number.isInteger(tab.id) && tab.url) {
      await updateBadgeForTab(tab.id, tab.url).catch(() => {});
    }
  }
}

if (browser.storage.onChanged) {
  browser.storage.onChanged.addListener((changes, areaName) => {
    if (areaName === "local" && changes && changes.settings) {
      refreshAllBadges().catch(() => {});
    }
  });
}

// ---------------------------------------------------------------------------
// Messages from popup / options
// ---------------------------------------------------------------------------

browser.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message && message.type === "getReport") {
    const hooks = {
      requestId: message.requestId === undefined ? null : message.requestId,
      emit: (payload) => {
        try {
          Promise.resolve(browser.runtime.sendMessage({ type: "reportProgress", ...payload })).catch(() => {});
        } catch (_) {
          // Popup closed; nothing to notify.
        }
      },
      onTranco: () => {
        if (Number.isInteger(message.tabId) && message.url) {
          updateBadgeForTab(message.tabId, message.url).catch(() => {});
        }
      },
    };
    getReport(message.host, Boolean(message.force), hooks)
      .then((report) => {
        if (Number.isInteger(message.tabId) && message.url) {
          updateBadgeForTab(message.tabId, message.url).catch(() => {});
        }
        sendResponse({ ok: true, report });
      })
      .catch((err) => sendResponse({ ok: false, error: friendlyError(err) }));
    return true;
  }

  if (message && message.type === "clearCache") {
    browser.storage.local
      .get(null)
      .then((all) => {
        const keys = Object.keys(all).filter(
          (key) => key.startsWith("cache:") || key === CACHE_INDEX_KEY
        );
        return browser.storage.local.remove(keys).then(() => keys.filter((k) => k !== CACHE_INDEX_KEY).length);
      })
      .then((removed) => sendResponse({ ok: true, removed }))
      .catch((err) => sendResponse({ ok: false, error: friendlyError(err) }));
    return true;
  }

  return false;
});
