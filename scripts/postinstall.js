"use strict";

const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");

const root = path.resolve(__dirname, "..");
const serverDir = path.join(root, "server");
const clientDir = path.join(root, "client");
const serverEntry = path.join(serverDir, "dist", "index.js");
const clientIndex = path.join(clientDir, "dist", "index.html");

function findFirst(paths) {
  for (const candidate of paths) {
    if (fs.existsSync(candidate)) return candidate;
  }
  return null;
}

function runNode(script, args, cwd, label) {
  if (!script) {
    console.error(`[postinstall] Could not find ${label}`);
    process.exit(1);
  }
  const result = spawnSync(process.execPath, [script, ...args], {
    cwd,
    stdio: "inherit",
  });
  if (result.status !== 0) {
    process.exit(result.status === null ? 1 : result.status);
  }
}

const prismaCli = findFirst([
  path.join(root, "node_modules", "prisma", "build", "index.js"),
  path.join(serverDir, "node_modules", "prisma", "build", "index.js"),
]);
const tsc = findFirst([
  path.join(root, "node_modules", "typescript", "bin", "tsc"),
  path.join(serverDir, "node_modules", "typescript", "bin", "tsc"),
]);
const vite = findFirst([
  path.join(root, "node_modules", "vite", "bin", "vite.js"),
  path.join(clientDir, "node_modules", "vite", "bin", "vite.js"),
]);

// The runtime imports @prisma/client, which requires a generated client.
runNode(prismaCli, ["generate"], serverDir, "prisma generate");

if (!fs.existsSync(serverEntry)) {
  runNode(tsc, ["-p", path.join(serverDir, "tsconfig.json")], serverDir, "typescript (server)");
}

if (!fs.existsSync(clientIndex)) {
  runNode(vite, ["build"], clientDir, "vite (client)");
}
