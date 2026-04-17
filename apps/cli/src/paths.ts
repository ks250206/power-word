import path from "node:path";
import { existsSync } from "node:fs";

export function codeRoot(): string {
  return path.resolve(import.meta.dirname, "../../..");
}

export function runtimeRoot(): string {
  return process.env.PW_ROOT ?? codeRoot();
}

export function dataDir(): string {
  return path.join(runtimeRoot(), "data");
}

export function tmpConvertedDir(): string {
  return path.join(runtimeRoot(), "tmp", "converted");
}

export function dbPath(): string {
  return path.join(dataDir(), "app.db");
}

export function pythonBackendPath(): string {
  return path.join(codeRoot(), "py", "src", "power_word_backend.py");
}

export function pythonExecutablePath(): string {
  const venvPython = path.join(codeRoot(), "py", ".venv", "bin", "python");
  return existsSync(venvPython) ? venvPython : "python3";
}
