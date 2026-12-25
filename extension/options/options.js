"use strict";

function t(key, subs) {
  return browser.i18n.getMessage(key, subs) || key;
}

// Firefox does not substitute __MSG_*__ in the options page embedded in
// about:addons, so localize every data-i18n node explicitly via browser.i18n.
function setLocalizedHtml(el, html) {
  const doc = new DOMParser().parseFromString(html, "text/html");
  el.replaceChildren(...Array.from(doc.body.childNodes, (node) => document.importNode(node, true)));
}

function applyLocale() {
  for (const el of document.querySelectorAll("[data-i18n]")) {
    setLocalizedHtml(el, t(el.dataset.i18n));
  }
  for (const el of document.querySelectorAll("[data-i18n-placeholder]")) {
    el.placeholder = t(el.dataset.i18nPlaceholder);
  }
}

const statusEl = document.getElementById("status");
const offlineOnly = document.getElementById("offlineOnly");

function setStatus(message, isError = false) {
  statusEl.textContent = message;
  statusEl.classList.toggle("error", isError);
}

async function load() {
  const stored = await browser.storage.local.get("settings");
  offlineOnly.checked = Boolean((stored.settings || {}).offlineOnly);
}

async function save() {
  try {
    await browser.storage.local.set({ settings: { offlineOnly: offlineOnly.checked } });
    const response = await browser.runtime.sendMessage({ type: "clearCache" });
    const removed = response && response.ok ? response.removed : 0;
    setStatus(t("savedAndCleared", [removed]));
  } catch (err) {
    setStatus(t("saveFailed", [err.message || err]), true);
  }
}

async function clearCache() {
  try {
    const response = await browser.runtime.sendMessage({ type: "clearCache" });
    if (!response || !response.ok) throw new Error((response && response.error) || t("unknownError"));
    setStatus(t("cacheCleared", [response.removed]));
  } catch (err) {
    setStatus(t("clearFailed", [err.message || err]), true);
  }
}

document.getElementById("save").addEventListener("click", save);
document.getElementById("clearCache").addEventListener("click", clearCache);

applyLocale();
load().catch((err) => setStatus(t("loadFailed", [err.message || err]), true));
