"use strict";

const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");

const root = path.resolve(__dirname, "..");
const serverEntry = path.join(root, "server", "dist", "index.js");
const clientIndex = path.join(root, "client", "dist", "index.html");

if (fs.existsSync(serverEntry) && fs.existsSync(clientIndex)) {
  process.exit(0);
}

for (const workspace of ["server", "client"]) {
  const result = spawnSync("npm", ["run", "build", "-w", workspace], {
    cwd: root,
    stdio: "inherit",
    shell: process.platform === "win32",
  });
  if (result.status !== 0) {
    process.exit(result.status === null ? 1 : result.status);
  }
}
