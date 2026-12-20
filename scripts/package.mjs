import { execFileSync } from "node:child_process";
import { createWriteStream, readdirSync, statSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import JSZip from "jszip";

const root = process.cwd();
const distDir = join(root, "dist");
const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const version = pkg.version;
const zipName = `cometflow-shield-${version}.zip`;
const zipPath = join(root, zipName);

// Build first.
console.log("Building...");
execFileSync("npm", ["run", "build"], { stdio: "inherit", cwd: root });

function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    const st = statSync(full);
    if (st.isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

const files = walk(distDir).filter((f) => !f.endsWith(".map") && !f.endsWith(".svg"));
const zip = new JSZip();
for (const file of files) {
  const rel = relative(distDir, file).split(sep).join("/");
  zip.file(rel, readFileSync(file));
}

const stream = createWriteStream(zipPath);
zip.generateNodeStream({ type: "nodebuffer", compression: "DEFLATE" })
  .pipe(stream)
  .on("finish", () => {
    const size = statSync(zipPath).size;
    console.log(`Created ${zipPath}`);
    console.log(`Size: ${size} bytes`);
    console.log(`Files: ${files.length}`);
  })
  .on("error", (err) => {
    console.error(err);
    process.exit(1);
  });
