import fs from "node:fs";
import os from "node:os";
import path from "node:path";

/** Must match the shipped skill names in [docs/skills-spec.md](../../../docs/skills-spec.md). */
export const AGENT_SKILL_NAMES = [
  "pw-convert-source",
  "pw-extract-powerwords",
  "pw-skills-overview",
  "pw-review-candidates",
  "pw-register-approved",
  "pw-search-powerwords",
] as const;

export type AgentSkillName = (typeof AGENT_SKILL_NAMES)[number];
export const AGENT_SKILL_FLAVORS = ["claude", "codex"] as const;
export type AgentSkillFlavor = (typeof AGENT_SKILL_FLAVORS)[number];
export type SkillsInstallTarget =
  | { mode: "project"; root: string }
  | { mode: "global"; home: string };

export type SkillLinkRow = {
  name: string;
  link_path: string;
  target_relative: string;
  target_resolved: string;
};

export type SkillsLinkResult = {
  status: "ok";
  source_repo_root: string;
  target_mode: SkillsInstallTarget["mode"];
  target_root: string;
  selected_agent: "all" | AgentSkillFlavor;
  claude?: SkillLinkRow[];
  codex?: SkillLinkRow[];
};

export type SkillStatusEntry = {
  flavor: "claude" | "codex";
  name: string;
  link_path: string;
  state:
    | "symlink_ok"
    | "missing"
    | "not_symlink"
    | "broken_symlink"
    | "unexpected_symlink_target";
  link_target?: string;
};

export type SkillsStatusResult = {
  status: "ok";
  source_repo_root: string;
  target_mode: SkillsInstallTarget["mode"];
  target_root: string;
  selected_agent: "all" | AgentSkillFlavor;
  entries: SkillStatusEntry[];
};

export type SkillsUnlinkResult = {
  status: "ok";
  source_repo_root: string;
  target_mode: SkillsInstallTarget["mode"];
  target_root: string;
  selected_agent: "all" | AgentSkillFlavor;
  removed: string[];
  skipped_missing: string[];
};

function selectedFlavors(agent: "all" | AgentSkillFlavor): AgentSkillFlavor[] {
  return agent === "all" ? [...AGENT_SKILL_FLAVORS] : [agent];
}

export function defaultSkillsInstallTarget(
  targetRoot?: string,
  globalInstall = false,
): SkillsInstallTarget {
  if (globalInstall) {
    return { mode: "global", home: os.homedir() };
  }
  return { mode: "project", root: path.resolve(targetRoot ?? process.cwd()) };
}

function installRoot(target: SkillsInstallTarget): string {
  return target.mode === "project" ? target.root : target.home;
}

function linkDirForTarget(
  target: SkillsInstallTarget,
  flavor: AgentSkillFlavor,
): string {
  const root = installRoot(target);
  return flavor === "claude"
    ? path.join(root, ".claude", "skills")
    : path.join(root, ".agents", "skills");
}

function assertSkillSourcesExist(sourceRoot: string): void {
  for (const name of AGENT_SKILL_NAMES) {
    const claudeMd = path.join(
      sourceRoot,
      "skills",
      "claude-code",
      name,
      "SKILL.md",
    );
    const codexMd = path.join(sourceRoot, "skills", "codex", name, "SKILL.md");
    if (!fs.existsSync(claudeMd)) {
      throw new Error(`missing skill file: ${claudeMd}`);
    }
    if (!fs.existsSync(codexMd)) {
      throw new Error(`missing skill file: ${codexMd}`);
    }
  }
}

function removeLinkIfSymlink(linkPath: string): void {
  if (!fs.existsSync(linkPath)) {
    return;
  }
  const st = fs.lstatSync(linkPath);
  if (st.isSymbolicLink()) {
    fs.unlinkSync(linkPath);
    return;
  }
  if (st.isDirectory()) {
    throw new Error(
      `refusing to replace a non-symlink directory with a skill link: ${linkPath}`,
    );
  }
  throw new Error(`refusing to replace a file with a skill link: ${linkPath}`);
}

function linkOne(
  sourceRoot: string,
  target: SkillsInstallTarget,
  flavor: AgentSkillFlavor,
  name: AgentSkillName,
): SkillLinkRow {
  const sourceDir =
    flavor === "claude"
      ? path.join(sourceRoot, "skills", "claude-code", name)
      : path.join(sourceRoot, "skills", "codex", name);
  const linkDir = linkDirForTarget(target, flavor);
  const linkPath = path.join(linkDir, name);
  fs.mkdirSync(linkDir, { recursive: true });
  removeLinkIfSymlink(linkPath);
  const rel = path.relative(path.dirname(linkPath), sourceDir);
  fs.symlinkSync(rel, linkPath, "dir");
  return {
    name,
    link_path: linkPath,
    target_relative: rel,
    target_resolved: sourceDir,
  };
}

