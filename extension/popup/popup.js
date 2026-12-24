"use strict";

const els = {
  content: document.getElementById("content"),
  domain: document.getElementById("domain"),
  host: document.getElementById("host"),
  faviconImg: document.getElementById("faviconImg"),
  faviconFallback: document.getElementById("faviconFallback"),
  copy: document.getElementById("copy"),
  refresh: document.getElementById("refresh"),
  openOptions: document.getElementById("openOptions"),
  optionalBar: document.getElementById("optionalBar"),
  optionalHint: document.getElementById("optionalHint"),
  footer: document.getElementById("footer"),
  updatedAt: document.getElementById("updatedAt"),
  sourceCount: document.getElementById("sourceCount"),
};

let currentHost = null;
let currentUrl = null;
let currentTabId = null;
let currentReport = null;
let loading = false;
let pendingSet = new Set();
let currentRequestId = 0;
let loadSeq = 0;

const uiLang = browser.i18n.getUILanguage();
const nf = new Intl.NumberFormat(uiLang);
const dateFmt = (opts) => new Intl.DateTimeFormat(uiLang, opts);

function t(key, subs) {
  return browser.i18n.getMessage(key, subs) || key;
}

// ---------------------------------------------------------------------------
// Formatting helpers
// ---------------------------------------------------------------------------

function esc(value) {
  return String(value === null || value === undefined ? "" : value).replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[ch]));
}

function fmtNum(value) {
  const n = Number(value);
  if (value === null || value === undefined || value === "" || Number.isNaN(n)) return "—";
  return nf.format(n);
}

function fmtDate(value, withTime = false) {
  if (!value) return "—";
  const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(value);
  const date = new Date(dateOnly ? `${value}T00:00:00Z` : value);
  if (Number.isNaN(date.getTime())) return String(value);
  const options = {
    day: "2-digit",
    month: "short",
    year: "numeric",
    ...(dateOnly ? { timeZone: "UTC" } : {}),
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  };
  return dateFmt(options).format(date);
}

function fmtCdx(timestamp) {
  const ts = String(timestamp || "");
  if (ts.length < 8) return "—";
  return `${ts.slice(6, 8)}/${ts.slice(4, 6)}/${ts.slice(0, 4)}`;
}

function pill(kind, text) {
  return `<span class="pill ${kind}">${esc(text)}</span>`;
}

