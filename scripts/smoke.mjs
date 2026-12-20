import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

const dist = resolve(process.cwd(), "dist");
const manifest = JSON.parse(readFileSync(resolve(dist, "manifest.json"), "utf8"));

function assertExists(rel, label) {
  const p = resolve(dist, rel);
  if (!existsSync(p)) {
    throw new Error(`Missing ${label}: ${rel}`);
  }
}

// icons
for (const size of Object.values(manifest.icons || {})) assertExists(size, "icon");
if (manifest.action?.default_icon) {
  for (const size of Object.values(manifest.action.default_icon)) assertExists(size, "action icon");
}

// pages/scripts
assertExists(manifest.action?.default_popup, "popup");
assertExists(manifest.options_page, "options page");
assertExists(manifest.background?.service_worker, "service worker");
for (const cs of manifest.content_scripts || []) {
  for (const js of cs.js || []) assertExists(js, "content script");
}

// rulesets
for (const r of manifest.declarative_net_request?.rule_resources || []) {
  assertExists(r.path, "ruleset");
}

// HTML files: no inline script tags or inline event handlers
const htmlFiles = ["index.html", "report.html", "options.html", "weekly.html", "warning.html"];
for (const f of htmlFiles) {
  const p = resolve(dist, f);
  if (!existsSync(p)) continue;
  const html = readFileSync(p, "utf8");
  if (/<script(?![^>]*\bsrc=)[^>]*>/i.test(html)) {
    throw new Error(`Inline script tag found in ${f}`);
  }
  if (/\son[a-z]+\s*=/i.test(html)) {
    throw new Error(`Inline event handler found in ${f}`);
  }
}

console.log("Smoke check passed:", manifest.name, manifest.version);