export function linkAgentSkills(
  sourceRoot: string,
  target: SkillsInstallTarget = defaultSkillsInstallTarget(sourceRoot),
  agent: "all" | AgentSkillFlavor = "all",
): SkillsLinkResult {
  assertSkillSourcesExist(sourceRoot);
  const result: SkillsLinkResult = {
    status: "ok",
    source_repo_root: sourceRoot,
    target_mode: target.mode,
    target_root: installRoot(target),
    selected_agent: agent,
  };
  for (const flavor of selectedFlavors(agent)) {
    const rows: SkillLinkRow[] = [];
    for (const name of AGENT_SKILL_NAMES) {
      rows.push(linkOne(sourceRoot, target, flavor, name));
    }
    result[flavor] = rows;
  }
  return result;
}

export function unlinkAgentSkills(
  sourceRoot: string,
  target: SkillsInstallTarget = defaultSkillsInstallTarget(sourceRoot),
  agent: "all" | AgentSkillFlavor = "all",
): SkillsUnlinkResult {
  const removed: string[] = [];
  const skipped_missing: string[] = [];
  for (const flavor of selectedFlavors(agent)) {
    const linkDir = linkDirForTarget(target, flavor);
    for (const name of AGENT_SKILL_NAMES) {
      const linkPath = path.join(linkDir, name);
      if (!fs.existsSync(linkPath)) {
        skipped_missing.push(linkPath);
        continue;
      }
      const st = fs.lstatSync(linkPath);
      if (!st.isSymbolicLink()) {
        throw new Error(
          `refusing to remove non-symlink (unlink manually if intended): ${linkPath}`,
        );
      }
      fs.unlinkSync(linkPath);
      removed.push(linkPath);
    }
  }
  return {
    status: "ok",
    source_repo_root: sourceRoot,
    target_mode: target.mode,
    target_root: installRoot(target),
    selected_agent: agent,
    removed,
    skipped_missing,
  };
}

function statusOne(
  sourceRoot: string,
  target: SkillsInstallTarget,
  flavor: AgentSkillFlavor,
  name: AgentSkillName,
): SkillStatusEntry {
  const linkDir = linkDirForTarget(target, flavor);
  const linkPath = path.join(linkDir, name);
  const expectedTarget =
    flavor === "claude"
      ? path.join(sourceRoot, "skills", "claude-code", name)
      : path.join(sourceRoot, "skills", "codex", name);
  if (!fs.existsSync(linkPath)) {
    return {
      flavor,
      name,
      link_path: linkPath,
      state: "missing",
    };
  }
  const st = fs.lstatSync(linkPath);
  if (!st.isSymbolicLink()) {
    return {
      flavor,
      name,
      link_path: linkPath,
      state: "not_symlink",
    };
  }
  let linkTarget: string;
  try {
    linkTarget = fs.readlinkSync(linkPath);
  } catch {
    return {
      flavor,
      name,
      link_path: linkPath,
      state: "broken_symlink",
    };
  }
  const resolved = path.resolve(path.dirname(linkPath), linkTarget);
  const normalizedExpected = path.normalize(expectedTarget);
  const normalizedResolved = path.normalize(resolved);
  if (normalizedResolved !== normalizedExpected) {
    return {
      flavor,
      name,
      link_path: linkPath,
      state: "unexpected_symlink_target",
      link_target: linkTarget,
    };
  }
  return {
    flavor,
    name,
    link_path: linkPath,
    state: "symlink_ok",
    link_target: linkTarget,
  };
}

export function statusAgentSkills(
  sourceRoot: string,
  target: SkillsInstallTarget = defaultSkillsInstallTarget(sourceRoot),
  agent: "all" | AgentSkillFlavor = "all",
): SkillsStatusResult {
  const entries: SkillStatusEntry[] = [];
  for (const flavor of selectedFlavors(agent)) {
    for (const name of AGENT_SKILL_NAMES) {
      entries.push(statusOne(sourceRoot, target, flavor, name));
    }
  }
  return {
    status: "ok",
    source_repo_root: sourceRoot,
    target_mode: target.mode,
    target_root: installRoot(target),
    selected_agent: agent,
    entries,
  };
}
