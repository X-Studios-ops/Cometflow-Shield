import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";

const src = readFileSync(resolve("src/tracker/blocklist.ts"), "utf8");

// Parse entries: T("domain") for trackers, A("domain") for ads.
const trackerRe = /\bT\(\s*"([^"]+)"\s*\)/g;
const adRe = /\bA\(\s*"([^"]+)"\s*\)/g;
const trackers = [];
const ads = [];
for (const m of src.matchAll(trackerRe)) trackers.push(m[1]);
for (const m of src.matchAll(adRe)) ads.push(m[1]);

function makeRules(domains) {
  return domains.map((domain, i) => ({
    id: i + 1,
    priority: 1,
    action: { type: "block" },
    condition: {
      urlFilter: `||${domain}^`,
      resourceTypes: ["script", "xmlhttprequest", "image", "sub_frame", "ping", "other", "websocket", "font", "media"],
    },
  }));
}

mkdirSync(resolve("public/rules"), { recursive: true });
writeFileSync(resolve("public/rules/trackers.json"), JSON.stringify({ version: 2, rules: makeRules(trackers) }, null, 2));
writeFileSync(resolve("public/rules/ads.json"), JSON.stringify({ version: 2, rules: makeRules(ads) }, null, 2));
console.log("Generated", trackers.length, "tracker rules and", ads.length, "ad rules");
