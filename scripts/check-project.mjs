import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const skipped = new Set([".git", "node_modules", "dist", "coverage"]);
const files = [];
const failures = [];

async function walk(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (skipped.has(entry.name)) continue;
    const absolute = path.join(directory, entry.name);
    if (entry.isDirectory()) await walk(absolute);
    else files.push(absolute);
  }
}

await walk(root);
for (const file of files) {
  const relative = path.relative(root, file);
  if (relative === "package-lock.json") continue;
  const text = await readFile(file, "utf8");
  const lines = text.split("\n").length - (text.endsWith("\n") ? 1 : 0);
  if (lines >= 150) failures.push(`${relative}: ${lines} lines`);
}

const pkg = JSON.parse(await readFile(path.join(root, "package.json"), "utf8"));
const manifest = JSON.parse(await readFile(path.join(root, "manifest.json"), "utf8"));
const versions = JSON.parse(await readFile(path.join(root, "versions.json"), "utf8"));
if (Object.keys(pkg.dependencies ?? {}).join(",") !== "pdf-lib") failures.push("Runtime dependencies must contain only pdf-lib");
if (pkg.version !== manifest.version) failures.push("package.json and manifest.json versions differ");
if (manifest.isDesktopOnly !== true) failures.push("manifest.json must be desktop-only");
if (manifest.minAppVersion !== pkg.devDependencies.obsidian) failures.push("Obsidian API and minAppVersion differ");
if (versions[manifest.version] !== manifest.minAppVersion) failures.push("versions.json does not match the manifest");
await readFile(path.join(root, "main.js")).catch(() => failures.push("main.js is missing; run npm run build"));

for (const file of files.filter((item) => item.includes(`${path.sep}src${path.sep}`) && item.endsWith(".ts"))) {
  const text = await readFile(file, "utf8");
  if (/fetch\(|XMLHttpRequest|WebSocket|from\s+["']node:|\bbeta\b|@ts-ignore|@ts-expect-error/.test(text)) {
    failures.push(`${path.relative(root, file)}: forbidden runtime network, Node, beta, or suppression pattern`);
  }
}

if (failures.length) {
  console.error(failures.join("\n"));
  process.exitCode = 1;
} else {
  console.log(`Project checks passed for ${files.length} files.`);
}
