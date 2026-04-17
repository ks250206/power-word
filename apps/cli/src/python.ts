import { spawnSync } from "node:child_process";
import { pythonBackendPath, pythonExecutablePath } from "./paths.js";

/**
 * Python backend prints `{"status":"error","message":...}` to stdout on failure.
 * Third-party code may still write warnings (e.g. huggingface_hub) to stderr, so
 * prefer structured stdout over stderr when interpreting non-zero exit.
 */
function errorFromPythonProcess(stdout: string, stderr: string): Error {
  const out = stdout.trim();
  try {
    const parsed = JSON.parse(out) as { status?: string; message?: string };
    if (parsed?.status === "error" && typeof parsed.message === "string") {
      return new Error(parsed.message);
    }
  } catch {
    // not JSON or unexpected shape
  }
  return new Error(stderr.trim() || out || "python backend failed");
}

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
    throw errorFromPythonProcess(result.stdout, result.stderr);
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
    throw errorFromPythonProcess(result.stdout, result.stderr);
  }

  return JSON.parse(result.stdout.trim()) as T;
}
