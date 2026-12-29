import path from "path";
import fs from "fs";
import { spawnSync } from "child_process";

// Stop the embedded PostgreSQL cluster started by scripts/db-start.ts.
// Used when the DB was started in a separate terminal and needs a clean stop.

const dataDir = path.resolve(__dirname, "..", ".pgdata");
const exe = process.platform === "win32" ? ".exe" : "";

const pkgByPlatform: Record<string, string> = {
  win32: "@embedded-postgres/windows-x64",
  darwin: process.arch === "arm64" ? "@embedded-postgres/darwin-arm64" : "@embedded-postgres/darwin-x64",
  linux: process.arch === "arm64" ? "@embedded-postgres/linux-arm64" : "@embedded-postgres/linux-x64",
};

const pkg = pkgByPlatform[process.platform];

if (!fs.existsSync(path.join(dataDir, "PG_VERSION"))) {
  console.log("[db] No embedded cluster found at", dataDir);
  process.exit(0);
}

if (!pkg) {
  console.error("[db] Unsupported platform for db:stop:", process.platform);
  process.exit(1);
}

let pkgDir = "";
try {
  pkgDir = path.dirname(require.resolve(`${pkg}/package.json`));
} catch {
  console.error(`[db] Cannot resolve ${pkg}. Is the dev database installed?`);
  process.exit(1);
}

const pgCtl = path.join(pkgDir, "native", "bin", `pg_ctl${exe}`);
const result = spawnSync(pgCtl, ["stop", "-D", dataDir, "-m", "fast"], {
  stdio: "inherit",
});

if (result.status === 0) {
  console.log("[db] Embedded PostgreSQL stopped.");
} else {
  console.log("[db] pg_ctl exited with status", result.status);
}
process.exit(result.status ?? 0);
