import { execFileSync } from "node:child_process";
import { chmodSync, cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const tsrsPackageByVsceTarget = {
  "darwin-arm64": "darwin-arm64",
  "darwin-x64": "darwin-x64",
  "linux-arm64": "linux-arm64-gnu",
  "linux-x64": "linux-x64-gnu",
  "alpine-arm64": "linux-arm64-musl",
  "alpine-x64": "linux-x64-musl",
  "win32-arm64": "win32-arm64",
  "win32-x64": "win32-x64",
};

const root = join(import.meta.dirname, "..");
const target = process.argv[2] ?? `${process.platform}-${process.arch}`;
const tsrsPackage = tsrsPackageByVsceTarget[target];
if (!tsrsPackage) {
  console.error(`Unknown target "${target}". Use one of: ${Object.keys(tsrsPackageByVsceTarget).join(", ")}`);
  process.exit(1);
}

const { devDependencies } = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const spec = `@tsrs/${tsrsPackage}@${devDependencies.tsrs}`;

const work = mkdtempSync(join(tmpdir(), "vscode-tsrs-"));
try {
  const tarball = execFileSync("npm", ["pack", spec, "--silent", "--pack-destination", work], {
    encoding: "utf8",
  }).trim();
  execFileSync("tar", ["-xzf", join(work, tarball), "-C", work]);

  const tsdk = join(root, "tsdk");
  rmSync(tsdk, { recursive: true, force: true });
  cpSync(join(work, "package"), tsdk, { recursive: true });

  // The TypeScript 7 extension only starts an executable named tsgo; Windows packages already ship tsgo.exe.
  if (!target.startsWith("win32")) {
    const tsgo = join(tsdk, "tsgo");
    writeFileSync(tsgo, '#!/bin/sh\nexec "$(dirname "$0")/tsrs" "$@"\n');
    chmodSync(tsgo, 0o755);
  }
  console.log(`tsdk/ now holds ${spec}`);
} finally {
  rmSync(work, { recursive: true, force: true });
}
