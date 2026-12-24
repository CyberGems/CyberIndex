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

const nf = new Intl.NumberFormat("es-ES");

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
  return date.toLocaleDateString("es-ES", options);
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
  return `<a class="src-link" href="${esc(url)}" target="_blank" rel="noopener noreferrer" title="${esc(title || "Abrir la fuente")}" aria-label="${esc(title || "Abrir la fuente")}">↗</a>`;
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
        ${sourceLink(href, hrefTitle || `Abrir ${name} en la fuente`)}
      </span>
      ${valueHtml}
      ${pillHtml}
    </div>
    ${detailHtml}
  </div>`;
}

function pendingRow(name, text = "Consultando…") {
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
  const label = `Tendencia del ranking del ${fmtDate(firstDate)} al ${fmtDate(lastDate)}. Mejor posición #${fmtNum(min)}, peor #${fmtNum(max)}. Cuanto más alto está la línea, mejor posición.`;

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
    <div class="spark-range">mejor #${fmtNum(min)} · peor #${fmtNum(max)}</div>
  </div>`;
}

function deltaChip(d) {
  if (!d.days || d.history.length < 2) return '<span class="chip neutral">sin histórico</span>';
  if (d.delta === 0) return '<span class="chip neutral">sin cambios</span>';
  const period = `${d.days} ${d.days === 1 ? "día" : "días"}`;
  if (d.delta > 0) return `<span class="chip up">▲ ${fmtNum(d.delta)} en ${period}</span>`;
  return `<span class="chip down">▼ ${fmtNum(Math.abs(d.delta))} en ${period}</span>`;
}

function heroCard(report) {
  const tranco = report.sources.tranco;
  const ranks = report.offline.ranks;
  let main;

  if (report.offlineOnly) {
    main = `<div class="label">Ranking del sitio ${pill("snapshot", "sin red")}</div>
      <div class="rank-big ${ranks.tranco ? "" : "rank-none"}">${ranks.tranco ? `#${fmtNum(ranks.tranco)}` : "Sin ranking"}</div>
      <p class="hint">Modo sin red activo: solo se muestran los datos del snapshot offline.</p>`;
  } else if (!tranco && pendingSet.has("tranco")) {
    // Instant render: show the offline snapshot while the live rank is in flight.
    main = `<div class="hero-main">
      <div>
        <div class="label">Ranking del sitio ${pill("snapshot", "snapshot")}</div>
        <div class="rank-big ${ranks.tranco ? "" : "rank-none"}">${ranks.tranco ? `#${fmtNum(ranks.tranco)}` : "Consultando…"}</div>
        <div class="hero-meta">Consultando el ranking en vivo…</div>
      </div>
    </div>`;
  } else if (tranco && tranco.ok && tranco.data.rank) {
    const d = tranco.data;
    main = `<div class="hero-main">
      <div>
        <div class="label">Ranking del sitio ${pill("live", "en vivo")}</div>
        <div class="rank-big">#${fmtNum(d.rank)}</div>
        <div class="hero-meta">${esc(fmtDate(d.date))} ${deltaChip(d)}</div>
      </div>
      ${sparkline(d.history)}
    </div>`;
  } else if (tranco.ok) {
    main = `<div class="label">Ranking del sitio ${pill("live", "en vivo")}</div>
      <div class="rank-big rank-none">Sin ranking</div>
      <p class="hint">${esc(tranco.data.note || "Fuera del top 1.000.000 de Tranco")}</p>`;
  } else {
    main = `<div class="label">Ranking del sitio ${pill("err", "error")}</div>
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
    <p class="hint">Snapshot offline del top ${fmtNum(report.offline.meta.limit)} (${esc(fmtDate(report.offline.meta.generated))}). Tranco, Umbrella y Majestic usan metodologías distintas: sus posiciones no son comparables entre sí.</p>
  </section>`;
}

function offlineRow(name, rank, href, hrefTitle) {
  if (rank) {
    return sourceRow({ name, value: `#${fmtNum(rank)}`, pillKind: "snapshot", pillText: "snapshot", href, hrefTitle });
  }
  return sourceRow({
    name,
    value: "—",
    pillKind: "off",
    pillText: "snapshot",
    detail: "Fuera del top incluido en el snapshot offline.",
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
    rows.push(offlineRow("Tranco (snapshot)", ranks.tranco, SOURCE_HOME.tranco, "Abrir Tranco"));
  } else if (!s.tranco && pendingSet.has("tranco")) {
    rows.push(pendingRow("Tranco (en vivo)"));
  } else if (s.tranco && s.tranco.ok && s.tranco.data.rank) {
    rows.push(sourceRow({ name: "Tranco (en vivo)", value: `#${fmtNum(s.tranco.data.rank)}`, pillKind: "live", pillText: "API", href: trancoHref, hrefTitle: "Ver los datos en la API de Tranco (JSON)" }));
  } else if (s.tranco && s.tranco.ok) {
    rows.push(sourceRow({ name: "Tranco (en vivo)", value: "Fuera del top 1M", pillKind: "off", pillText: "API", href: trancoHref, hrefTitle: "Consultar en Tranco" }));
  } else {
    rows.push(sourceRow({ name: "Tranco (en vivo)", value: "Error", pillKind: "err", pillText: "API", detail: esc(s.tranco ? s.tranco.error : ""), href: SOURCE_HOME.tranco, hrefTitle: "Abrir Tranco" }));
  }

  rows.push(offlineRow("Cisco Umbrella", ranks.umbrella, SOURCE_HOME.umbrella, "Abrir la página oficial de Cisco Umbrella Popularity List"));
  rows.push(offlineRow("Majestic Million", ranks.majestic, SOURCE_HOME.majestic, "Abrir la página oficial de Majestic Million"));

  // Cloudflare Radar (only when a token is configured)
  if (!report.offlineOnly && cfg.radar) {
    const radar = s.radar;
    const radarHref = `https://radar.cloudflare.com/domains/domain/${encDomain}`;
    if (!radar || pendingSet.has("radar")) {
      rows.push(pendingRow("Cloudflare Radar"));
    } else if (radar.ok && !radar.data.ranked && !radar.data.missingKey) {
      rows.push(sourceRow({
        name: "Cloudflare Radar",
        value: "Sin datos",
        pillKind: "off",
        pillText: "token",
        detail: "El dominio no aparece en el ranking de Radar.",
        href: radarHref,
      }));
    } else if (radar.ok && radar.data.ranked) {
      const d = radar.data;
      const bucketNumber = Number(d.bucket);
      let value = "—";
      if (typeof d.rank === "number") value = `#${fmtNum(d.rank)}`;
      else if (d.bucket) value = Number.isFinite(bucketNumber) ? `Top ${fmtNum(bucketNumber)}` : String(d.bucket);
      const detail = [];
      if (d.categories && d.categories.length) detail.push(`Categorías: ${esc(d.categories.join(", "))}`);
      if (d.topLocations && d.topLocations.length) {
        detail.push(
          "Mejores países: " +
            d.topLocations
              .slice(0, 4)
              .map((loc) => `${esc(loc.name || loc.code)}${loc.rank ? ` (#${fmtNum(loc.rank)})` : ""}`)
              .join(", ")
        );
      }
      rows.push(sourceRow({
        name: "Cloudflare Radar",
        value,
        pillKind: "live",
        pillText: "token",
        detail: detail.join("<br>"),
        href: radarHref,
      }));
    } else if (!radar.ok) {
      rows.push(sourceRow({ name: "Cloudflare Radar", value: "Error", pillKind: "err", pillText: "token", detail: esc(radar.error), href: radarHref }));
    }
  }

  // Open PageRank (only when a key is configured)
  if (!report.offlineOnly && cfg.openPageRank) {
    const opr = s.openPageRank;
    if (!opr || pendingSet.has("openPageRank")) {
      rows.push(pendingRow("Open PageRank"));
    } else if (opr.ok && !opr.data.found && !opr.data.missingKey) {
      rows.push(sourceRow({ name: "Open PageRank", value: "Sin puntuación", pillKind: "off", pillText: "clave", href: SOURCE_HOME.openPageRank }));
    } else if (opr.ok && opr.data.found) {
      const d = opr.data;
      const parts = [];
      if (d.rank) parts.push(`Posición #${fmtNum(d.rank)}`);
      if (d.referringDomains) parts.push(`${fmtNum(d.referringDomains)} dominios enlazantes`);
      if (d.asOf) parts.push(`datos de ${fmtDate(d.asOf)}`);
      rows.push(sourceRow({
        name: "Open PageRank",
        value: `${Number(d.score).toFixed(2)}/10`,
        pillKind: "live",
        pillText: "clave",
        detail: esc(parts.join(" · ")),
        href: SOURCE_HOME.openPageRank,
        hrefTitle: "Abrir Open PageRank para consultar el dominio",
      }));
    } else if (!opr.ok) {
      rows.push(sourceRow({ name: "Open PageRank", value: "Error", pillKind: "err", pillText: "clave", detail: esc(opr.error), href: SOURCE_HOME.openPageRank }));
    }
  }

  return `<section class="card">
    <h3 class="section-title">Rankings y autoridad</h3>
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
    rows.push(pendingRow("Estado del servidor"));
  } else if (probe.ok && probe.data.reachable) {
    const good = probe.data.status >= 200 && probe.data.status < 400;
    rows.push(sourceRow({
      name: "Estado del servidor",
      value: `HTTP ${probe.data.status} · ${fmtNum(probe.data.ms)} ms`,
      pillKind: good ? "live" : "err",
      pillText: good ? "en vivo" : "revisar",
      detail: probe.data.url ? esc(probe.data.url) : "",
      href: probe.data.url || `https://${report.host}/`,
      hrefTitle: "Abrir la URL respondida en una pestaña nueva",
    }));
  } else {
    rows.push(sourceRow({
      name: "Estado del servidor",
      value: "Sin respuesta",
      pillKind: "err",
      pillText: "en vivo",
      detail: esc(probe.ok ? probe.data.error : probe.error),
      href: `https://${report.host}/`,
      hrefTitle: "Abrir el sitio en una pestaña nueva",
    }));
  }

  // DNS + IP geolocation
  const geo = s.serverGeo;
  if (!geo || pendingSet.has("serverGeo")) {
    rows.push(pendingRow("IP y proveedor"));
  } else if (geo.ok && geo.data.ip) {
    const g = geo.data;
    const lines = [];
    const isp = [g.isp, g.asn].filter(Boolean).join(" · ");
    if (isp) lines.push(esc(isp));
    const place = [g.city, g.region, g.country].filter(Boolean).join(", ");
    if (place) lines.push(esc(place));
    rows.push(sourceRow({
      name: "IP y proveedor",
      value: g.ip,
      pillKind: "live",
      pillText: "DNS",
      detail: lines.join("<br>"),
      href: `https://ipinfo.io/${encodeURIComponent(g.ip)}`,
      hrefTitle: "Ver detalles de esta IP en ipinfo.io",
    }));
  } else if (geo.ok) {
    rows.push(sourceRow({ name: "IP y proveedor", value: "Sin registro A", pillKind: "off", pillText: "DNS", detail: esc(geo.data.note || "") }));
  } else {
    rows.push(sourceRow({ name: "IP y proveedor", value: "Error", pillKind: "err", pillText: "DNS", detail: esc(geo.error) }));
  }

  // RDAP (link to ICANN Lookup, which renders RDAP data as HTML)
  const rdap = s.rdap;
  const rdapHref = `https://lookup.icann.org/en/lookup?name=${encDomain}`;
  if (!rdap || pendingSet.has("rdap")) {
    rows.push(pendingRow("Registro RDAP"));
  } else if (rdap.ok && rdap.data.supported === false) {
    rows.push(sourceRow({
      name: "Registro RDAP",
      value: "No disponible",
      pillKind: "off",
      pillText: "RDAP",
      detail: esc(rdap.data.note || ""),
      href: rdapHref,
    }));
  } else if (rdap.ok) {
    const d = rdap.data;
    const kv = [];
    if (d.registrar) kv.push(["Registrador", esc(d.registrar)]);
    if (d.created) kv.push(["Creado", esc(fmtDate(d.created))]);
    if (d.expires) kv.push(["Expira", esc(fmtDate(d.expires))]);
    if (d.statuses && d.statuses.length) kv.push(["Estado", esc(d.statuses.slice(0, 3).join(", "))]);
    if (d.nameservers && d.nameservers.length) kv.push(["Nameservers", esc(d.nameservers.slice(0, 4).join(", "))]);
    const detail = kv.length ? `<dl class="kv">${kv.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join("")}</dl>` : "";
    rows.push(sourceRow({ name: "Registro RDAP", pillKind: "live", pillText: "RDAP", detail, href: rdapHref, hrefTitle: "Ver el registro del dominio en ICANN Lookup (datos RDAP)" }));
  } else {
    rows.push(sourceRow({ name: "Registro RDAP", value: "Error", pillKind: "err", pillText: "RDAP", detail: esc(rdap.error), href: rdapHref }));
  }

  // Wayback Machine
  const wb = s.wayback;
  const wbHref = `https://web.archive.org/web/*/${encDomain}`;
  if (!wb || pendingSet.has("wayback")) {
    rows.push(pendingRow("Wayback Machine"));
  } else if (wb.ok && wb.data.found) {
    rows.push(sourceRow({
      name: "Wayback Machine",
      value: wb.data.first ? wb.data.first.slice(0, 4) : "—",
      pillKind: "live",
      pillText: "CDX",
      detail: `Primera captura: ${esc(fmtCdx(wb.data.first))} · Última: ${esc(fmtCdx(wb.data.last))}`,
      href: wbHref,
      hrefTitle: "Ver el calendario de capturas en Wayback Machine",
    }));
  } else if (wb.ok) {
    rows.push(sourceRow({ name: "Wayback Machine", value: "Sin capturas", pillKind: "off", pillText: "CDX", href: wbHref }));
  } else {
    rows.push(sourceRow({ name: "Wayback Machine", value: "Error", pillKind: "err", pillText: "CDX", detail: esc(wb.error), href: wbHref }));
  }

  return `<section class="card">
    <h3 class="section-title">Servidor y dominio</h3>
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
    titlePill = pill("off", "consultando");
    body = '<p class="muted" style="margin:0">Consultando métricas de CrUX…</p>';
  } else if (!crux.ok) {
    titlePill = pill("err", "error");
    body = `<p class="muted" style="margin:0">${esc(crux.error)}</p>`;
  } else if (!crux.data.found) {
    titlePill = pill("off", "sin datos");
    body = '<p class="muted" style="margin:0">CrUX no tiene datos de este origen. Solo incluye sitios con suficiente tráfico medido en Chrome.</p>';
  } else {
    const d = crux.data;
    titlePill = pill("live", "API");
    const period = d.period && d.period.firstDate && d.period.lastDate
      ? ` · ${esc(fmtDate(d.period.firstDate))} a ${esc(fmtDate(d.period.lastDate))}`
      : "";
    body = `<div class="metrics">
        ${metric("LCP", d.lcp === null ? null : `${(d.lcp / 1000).toFixed(2)} s`, lcpClass(d.lcp))}
        ${metric("INP", d.inp === null ? null : `${Math.round(d.inp)} ms`, inpClass(d.inp))}
        ${metric("CLS", d.cls === null ? null : Number(d.cls).toFixed(3), clsClass(d.cls))}
      </div>
      <p class="hint">Percentil 75 de usuarios reales de Chrome${period}.</p>`;
  }

  const psiLink = sourceLink(
    `https://pagespeed.web.dev/analysis?url=${encodeURIComponent(`https://${report.host}/`)}`,
    "Abrir este origen en PageSpeed Insights (datos CrUX y más)"
  );
  return `<section class="card">
    <h3 class="section-title">Rendimiento real (CrUX) ${titlePill}<span class="title-link">${psiLink}</span></h3>
    ${body}
  </section>`;
}

