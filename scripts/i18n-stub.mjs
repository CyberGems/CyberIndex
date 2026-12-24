#!/usr/bin/env node
/**
 * Minimal browser.i18n stub backed by the real _locales/<lang>/messages.json.
 * Used by the Node VM smoke tests and static previews so they exercise the
 * same keys and placeholder substitution as Firefox.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const EXT = path.join(ROOT, "extension");

export function makeI18n(lang = "en") {
  const file = path.join(EXT, "_locales", lang, "messages.json");
  const catalog = JSON.parse(fs.readFileSync(file, "utf8"));
  return {
    getUILanguage: () => (lang === "pt_BR" ? "pt-BR" : lang),
    getMessage(key, subs) {
      const entry = catalog[key];
      if (!entry) return "";
      let message = entry.message;
      const names = entry.placeholders ? Object.keys(entry.placeholders) : [];
      names.forEach((name, index) => {
        const value = subs && subs[index] !== undefined ? String(subs[index]) : "";
        message = message.replace(new RegExp(`\\$${name.toUpperCase()}\\$`, "g"), value);
      });
      return message;
    },
  };
}
