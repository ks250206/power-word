import path from "node:path";
import { existsSync } from "node:fs";

/**
 * Monorepo root (parent of `apps/`, `py/`). Works from both `src/` and `dist/src/`
 * at runtime so `../../..` vs `../../../..` does not need to differ.
 */
export function codeRoot(): string {
  let dir = import.meta.dirname;
  for (let i = 0; i < 24; i++) {
    const backend = path.join(dir, "py", "src", "power_word_backend.py");
    if (existsSync(backend)) {
      return dir;
    }
    const parent = path.dirname(dir);
    if (parent === dir) {
      break;
    }
    dir = parent;
  }
  throw new Error(
    "power-word repo root not found (py/src/power_word_backend.py)",
  );
}

/**
 * Repo root for `pw skills` (symlinks under `.claude/skills` / `.agents/skills`).
 * If `PW_CODE_ROOT` is set, it must contain `py/src/power_word_backend.py`
 * (used by tests and advanced setups).
 */
export function codeRootForAgentSkills(): string {
  const raw = process.env.PW_CODE_ROOT;
  if (raw !== undefined && raw.trim() !== "") {
    const resolved = path.resolve(raw);
    const marker = path.join(resolved, "py", "src", "power_word_backend.py");
    if (!existsSync(marker)) {
      throw new Error(
        `PW_CODE_ROOT must contain py/src/power_word_backend.py: ${resolved}`,
      );
    }
    return resolved;
  }
  return codeRoot();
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
