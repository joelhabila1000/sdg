"use strict";

const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");

const root = path.resolve(__dirname, "..");
const serverEntry = path.join(root, "server", "dist", "index.js");
const clientIndex = path.join(root, "client", "dist", "index.html");

function run(args) {
  const result = spawnSync("npm", args, {
    cwd: root,
    stdio: "inherit",
    shell: process.platform === "win32",
  });
  if (result.status !== 0) {
    process.exit(result.status === null ? 1 : result.status);
  }
}

run(["run", "db:generate", "-w", "server"]);

if (!fs.existsSync(serverEntry) || !fs.existsSync(clientIndex)) {
  run(["run", "build", "-w", "server"]);
  run(["run", "build", "-w", "client"]);
}
