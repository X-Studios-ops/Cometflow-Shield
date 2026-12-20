import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { Resvg } from "@resvg/resvg-js";

// Single source SVG for all icon sizes.
const svg = readFileSync("public/icons/icon.svg", "utf8");

mkdirSync("public/icons", { recursive: true });
for (const size of [16, 32, 48, 128]) {
  const resvg = new Resvg(svg, { fitTo: { mode: "width", value: size } });
  const rendered = resvg.render();
  writeFileSync(`public/icons/icon${size}.png`, rendered.asPng());
  console.log("wrote icon", size);
}
