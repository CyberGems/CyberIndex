"use strict";

function t(key, subs) {
  return browser.i18n.getMessage(key, subs) || key;
}

const fields = {
  radarToken: document.getElementById("radarToken"),
  openPageRankKey: document.getElementById("openPageRankKey"),
  cruxKey: document.getElementById("cruxKey"),
};

const statusEl = document.getElementById("status");
const showKeys = document.getElementById("showKeys");
const offlineOnly = document.getElementById("offlineOnly");

function setStatus(message, isError = false) {
  statusEl.textContent = message;
  statusEl.classList.toggle("error", isError);
}

async function load() {
  const stored = await browser.storage.local.get("settings");
  const settings = stored.settings || {};
  for (const [key, input] of Object.entries(fields)) {
    input.value = settings[key] || "";
  }
  offlineOnly.checked = Boolean(settings.offlineOnly);
}

async function save() {
  const settings = { offlineOnly: offlineOnly.checked };
  for (const [key, input] of Object.entries(fields)) {
    settings[key] = input.value.trim();
  }
  try {
    await browser.storage.local.set({ settings });
    // Any cached report may have been built with older keys.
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

showKeys.addEventListener("change", () => {
  const type = showKeys.checked ? "text" : "password";
  for (const input of Object.values(fields)) input.type = type;
});

load().catch((err) => setStatus(t("loadFailed", [err.message || err]), true));
