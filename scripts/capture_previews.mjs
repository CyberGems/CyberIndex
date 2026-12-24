#!/usr/bin/env node
/**
 * Capture the README popup screenshots with headless Chrome, cropping each to
 * the natural height of its content so there is no empty space at the bottom.
 *
 * Requires Google Chrome installed at the standard Windows path (override with
 * CHROME=/path/to/chrome). Usage:
 *   node scripts/capture_previews.mjs
 */

import { execFileSync } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CACHE = path.join(ROOT, "scripts", ".cache");
const DOCS = path.join(ROOT, "docs");
const CHROME = process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe";
const URL = pathToFileURL(path.join(CACHE, "preview.html")).href;

const MODES = [
  { name: "full", arg: "" },
  { name: "no-keys", arg: "--missing" },
  { name: "offline", arg: "--offline" },
  { name: "loading", arg: "--loading" },
  { name: "scrollable", arg: "--scrollable", fixedHeight: 540 },
];

function chrome(args) {
  return execFileSync(CHROME, ["--headless", "--disable-gpu", "--no-sandbox", "--hide-scrollbars", ...args], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  });
}

async function naturalHeight() {
  const html = (await fs.readFile(path.join(CACHE, "preview.html"), "utf8")).replace(
    "</body>",
    '<script>setTimeout(()=>{document.title="HEIGHT:"+Math.ceil(document.getElementById("app").getBoundingClientRect().height);},700);</script></body>'
  );
  const measure = path.join(CACHE, "measure.html");
  await fs.writeFile(measure, html, "utf8");
  const dom = chrome(["--window-size=400,2200", "--virtual-time-budget=1200", "--dump-dom", pathToFileURL(measure).href]);
  const m = dom.match(/HEIGHT:(\d+)/);
  if (!m) throw new Error("Could not measure popup height");
  return Number(m[1]);
}

await fs.mkdir(DOCS, { recursive: true });
for (const mode of MODES) {
  execFileSync(process.execPath, [path.join(ROOT, "scripts", "build_preview.mjs"), ...(mode.arg ? [mode.arg] : [])], { stdio: "pipe" });
  const height = (mode.fixedHeight || (await naturalHeight())) + 10;
  chrome([
    "--force-device-scale-factor=2",
    `--window-size=400,${height}`,
    "--virtual-time-budget=900",
    `--screenshot=${path.join(DOCS, `popup-${mode.name}.png`)}`,
    URL,
  ]);
  console.log(`[capture] docs/popup-${mode.name}.png (400x${height} @2x)`);
}
