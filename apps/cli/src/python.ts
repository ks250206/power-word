import { spawnSync } from "node:child_process";
import { pythonBackendPath, pythonExecutablePath } from "./paths.js";

export function runPythonBackend(args: string[]): string {
  const result = spawnSync(
    pythonExecutablePath(),
    [pythonBackendPath(), ...args],
    {
      encoding: "utf8",
      env: process.env,
    },
  );

  if (result.status !== 0) {
    throw new Error(
      result.stderr.trim() || result.stdout.trim() || "python backend failed",
    );
  }

  return result.stdout.trim();
}

export function runPythonBackendJson<T>(args: string[]): T {
  return JSON.parse(runPythonBackend(args)) as T;
}

export function runPythonBackendJsonWithStdin<T>(
  args: string[],
  stdin: string,
): T {
  const result = spawnSync(
    pythonExecutablePath(),
    [pythonBackendPath(), ...args],
    {
      encoding: "utf8",
      input: stdin,
      env: process.env,
    },
  );

  if (result.status !== 0) {
    throw new Error(
      result.stderr.trim() || result.stdout.trim() || "python backend failed",
    );
  }

  return JSON.parse(result.stdout.trim()) as T;
}
