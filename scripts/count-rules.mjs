import { readFileSync } from "node:fs";
import { resolve } from "node:path";

for (const name of ["trackers.json", "ads.json"]) {
  const data = JSON.parse(readFileSync(resolve("public/rules", name), "utf8"));
  console.log(name, data.rules.length);
}