function trafficCard(report) {
  const domain = encodeURIComponent(report.domain);
  return `<section class="card">
    <h3 class="section-title">Tráfico y audiencia ${pill("off", "solo de pago")}</h3>
    <p class="muted" style="margin:0">Porcentaje de rebote, visitas, países de origen, fuentes de tráfico, palabras clave y sitios similares no tienen una base pública gratuita equivalente. Similarweb, Semrush, Ahrefs y DataForSEO los venden por API.</p>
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
  els.updatedAt.textContent = `Actualizado ${fmtDate(report.generatedAt, true)}${report.fromCache ? " · caché" : ""}`;
  els.sourceCount.textContent = `${countWorkingSources(report)} fuentes con datos`;

  const optionalCount = [!cfg.radar, !cfg.openPageRank, !cfg.crux].filter(Boolean).length;
  if (!report.offlineOnly && optionalCount) {
    els.optionalHint.textContent = `+ ${optionalCount} ${optionalCount === 1 ? "fuente opcional" : "fuentes opcionales"} · Configurar`;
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
  const lines = [`CyberIndex — ${report.host}`, `Dominio registrable: ${report.domain}`];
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
      ? `Estado del servidor: HTTP ${probe.data.status} · ${fmtNum(probe.data.ms)} ms`
      : "Estado del servidor: Sin respuesta");
  }
  if (s.serverGeo && s.serverGeo.ok && s.serverGeo.data.ip) {
    lines.push(`IP: ${s.serverGeo.data.ip}${s.serverGeo.data.isp ? ` · ${s.serverGeo.data.isp}` : ""}`);
  }
  if (s.rdap && s.rdap.ok && s.rdap.data.supported !== false && s.rdap.data.registrar) {
    lines.push(`Registrador: ${s.rdap.data.registrar}`);
  }
  if (s.wayback && s.wayback.ok && s.wayback.data.found) {
    lines.push(`Wayback Machine: ${fmtCdx(s.wayback.data.first)} a ${fmtCdx(s.wayback.data.last)}`);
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
  const label = copied ? "Copiado" : "No se pudo copiar";
  els.copy.title = label;
  els.copy.setAttribute("aria-label", label);
  els.copy.classList.toggle("copied", copied);
  setTimeout(() => {
    els.copy.title = "Copiar informe";
    els.copy.setAttribute("aria-label", "Copiar informe");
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
    setContent('<div class="loading"><span class="spinner"></span><span>Preparando datos…</span></div>');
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
    if (!response || !response.ok) throw new Error((response && response.error) || "Sin respuesta del background");
    pendingSet = new Set();
    renderReport(response.report);
  } catch (err) {
    setContent(`<div class="card error-card">
      <p class="error-title">No se pudo obtener el informe</p>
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
    els.domain.textContent = "Página no compatible";
    els.host.textContent = "";
    els.host.hidden = true;
    setContent(`<div class="card empty-card">
      <p class="empty-title">CyberIndex solo analiza páginas web</p>
      <p class="muted">Abre una dirección <code>http://</code> o <code>https://</code> y vuelve a pulsar el icono.</p>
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
    <p class="error-title">Error al iniciar</p>
    <p class="muted">${esc(err && err.message ? err.message : String(err))}</p>
  </div>`);
});
