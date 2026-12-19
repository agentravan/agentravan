// Vercel's build command for this project is `node unpack.js && next build`.
// File-upload deploys ship their own unpack step; for Git deploys there is
// nothing to unpack, so this is a safe no-op unless a `_parts/` folder exists.
const fs = require("node:fs");
const path = require("node:path");

const root = "_parts";
if (!fs.existsSync(root)) process.exit(0);

const walk = (d) =>
  fs.readdirSync(d).flatMap((n) => {
    const p = path.join(d, n);
    return fs.statSync(p).isDirectory() ? walk(p) : [p];
  });

const groups = {};
for (const f of walk(root)) {
  const m = f.split(path.sep).join("/").match(/^_parts\/(.+)\.part(\d+)$/);
  if (m) (groups[m[1]] ||= []).push([Number(m[2]), f]);
}
for (const [target, parts] of Object.entries(groups)) {
  parts.sort((a, b) => a[0] - b[0]);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, Buffer.concat(parts.map(([, f]) => fs.readFileSync(f))));
}
