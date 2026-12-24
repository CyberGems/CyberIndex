#!/usr/bin/env node
/**
 * Minimal browser.i18n stub backed by the real _locales/<lang>/messages.json.
 * Mimics Firefox's two-step substitution: first replace $1, $2, ... in each
 * placeholder's content, then replace $NAME$ in the message. This catches
 * malformed placeholder content (e.g. "$1$" leaving a stray "$").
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
      const placeholders = entry.placeholders || {};
      for (const [name, def] of Object.entries(placeholders)) {
        let content = def.content || "";
        for (let i = 0; i < (subs ? subs.length : 0); i++) {
          content = content.split(`$${i + 1}`).join(subs[i] === undefined ? "" : String(subs[i]));
        }
        message = message.split(`$${name.toUpperCase()}$`).join(content);
      }
      return message;
    },
  };
}
