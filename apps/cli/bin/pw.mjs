#!/usr/bin/env node

import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const binDir = path.dirname(fileURLToPath(import.meta.url));
const entrypoint = path.join(binDir, "..", "src", "main.ts");
const tsxLoader = path.join(
  binDir,
  "..",
  "node_modules",
  "tsx",
  "dist",
  "loader.mjs",
);

const child = spawn(
  process.execPath,
  ["--import", tsxLoader, entrypoint, ...process.argv.slice(2)],
  {
    stdio: "inherit",
    env: process.env,
  },
);

child.on("error", (error) => {
  process.stderr.write(`${String(error)}\n`);
  process.exit(1);
});

child.on("exit", (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
    return;
  }
  process.exit(code ?? 1);
});
