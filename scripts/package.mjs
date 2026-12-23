import { cp, mkdir, rm } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const output = path.join(root, "dist", "ink-on-pdf");
const files = ["main.js", "manifest.json", "styles.css", "versions.json", "README.md", "CHANGELOG.md", "TEST PLAN.md"];

await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
for (const file of files) await cp(path.join(root, file), path.join(output, file));
console.log(`Created ${path.relative(root, output)} with ${files.length} files.`);
