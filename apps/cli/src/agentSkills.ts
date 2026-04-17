import fs from "node:fs";
import path from "node:path";

/** Must match [docs/skills-spec.md](../../../docs/skills-spec.md) required skill names. */
export const AGENT_SKILL_NAMES = [
  "convert-source",
  "extract-powerwords",
  "review-candidates",
  "register-approved",
  "search-powerwords",
] as const;

export type AgentSkillName = (typeof AGENT_SKILL_NAMES)[number];

export type SkillLinkRow = {
  name: string;
  link_path: string;
  target_relative: string;
  target_resolved: string;
};

export type SkillsLinkResult = {
  status: "ok";
  repo_root: string;
  claude: SkillLinkRow[];
  codex: SkillLinkRow[];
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
  repo_root: string;
  entries: SkillStatusEntry[];
};

export type SkillsUnlinkResult = {
  status: "ok";
  repo_root: string;
  removed: string[];
  skipped_missing: string[];
};

function assertSkillSourcesExist(root: string): void {
  for (const name of AGENT_SKILL_NAMES) {
    const claudeMd = path.join(root, "skills", "claude-code", name, "SKILL.md");
    const codexMd = path.join(root, "skills", "codex", name, "SKILL.md");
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
  root: string,
  flavor: "claude" | "codex",
  name: AgentSkillName,
): SkillLinkRow {
  const sourceDir =
    flavor === "claude"
      ? path.join(root, "skills", "claude-code", name)
      : path.join(root, "skills", "codex", name);
  const linkDir =
    flavor === "claude"
      ? path.join(root, ".claude", "skills")
      : path.join(root, ".agents", "skills");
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

export function linkAgentSkills(root: string): SkillsLinkResult {
  assertSkillSourcesExist(root);
  const claude: SkillLinkRow[] = [];
  const codex: SkillLinkRow[] = [];
  for (const name of AGENT_SKILL_NAMES) {
    claude.push(linkOne(root, "claude", name));
    codex.push(linkOne(root, "codex", name));
  }
  return { status: "ok", repo_root: root, claude, codex };
}

export function unlinkAgentSkills(root: string): SkillsUnlinkResult {
  const removed: string[] = [];
  const skipped_missing: string[] = [];
  for (const flavor of ["claude", "codex"] as const) {
    const linkDir =
      flavor === "claude"
        ? path.join(root, ".claude", "skills")
        : path.join(root, ".agents", "skills");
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
  return { status: "ok", repo_root: root, removed, skipped_missing };
}

function statusOne(
  root: string,
  flavor: "claude" | "codex",
  name: AgentSkillName,
): SkillStatusEntry {
  const linkDir =
    flavor === "claude"
      ? path.join(root, ".claude", "skills")
      : path.join(root, ".agents", "skills");
  const linkPath = path.join(linkDir, name);
  const expectedTarget =
    flavor === "claude"
      ? path.join(root, "skills", "claude-code", name)
      : path.join(root, "skills", "codex", name);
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

export function statusAgentSkills(root: string): SkillsStatusResult {
  const entries: SkillStatusEntry[] = [];
  for (const name of AGENT_SKILL_NAMES) {
    entries.push(statusOne(root, "claude", name));
    entries.push(statusOne(root, "codex", name));
  }
  return { status: "ok", repo_root: root, entries };
}