function safeHttpUrl(value) {
  if (typeof value !== "string" || !/^https?:\/\//i.test(value)) return null;
  return value;
}

function sourceLink(href, title) {
  const url = safeHttpUrl(href);
  if (!url) return "";
  const label = title || t("openSourceDefault");
  return `<a class="src-link" href="${esc(url)}" target="_blank" rel="noopener noreferrer" title="${esc(label)}" aria-label="${esc(label)}">↗</a>`;
}

function sourceRow({ name, value, pillKind, pillText, detail, pending = false, href = null, hrefTitle = "" }) {
  const valueHtml = value
    ? `<span class="source-value${pending ? " pending-value" : ""}">${esc(value)}</span>`
    : "";
  const pillHtml = pillKind ? pill(pillKind, pillText) : "";
  const detailHtml = detail ? `<div class="source-detail">${detail}</div>` : "";
  return `<div class="source">
    <div class="source-head">
      <span class="source-id">
        <span class="source-name">${esc(name)}</span>
        ${sourceLink(href, hrefTitle || t("openSource", [name]))}
      </span>
      ${valueHtml}
      ${pillHtml}
    </div>
    ${detailHtml}
  </div>`;
}

function pendingRow(name, text = t("consulting")) {
  return sourceRow({ name, value: text, pending: true });
}

const SOURCE_HOME = {
  tranco: "https://tranco-list.eu/",
  umbrella: "https://umbrella-static.s3-us-west-1.amazonaws.com/index.html",
  majestic: "https://majestic.com/reports/majestic-million",
  openPageRank: "https://openpagerank.keywordseverywhere.com/",
};

function offlineHref(home, onlineUrl, offlineOnly) {
  // In offline-only mode links never carry the domain to a third party.
  return offlineOnly ? home : onlineUrl;
}

// ---------------------------------------------------------------------------
// Rendering
// ---------------------------------------------------------------------------

function sparkline(history) {
  if (!history || !history.length) return "";
  const w = 144;
  const h = 52;
  const padX = 5;
  const topPad = 5;
  const bottomPad = 18;
  const plotH = h - topPad - bottomPad;
  const ranks = history.map((point) => point.rank);
  const min = Math.min(...ranks); // best position
  const max = Math.max(...ranks); // worst position
  const span = max - min || 1;
  const firstDate = history[0].date;
  const lastDate = history[history.length - 1].date;
  const points = history.map((point, index) => {
    const x = history.length === 1 ? w / 2 : padX + (index / (history.length - 1)) * (w - padX * 2);
    // Lower rank number is better, so it sits higher on the chart.
    const y = topPad + ((point.rank - min) / span) * plotH;
    return [x, y];
  });
  const line = points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const first = points[0];
  const last = points[points.length - 1];
  const baseline = topPad + plotH;
  const area = `M ${first[0].toFixed(1)} ${baseline.toFixed(1)} L ${points
    .map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`)
    .join(" L ")} L ${last[0].toFixed(1)} ${baseline.toFixed(1)} Z`;
  const label = t("sparkLabel", [fmtDate(firstDate), fmtDate(lastDate), fmtNum(min), fmtNum(max)]);

  return `<div class="spark-wrap">
    <svg class="spark" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${esc(label)}">
      <title>${esc(label)}</title>
      <defs>
        <linearGradient id="sparkFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#7c9cff" stop-opacity="0.30" />
          <stop offset="1" stop-color="#7c9cff" stop-opacity="0" />
        </linearGradient>
      </defs>
      <line x1="${padX}" y1="${baseline}" x2="${w - padX}" y2="${baseline}" stroke="#3a4763" stroke-width="1" stroke-dasharray="2 2" />
      <path d="${area}" fill="url(#sparkFill)" />
      <polyline points="${line}" fill="none" stroke="#7c9cff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
      <circle cx="${first[0].toFixed(1)}" cy="${first[1].toFixed(1)}" r="2" fill="#7c9cff" />
      <circle cx="${last[0].toFixed(1)}" cy="${last[1].toFixed(1)}" r="2.6" fill="#7c9cff" />
      <text class="spark-axis" x="${padX}" y="${h - 4}" text-anchor="start">${esc(fmtDate(firstDate))}</text>
      <text class="spark-axis" x="${w - padX}" y="${h - 4}" text-anchor="end">${esc(fmtDate(lastDate))}</text>
    </svg>
    <div class="spark-range">${esc(t("sparkRange", [fmtNum(min), fmtNum(max)]))}</div>
  </div>`;
}

function deltaChip(d) {
  if (!d.days || d.history.length < 2) return `<span class="chip neutral">${esc(t("noHistory"))}</span>`;
  if (d.delta === 0) return `<span class="chip neutral">${esc(t("noChange"))}</span>`;
  const period = t(d.days === 1 ? "day" : "days", [fmtNum(d.days)]);
  if (d.delta > 0) return `<span class="chip up">${esc(t("deltaUp", [fmtNum(d.delta), period]))}</span>`;
  return `<span class="chip down">${esc(t("deltaDown", [fmtNum(Math.abs(d.delta)), period]))}</span>`;
}

function heroCard(report) {
  const tranco = report.sources.tranco;
  const ranks = report.offline.ranks;
  let main;

  if (report.offlineOnly) {
    main = `<div class="label">${esc(t("siteRanking"))} ${pill("snapshot", t("offline"))}</div>
      <div class="rank-big ${ranks.tranco ? "" : "rank-none"}">${ranks.tranco ? `#${fmtNum(ranks.tranco)}` : esc(t("noRanking"))}</div>
      <p class="hint">${esc(t("offlineHint"))}</p>`;
  } else if (!tranco && pendingSet.has("tranco")) {
    // Instant render: show the offline snapshot while the live rank is in flight.
    main = `<div class="hero-main">
      <div>
        <div class="label">${esc(t("siteRanking"))} ${pill("snapshot", t("snapshot"))}</div>
        <div class="rank-big ${ranks.tranco ? "" : "rank-none"}">${ranks.tranco ? `#${fmtNum(ranks.tranco)}` : esc(t("consulting"))}</div>
        <div class="hero-meta">${esc(t("consultingLive"))}</div>
      </div>
    </div>`;
  } else if (tranco && tranco.ok && tranco.data.rank) {
    const d = tranco.data;
    main = `<div class="hero-main">
      <div>
        <div class="label">${esc(t("siteRanking"))} ${pill("live", t("live"))}</div>
        <div class="rank-big">#${fmtNum(d.rank)}</div>
        <div class="hero-meta">${esc(fmtDate(d.date))} ${deltaChip(d)}</div>
      </div>
      ${sparkline(d.history)}
    </div>`;
  } else if (tranco.ok) {
    main = `<div class="label">${esc(t("siteRanking"))} ${pill("live", t("live"))}</div>
      <div class="rank-big rank-none">${esc(t("noRanking"))}</div>
      <p class="hint">${esc(tranco.data.note || t("outsideTranco"))}</p>`;
  } else {
    main = `<div class="label">${esc(t("siteRanking"))} ${pill("err", t("error"))}</div>
      <p class="hint">${esc(tranco.error)}</p>`;
  }

  const mini = (name, rank) => `<div class="mini">
    <div class="mini-label">${esc(name)}</div>
    <div class="mini-value">${rank ? `#${fmtNum(rank)}` : "—"}</div>
  </div>`;

  return `<section class="card hero">
    ${main}
    <div class="mini-grid">
      ${mini("Cisco Umbrella", ranks.umbrella)}
      ${mini("Majestic Million", ranks.majestic)}
    </div>
    <p class="hint">${esc(t("heroHint", [fmtNum(report.offline.meta.limit), fmtDate(report.offline.meta.generated)]))}</p>
  </section>`;
}

function offlineRow(name, rank, href, hrefTitle) {
  if (rank) {
    return sourceRow({ name, value: `#${fmtNum(rank)}`, pillKind: "snapshot", pillText: t("snapshot"), href, hrefTitle });
  }
  return sourceRow({
    name,
    value: "—",
    pillKind: "off",
    pillText: t("snapshot"),
    detail: esc(t("outsideSnapshot")),
    href,
    hrefTitle,
  });
}

