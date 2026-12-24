#!/usr/bin/env node
/**
 * Guard for _locales parity and externalized strings.
 *
 * Checks that all six catalogs exist, share the same keys, have identical
 * placeholders in the same order, and that every placeholder's content is a
 * bare "$1", "$2", ... (a trailing "$" leaves stray dollars in Firefox).
 * Also verifies that every __MSG_key__ in manifest.json and every data-i18n
 * key in the HTML pages exists in the catalogs, and flags leftover Spanish
 * prose in extension source.
 *
 * Usage:
 *   node scripts/check-i18n.mjs
 */

import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const EXT = path.join(ROOT, "extension");
const LANGS = ["en", "es", "de", "fr", "it", "pt_BR"];
const PLACEHOLDER = /\$([A-Z0-9_]+)\$/g;

let failures = 0;
function check(name, cond, detail = "") {
  console.log(`${cond ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
  if (!cond) failures++;
}

const catalogs = {};
for (const lang of LANGS) {
  const file = path.join(EXT, "_locales", lang, "messages.json");
  try {
    catalogs[lang] = JSON.parse(await fs.readFile(file, "utf8"));
  } catch (err) {
    check(`catalog ${lang} parses`, false, err.message);
    catalogs[lang] = {};
  }
}

const enKeys = Object.keys(catalogs.en);
check("default_locale is en", JSON.parse(await fs.readFile(path.join(EXT, "manifest.json"), "utf8")).default_locale === "en");
check("English catalog is non-empty", enKeys.length > 100, `${enKeys.length} keys`);

for (const lang of LANGS) {
  const keys = Object.keys(catalogs[lang]);
  check(`${lang}: same key set as en`, keys.length === enKeys.length && enKeys.every((k) => k in catalogs[lang]));
  let placeholderMismatch = 0;
  let badContent = 0;
  for (const key of enKeys) {
    const enEntry = catalogs.en[key];
    const entry = catalogs[lang][key];
    if (!entry || typeof entry.message !== "string") {
      placeholderMismatch++;
      continue;
    }
    const enNames = [...enEntry.message.matchAll(PLACEHOLDER)].map((m) => m[1]);
    const names = [...entry.message.matchAll(PLACEHOLDER)].map((m) => m[1]);
    if (JSON.stringify(enNames) !== JSON.stringify(names)) placeholderMismatch++;
    const declared = Object.keys(entry.placeholders || {}).map((n) => n.toUpperCase());
    if (JSON.stringify(enNames) !== JSON.stringify(declared)) placeholderMismatch++;
    enNames.forEach((_, i) => {
      const name = declared[i].toLowerCase();
      const content = entry.placeholders[name]?.content;
      // Firefox substitutes $1, $2 ... inside content; a trailing "$" leaks a dollar sign.
      if (content !== `$${i + 1}`) badContent++;
    });
  }
  check(`${lang}: placeholders match en`, placeholderMismatch === 0, `${placeholderMismatch} mismatches`);
  check(`${lang}: placeholder content is $1..$N`, badContent === 0, `${badContent} malformed`);
  const empty = enKeys.filter((k) => !catalogs[lang][k] || !catalogs[lang][k].message?.trim());
  check(`${lang}: no empty messages`, empty.length === 0, empty.join(", "));
}

// Every __MSG_key__ in manifest and every data-i18n key in HTML must exist.
const manifest = await fs.readFile(path.join(EXT, "manifest.json"), "utf8");
const htmlFiles = [
  path.join(EXT, "popup", "popup.html"),
  path.join(EXT, "options", "options.html"),
];
const usedKeys = new Set();
for (const m of manifest.matchAll(/__MSG_([A-Za-z0-9_]+)__/g)) usedKeys.add(m[1]);
for (const file of htmlFiles) {
  const text = await fs.readFile(file, "utf8");
  for (const m of text.matchAll(/\bdata-i18n(?:-placeholder|-attr)?="([^"]*)"/g)) {
    const val = m[1];
    if (val.includes(":")) {
      for (const pair of val.split(",")) usedKeys.add(pair.split(":")[1].trim());
    } else {
      usedKeys.add(val);
    }
  }
}
const missingStatic = [...usedKeys].filter((key) => !(key in catalogs.en));
check("all __MSG__ / data-i18n keys exist", missingStatic.length === 0, missingStatic.join(", "));

// No leftover Spanish prose in extension source (excluding _locales).
const sourceFiles = [
  path.join(EXT, "manifest.json"),
  path.join(EXT, "background.js"),
  path.join(EXT, "popup", "popup.js"),
  path.join(EXT, "popup", "popup.html"),
  path.join(EXT, "options", "options.js"),
  path.join(EXT, "options", "options.html"),
];
const spanish = /[ÁÉÍÓÚáéíóúñ¿¡]/;
const dirty = [];
for (const file of sourceFiles) {
  const text = await fs.readFile(file, "utf8");
  if (spanish.test(text)) dirty.push(path.relative(ROOT, file));
}
check("no Spanish prose in extension source", dirty.length === 0, dirty.join(", "));

console.log(failures ? `\n${failures} failure(s)` : "\nAll i18n checks passed");
process.exit(failures ? 1 : 0);