function rankingsCard(report) {
  const s = report.sources || {};
  const cfg = report.configured || {};
  const ranks = report.offline.ranks;
  const encDomain = encodeURIComponent(report.domain);
  const trancoHref = offlineHref(SOURCE_HOME.tranco, `https://tranco-list.eu/api/ranks/domain/${encDomain}`, report.offlineOnly);
  const rows = [];

  if (report.offlineOnly) {
    rows.push(offlineRow(t("trancoSnapshot"), ranks.tranco, SOURCE_HOME.tranco, t("openTranco")));
  } else if (!s.tranco && pendingSet.has("tranco")) {
    rows.push(pendingRow(t("trancoLive")));
  } else if (s.tranco && s.tranco.ok && s.tranco.data.rank) {
    rows.push(sourceRow({ name: t("trancoLive"), value: `#${fmtNum(s.tranco.data.rank)}`, pillKind: "live", pillText: t("api"), href: trancoHref, hrefTitle: t("trancoApiTitle") }));
  } else if (s.tranco && s.tranco.ok) {
    rows.push(sourceRow({ name: t("trancoLive"), value: t("outsideTop1M"), pillKind: "off", pillText: t("api"), href: trancoHref, hrefTitle: t("trancoQuery") }));
  } else {
    rows.push(sourceRow({ name: t("trancoLive"), value: t("error"), pillKind: "err", pillText: t("api"), detail: esc(s.tranco ? s.tranco.error : ""), href: SOURCE_HOME.tranco, hrefTitle: t("openTranco") }));
  }

  rows.push(offlineRow("Cisco Umbrella", ranks.umbrella, SOURCE_HOME.umbrella, t("umbrellaTitle")));
  rows.push(offlineRow("Majestic Million", ranks.majestic, SOURCE_HOME.majestic, t("majesticTitle")));

  // Cloudflare Radar (only when a token is configured)
  if (!report.offlineOnly && cfg.radar) {
    const radar = s.radar;
    const radarHref = `https://radar.cloudflare.com/domains/domain/${encDomain}`;
    if (!radar || pendingSet.has("radar")) {
      rows.push(pendingRow(t("cloudflareRadar")));
    } else if (radar.ok && !radar.data.ranked && !radar.data.missingKey) {
      rows.push(sourceRow({
        name: t("cloudflareRadar"),
        value: t("noData"),
        pillKind: "off",
        pillText: t("token"),
        detail: esc(t("radarNotRanked")),
        href: radarHref,
      }));
    } else if (radar.ok && radar.data.ranked) {
      const d = radar.data;
      const bucketNumber = Number(d.bucket);
      let value = "—";
      if (typeof d.rank === "number") value = `#${fmtNum(d.rank)}`;
      else if (d.bucket) value = Number.isFinite(bucketNumber) ? t("topBucket", [fmtNum(bucketNumber)]) : String(d.bucket);
      const detail = [];
      if (d.categories && d.categories.length) detail.push(esc(t("categories", [d.categories.join(", ")])));
      if (d.topLocations && d.topLocations.length) {
        detail.push(
          esc(t("topCountries", [
            d.topLocations
              .slice(0, 4)
              .map((loc) => `${loc.name || loc.code}${loc.rank ? ` (#${fmtNum(loc.rank)})` : ""}`)
              .join(", "),
          ]))
        );
      }
      rows.push(sourceRow({
        name: t("cloudflareRadar"),
        value,
        pillKind: "live",
        pillText: t("token"),
        detail: detail.join("<br>"),
        href: radarHref,
      }));
    } else if (!radar.ok) {
      rows.push(sourceRow({ name: t("cloudflareRadar"), value: t("error"), pillKind: "err", pillText: t("token"), detail: esc(radar.error), href: radarHref }));
    }
  }

  // Open PageRank (only when a key is configured)
  if (!report.offlineOnly && cfg.openPageRank) {
    const opr = s.openPageRank;
    if (!opr || pendingSet.has("openPageRank")) {
      rows.push(pendingRow(t("openPageRank")));
    } else if (opr.ok && !opr.data.found && !opr.data.missingKey) {
      rows.push(sourceRow({ name: t("openPageRank"), value: t("noScore"), pillKind: "off", pillText: t("key"), href: SOURCE_HOME.openPageRank }));
    } else if (opr.ok && opr.data.found) {
      const d = opr.data;
      const parts = [];
      if (d.rank) parts.push(t("position", [fmtNum(d.rank)]));
      if (d.referringDomains) parts.push(t("referringDomains", [fmtNum(d.referringDomains)]));
      if (d.asOf) parts.push(t("asOf", [fmtDate(d.asOf)]));
      rows.push(sourceRow({
        name: t("openPageRank"),
        value: `${Number(d.score).toFixed(2)}/10`,
        pillKind: "live",
        pillText: t("key"),
        detail: esc(parts.join(" · ")),
        href: SOURCE_HOME.openPageRank,
        hrefTitle: t("openPageRankTitle"),
      }));
    } else if (!opr.ok) {
      rows.push(sourceRow({ name: t("openPageRank"), value: t("error"), pillKind: "err", pillText: t("key"), detail: esc(opr.error), href: SOURCE_HOME.openPageRank }));
    }
  }

  return `<section class="card">
    <h3 class="section-title">${esc(t("rankingsAuthority"))}</h3>
    ${rows.join("")}
  </section>`;
}

function serverCard(report) {
  const s = report.sources;
  const encDomain = encodeURIComponent(report.domain);
  const rows = [];

  // Live HTTP probe
  const probe = report.probe;
  if (!probe || pendingSet.has("probe")) {
    rows.push(pendingRow(t("serverStatus")));
  } else if (probe.ok && probe.data.reachable) {
    const good = probe.data.status >= 200 && probe.data.status < 400;
    rows.push(sourceRow({
      name: t("serverStatus"),
      value: `HTTP ${probe.data.status} · ${fmtNum(probe.data.ms)} ms`,
      pillKind: good ? "live" : "err",
      pillText: good ? t("live") : t("review"),
      detail: probe.data.url ? esc(probe.data.url) : "",
      href: probe.data.url || `https://${report.host}/`,
      hrefTitle: t("openRespondedUrl"),
    }));
  } else {
    rows.push(sourceRow({
      name: t("serverStatus"),
      value: t("noResponse"),
      pillKind: "err",
      pillText: t("live"),
      detail: esc(probe.ok ? probe.data.error : probe.error),
      href: `https://${report.host}/`,
      hrefTitle: t("openSite"),
    }));
  }

  // DNS + IP geolocation
  const geo = s.serverGeo;
  if (!geo || pendingSet.has("serverGeo")) {
    rows.push(pendingRow(t("ipProvider")));
  } else if (geo.ok && geo.data.ip) {
    const g = geo.data;
    const lines = [];
    const isp = [g.isp, g.asn].filter(Boolean).join(" · ");
    if (isp) lines.push(esc(isp));
    const place = [g.city, g.region, g.country].filter(Boolean).join(", ");
    if (place) lines.push(esc(place));
    rows.push(sourceRow({
      name: t("ipProvider"),
      value: g.ip,
      pillKind: "live",
      pillText: t("dns"),
      detail: lines.join("<br>"),
      href: `https://ipinfo.io/${encodeURIComponent(g.ip)}`,
      hrefTitle: t("viewIp"),
    }));
  } else if (geo.ok) {
    rows.push(sourceRow({ name: t("ipProvider"), value: t("noARecord"), pillKind: "off", pillText: t("dns"), detail: esc(geo.data.note || "") }));
  } else {
    rows.push(sourceRow({ name: t("ipProvider"), value: t("error"), pillKind: "err", pillText: t("dns"), detail: esc(geo.error) }));
  }

  // RDAP (link to ICANN Lookup, which renders RDAP data as HTML)
  const rdap = s.rdap;
  const rdapHref = `https://lookup.icann.org/en/lookup?name=${encDomain}`;
  if (!rdap || pendingSet.has("rdap")) {
    rows.push(pendingRow(t("rdapRecord")));
  } else if (rdap.ok && rdap.data.supported === false) {
    rows.push(sourceRow({
      name: t("rdapRecord"),
      value: t("notAvailable"),
      pillKind: "off",
      pillText: t("rdap"),
      detail: esc(rdap.data.note || ""),
      href: rdapHref,
    }));
  } else if (rdap.ok) {
    const d = rdap.data;
    const kv = [];
    if (d.registrar) kv.push([t("registrar"), esc(d.registrar)]);
    if (d.created) kv.push([t("created"), esc(fmtDate(d.created))]);
    if (d.expires) kv.push([t("expires"), esc(fmtDate(d.expires))]);
    if (d.statuses && d.statuses.length) kv.push([t("status"), esc(d.statuses.slice(0, 3).join(", "))]);
    if (d.nameservers && d.nameservers.length) kv.push([t("nameservers"), esc(d.nameservers.slice(0, 4).join(", "))]);
    const detail = kv.length ? `<dl class="kv">${kv.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${v}</dd>`).join("")}</dl>` : "";
    rows.push(sourceRow({ name: t("rdapRecord"), pillKind: "live", pillText: t("rdap"), detail, href: rdapHref, hrefTitle: t("viewRdap") }));
  } else {
    rows.push(sourceRow({ name: t("rdapRecord"), value: t("error"), pillKind: "err", pillText: t("rdap"), detail: esc(rdap.error), href: rdapHref }));
  }

  // Wayback Machine
  const wb = s.wayback;
  const wbHref = `https://web.archive.org/web/*/${encDomain}`;
  if (!wb || pendingSet.has("wayback")) {
    rows.push(pendingRow(t("waybackMachine")));
  } else if (wb.ok && wb.data.found) {
    rows.push(sourceRow({
      name: t("waybackMachine"),
      value: wb.data.first ? wb.data.first.slice(0, 4) : "—",
      pillKind: "live",
      pillText: t("cdx"),
      detail: esc(t("firstCapture", [fmtCdx(wb.data.first), fmtCdx(wb.data.last)])),
      href: wbHref,
      hrefTitle: t("viewWayback"),
    }));
  } else if (wb.ok) {
    rows.push(sourceRow({ name: t("waybackMachine"), value: t("noCaptures"), pillKind: "off", pillText: t("cdx"), href: wbHref }));
  } else {
    rows.push(sourceRow({ name: t("waybackMachine"), value: t("error"), pillKind: "err", pillText: t("cdx"), detail: esc(wb.error), href: wbHref }));
  }

  return `<section class="card">
    <h3 class="section-title">${esc(t("serverDomain"))}</h3>
    ${rows.join("")}
  </section>`;
}

function lcpClass(value) {
  if (value === null) return "";
  return value <= 2500 ? "good" : value <= 4000 ? "warn" : "bad";
}

function inpClass(value) {
  if (value === null) return "";
  return value <= 200 ? "good" : value <= 500 ? "warn" : "bad";
}

function clsClass(value) {
  if (value === null) return "";
  return value <= 0.1 ? "good" : value <= 0.25 ? "warn" : "bad";
}

function metric(label, value, cls) {
  return `<div class="metric ${cls}">
    <div class="metric-label">${esc(label)}</div>
    <div class="metric-value">${value === null || value === undefined ? "—" : esc(value)}</div>
  </div>`;
}

function cruxCard(report) {
  const crux = report.sources.crux;
  let titlePill;
  let body;

  if (!crux || pendingSet.has("crux")) {
    titlePill = pill("off", t("consultingLower"));
    body = `<p class="muted" style="margin:0">${esc(t("consultingCrux"))}</p>`;
  } else if (!crux.ok) {
    titlePill = pill("err", t("error"));
    body = `<p class="muted" style="margin:0">${esc(crux.error)}</p>`;
  } else if (!crux.data.found) {
    titlePill = pill("off", t("noDataLower"));
    body = `<p class="muted" style="margin:0">${esc(t("cruxNoData"))}</p>`;
  } else {
    const d = crux.data;
    titlePill = pill("live", t("api"));
    const period = d.period && d.period.firstDate && d.period.lastDate
      ? ` · ${esc(fmtDate(d.period.firstDate))} ${esc(t("to"))} ${esc(fmtDate(d.period.lastDate))}`
      : "";
    body = `<div class="metrics">
        ${metric("LCP", d.lcp === null ? null : `${(d.lcp / 1000).toFixed(2)} s`, lcpClass(d.lcp))}
        ${metric("INP", d.inp === null ? null : `${Math.round(d.inp)} ms`, inpClass(d.inp))}
        ${metric("CLS", d.cls === null ? null : Number(d.cls).toFixed(3), clsClass(d.cls))}
      </div>
      <p class="hint">${esc(t("percentile75", [period]))}</p>`;
  }

  const psiLink = sourceLink(
    `https://pagespeed.web.dev/analysis?url=${encodeURIComponent(`https://${report.host}/`)}`,
    t("psiTitle")
  );
  return `<section class="card">
    <h3 class="section-title">${esc(t("cruxTitle"))} ${titlePill}<span class="title-link">${psiLink}</span></h3>
    ${body}
  </section>`;
}

function trafficCard(report) {
  const domain = encodeURIComponent(report.domain);
  return `<section class="card">
    <h3 class="section-title">${esc(t("trafficAudience"))} ${pill("off", t("paidOnly"))}</h3>
    <p class="muted" style="margin:0">${esc(t("trafficNote"))}</p>
    <div class="traffic-links">
      <a href="https://www.similarweb.com/website/${domain}/" target="_blank" rel="noopener noreferrer">Similarweb ↗</a>
      <a href="https://www.semrush.com/website/${domain}/overview/" target="_blank" rel="noopener noreferrer">Semrush ↗</a>
      <a href="https://ahrefs.com/traffic-checker/?input=${domain}&mode=subdomains" target="_blank" rel="noopener noreferrer">Ahrefs ↗</a>
    </div>
  </section>`;
}

/** Count sources that actually returned usable data, not just HTTP 200. */
function countWorkingSources(report) {
  const s = report.sources || {};
  const ranks = report.offline.ranks;
  const settled = (key) => !pendingSet.has(key);
  const checks = [
    report.offlineOnly ? Boolean(ranks.tranco) : Boolean(settled("tranco") && s.tranco && s.tranco.ok && s.tranco.data.rank),
    Boolean(ranks.umbrella),
    Boolean(ranks.majestic),
    Boolean(settled("radar") && s.radar && s.radar.ok && s.radar.data.ranked),
    Boolean(settled("openPageRank") && s.openPageRank && s.openPageRank.ok && s.openPageRank.data.found),
    Boolean(settled("crux") && s.crux && s.crux.ok && s.crux.data.found),
    Boolean(
      settled("rdap") &&
      s.rdap && s.rdap.ok && s.rdap.data.supported !== false &&
      (s.rdap.data.registrar || s.rdap.data.created || (s.rdap.data.nameservers && s.rdap.data.nameservers.length))
    ),
    Boolean(settled("wayback") && s.wayback && s.wayback.ok && s.wayback.data.found),
    Boolean(settled("serverGeo") && s.serverGeo && s.serverGeo.ok && s.serverGeo.data.ip),
    Boolean(settled("probe") && report.probe && report.probe.ok && report.probe.data.reachable),
  ];
  return checks.filter(Boolean).length;
}

function setContent(html) {
  // Parse the already-escaped HTML fragment and adopt the nodes instead of
  // assigning innerHTML directly.
  const doc = new DOMParser().parseFromString(html, "text/html");
  const nodes = Array.from(doc.body.childNodes, (node) => document.importNode(node, true));
  els.content.replaceChildren(...nodes);
}

function renderReport(report, options = {}) {
  currentReport = report;
  els.domain.textContent = report.domain;
  // Only show the subtitle when the visited host differs from the registrable
  // domain (for example addons.mozilla.org under mozilla.org).
  const showHost = Boolean(report.host && report.host !== report.domain);
  els.host.textContent = showHost ? report.host : "";
  els.host.hidden = !showHost;

  const cfg = report.configured || {};
  const parts = [heroCard(report), rankingsCard(report)];
  if (!report.offlineOnly) {
    parts.push(serverCard(report));
    if (cfg.crux) parts.push(cruxCard(report));
    if (cfg.radar || cfg.openPageRank || cfg.crux) parts.push(trafficCard(report));
  }
  const previousScroll = els.content.scrollTop;
  setContent(parts.join(""));
  els.content.scrollTop = options.preserveScroll ? previousScroll : 0;

  els.footer.hidden = false;
  els.updatedAt.textContent = t("updated", [fmtDate(report.generatedAt, true)]) + (report.fromCache ? ` · ${t("cache")}` : "");
  els.sourceCount.textContent = t("sourcesWithData", [countWorkingSources(report)]);

  const optionalCount = [!cfg.radar, !cfg.openPageRank, !cfg.crux].filter(Boolean).length;
  if (!report.offlineOnly && optionalCount) {
    els.optionalHint.textContent = `+ ${optionalCount} ${t(optionalCount === 1 ? "optionalSource" : "optionalSources")} · ${t("configure")}`;
    els.optionalBar.hidden = false;
  } else {
    els.optionalBar.hidden = true;
  }
}

// ---------------------------------------------------------------------------
// Copy report
// ---------------------------------------------------------------------------

function reportAsText(report) {
  const s = report.sources || {};
  const ranks = report.offline.ranks;
  const lines = [`CyberIndex — ${report.host}`, `${t("registrableDomain")} ${report.domain}`];
  if (report.offlineOnly) {
    lines.push(`Tranco (snapshot): ${ranks.tranco ? `#${fmtNum(ranks.tranco)}` : "—"}`);
  } else if (s.tranco && s.tranco.ok && s.tranco.data.rank) {
    lines.push(`Tranco: #${fmtNum(s.tranco.data.rank)} (${fmtDate(s.tranco.data.date)})`);
  }
  lines.push(`Cisco Umbrella: ${ranks.umbrella ? `#${fmtNum(ranks.umbrella)}` : "—"}`);
  lines.push(`Majestic Million: ${ranks.majestic ? `#${fmtNum(ranks.majestic)}` : "—"}`);
  if (report.offlineOnly) return lines.join("\n");

  if (s.radar && s.radar.ok && s.radar.data.ranked) {
    const d = s.radar.data;
    const val = typeof d.rank === "number" ? `#${fmtNum(d.rank)}` : d.bucket ? `Top ${d.bucket}` : "—";
    lines.push(`Cloudflare Radar: ${val}`);
  }
  if (s.openPageRank && s.openPageRank.ok && s.openPageRank.data.found) {
    lines.push(`Open PageRank: ${Number(s.openPageRank.data.score).toFixed(2)}/10`);
  }
  if (s.crux && s.crux.ok && s.crux.data.found) {
    const d = s.crux.data;
    lines.push(`CrUX (p75): LCP ${d.lcp === null ? "—" : `${(d.lcp / 1000).toFixed(2)} s`}, INP ${d.inp === null ? "—" : `${Math.round(d.inp)} ms`}, CLS ${d.cls === null ? "—" : Number(d.cls).toFixed(3)}`);
  }
  const probe = report.probe;
  if (probe && probe.ok) {
    lines.push(probe.data.reachable
      ? t("serverStatusText", [probe.data.status, fmtNum(probe.data.ms)])
      : t("serverStatusNoResponseText"));
  }
  if (s.serverGeo && s.serverGeo.ok && s.serverGeo.data.ip) {
    lines.push(t("ipText", [s.serverGeo.data.ip]) + (s.serverGeo.data.isp ? ` · ${s.serverGeo.data.isp}` : ""));
  }
  if (s.rdap && s.rdap.ok && s.rdap.data.supported !== false && s.rdap.data.registrar) {
    lines.push(`${t("registrar")}: ${s.rdap.data.registrar}`);
  }
  if (s.wayback && s.wayback.ok && s.wayback.data.found) {
    lines.push(t("waybackRange", [fmtCdx(s.wayback.data.first), fmtCdx(s.wayback.data.last)]));
  }
  return lines.join("\n");
}

async function copyReport() {
  if (!currentReport) return;
  const text = reportAsText(currentReport);
  let copied = false;
  try {
    await navigator.clipboard.writeText(text);
    copied = true;
  } catch (_) {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try {
      copied = document.execCommand("copy");
    } catch (_) {
      copied = false;
    }
    ta.remove();
  }
  const label = copied ? t("copied") : t("copyFailed");
  els.copy.title = label;
  els.copy.setAttribute("aria-label", label);
  els.copy.classList.toggle("copied", copied);
  setTimeout(() => {
    const idle = t("copyReport");
    els.copy.title = idle;
    els.copy.setAttribute("aria-label", idle);
    els.copy.classList.remove("copied");
  }, 1600);
}

// ---------------------------------------------------------------------------
// Data loading
// ---------------------------------------------------------------------------

function applyProgress(message) {
  if (message.kind === "partial" && message.report) {
    pendingSet = new Set(message.pending || []);
    renderReport(message.report, { preserveScroll: currentReport !== null });
  } else if (message.kind === "source" && currentReport) {
    const next = { ...currentReport, sources: { ...(currentReport.sources || {}) } };
    if (message.source === "probe") next.probe = message.value;
    else next.sources[message.source] = message.value;
    pendingSet.delete(message.source);
    renderReport(next, { preserveScroll: true });
  }
}

if (browser.runtime.onMessage && browser.runtime.onMessage.addListener) {
  browser.runtime.onMessage.addListener((message) => {
    if (!message || message.type !== "reportProgress" || message.host !== currentHost) return;
    if (message.requestId !== null && message.requestId !== undefined && message.requestId !== currentRequestId) return;
    applyProgress(message);
  });
}

async function load(force) {
  if (!currentHost || loading) return;
  loading = true;
  const requestId = ++loadSeq;
  currentRequestId = requestId;
  pendingSet = new Set();
  els.refresh.disabled = true;
  els.refresh.classList.add("spin");

  if (!force) {
    setContent(`<div class="loading"><span class="spinner"></span><span>${esc(t("preparing"))}</span></div>`);
  }

  try {
    const response = await browser.runtime.sendMessage({
      type: "getReport",
      host: currentHost,
      url: currentUrl,
      tabId: currentTabId,
      force,
      requestId,
    });
    if (requestId !== currentRequestId) return;
    if (!response || !response.ok) throw new Error((response && response.error) || t("noBackgroundResponse"));
    pendingSet = new Set();
    renderReport(response.report);
  } catch (err) {
    setContent(`<div class="card error-card">
      <p class="error-title">${esc(t("reportFailed"))}</p>
      <p class="muted">${esc(err && err.message ? err.message : String(err))}</p>
    </div>`);
  } finally {
    loading = false;
    els.refresh.disabled = false;
    els.refresh.classList.remove("spin");
  }
}

function setFavicon(tab) {
  const url = tab && tab.favIconUrl;
  const fallbackChar = currentHost ? currentHost.replace(/^www\./, "").charAt(0).toUpperCase() : "?";
  els.faviconFallback.textContent = fallbackChar;
  if (!url || !/^(https?:|data:image\/)/.test(url)) return;
  els.faviconImg.onload = () => {
    els.faviconImg.hidden = false;
    els.faviconFallback.hidden = true;
  };
  els.faviconImg.onerror = () => {
    els.faviconImg.hidden = true;
    els.faviconFallback.hidden = false;
  };
  els.faviconImg.src = url;
}

async function init() {
  const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
  let url = null;
  try {
    url = tab && tab.url ? new URL(tab.url) : null;
  } catch (_) {
    url = null;
  }

  if (!url || (url.protocol !== "http:" && url.protocol !== "https:")) {
    els.domain.textContent = t("unsupportedPage");
    els.host.textContent = "";
    els.host.hidden = true;
    setContent(`<div class="card empty-card">
      <p class="empty-title">${esc(t("onlyWebPages"))}</p>
      <p class="muted">${t("openHttp")}</p>
    </div>`);
    return;
  }

  currentHost = url.hostname;
  currentUrl = url.href;
  currentTabId = Number.isInteger(tab && tab.id) ? tab.id : null;
  els.domain.textContent = currentHost;
  els.host.textContent = "";
  els.host.hidden = true;
  setFavicon(tab);
  await load(false);
}

els.copy.addEventListener("click", copyReport);
els.refresh.addEventListener("click", () => load(true));

function openOptions() {
  browser.runtime.openOptionsPage();
}
els.openOptions.addEventListener("click", openOptions);
els.optionalHint.addEventListener("click", openOptions);

els.content.addEventListener("click", (event) => {
  const target = event.target instanceof Element ? event.target.closest('[data-action="options"]') : null;
  if (target) openOptions();
});

init().catch((err) => {
  setContent(`<div class="card error-card">
    <p class="error-title">${esc(t("initFailed"))}</p>
    <p class="muted">${esc(err && err.message ? err.message : String(err))}</p>
  </div>`);
});
