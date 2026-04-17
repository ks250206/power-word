import {
  lstatSync,
  mkdtempSync,
  mkdirSync,
  readlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  AGENT_SKILL_NAMES,
  defaultSkillsInstallTarget,
  linkAgentSkills,
  statusAgentSkills,
  unlinkAgentSkills,
} from "../src/agentSkills.js";

function writeMinimalSkillRepo(root: string): void {
  mkdirSync(path.join(root, "py", "src"), { recursive: true });
  writeFileSync(
    path.join(root, "py", "src", "power_word_backend.py"),
    "# test stub\n",
  );
  for (const name of AGENT_SKILL_NAMES) {
    const claudeDir = path.join(root, "skills", "claude-code", name);
    const codexDir = path.join(root, "skills", "codex", name);
    mkdirSync(claudeDir, { recursive: true });
    mkdirSync(codexDir, { recursive: true });
    writeFileSync(path.join(claudeDir, "SKILL.md"), `# ${name}\n`);
    writeFileSync(path.join(codexDir, "SKILL.md"), `# ${name}\n`);
  }
}

describe("agentSkills", () => {
  const prevCodeRoot = process.env.PW_CODE_ROOT;

  afterEach(() => {
    if (prevCodeRoot === undefined) {
      delete process.env.PW_CODE_ROOT;
    } else {
      process.env.PW_CODE_ROOT = prevCodeRoot;
    }
  });

  it("link creates symlinks and status reports symlink_ok", () => {
    const sourceRoot = mkdtempSync(path.join(tmpdir(), "pw-skills-src-"));
    writeMinimalSkillRepo(sourceRoot);

    const linked = linkAgentSkills(sourceRoot);
    expect(linked.source_repo_root).toBe(sourceRoot);
    expect(linked.target_root).toBe(sourceRoot);
    expect(linked.target_mode).toBe("project");
    expect(linked.claude).toHaveLength(AGENT_SKILL_NAMES.length);
    expect(linked.codex).toHaveLength(AGENT_SKILL_NAMES.length);

    for (const row of linked.claude ?? []) {
      expect(lstatSync(row.link_path).isSymbolicLink()).toBe(true);
      const target = readlinkSync(row.link_path);
      expect(path.resolve(path.dirname(row.link_path), target)).toBe(
        row.target_resolved,
      );
    }

    const st = statusAgentSkills(sourceRoot);
    expect(st.entries.every((e) => e.state === "symlink_ok")).toBe(true);
  });

  it("unlink removes symlinks; second unlink skips missing", () => {
    const sourceRoot = mkdtempSync(path.join(tmpdir(), "pw-skills-src-"));
    writeMinimalSkillRepo(sourceRoot);
    linkAgentSkills(sourceRoot);

    const first = unlinkAgentSkills(sourceRoot);
    expect(first.removed.length).toBe(AGENT_SKILL_NAMES.length * 2);
    expect(first.skipped_missing.length).toBe(0);

    const second = unlinkAgentSkills(sourceRoot);
    expect(second.removed.length).toBe(0);
    expect(second.skipped_missing.length).toBe(AGENT_SKILL_NAMES.length * 2);
  });

  it("link and status can target only one agent flavor", () => {
    const sourceRoot = mkdtempSync(path.join(tmpdir(), "pw-skills-one-"));
    writeMinimalSkillRepo(sourceRoot);

    const linked = linkAgentSkills(
      sourceRoot,
      defaultSkillsInstallTarget(sourceRoot),
      "codex",
    );
    expect(linked.selected_agent).toBe("codex");
    expect(linked.claude).toBeUndefined();
    expect(linked.codex).toHaveLength(AGENT_SKILL_NAMES.length);

    const st = statusAgentSkills(
      sourceRoot,
      defaultSkillsInstallTarget(sourceRoot),
      "codex",
    );
    expect(st.selected_agent).toBe("codex");
    expect(st.entries).toHaveLength(AGENT_SKILL_NAMES.length);
    expect(st.entries.every((e) => e.flavor === "codex")).toBe(true);
  });

  it("link can target another project root", () => {
    const sourceRoot = mkdtempSync(path.join(tmpdir(), "pw-skills-src-"));
    const targetRoot = mkdtempSync(path.join(tmpdir(), "pw-skills-target-"));
    writeMinimalSkillRepo(sourceRoot);

    const linked = linkAgentSkills(
      sourceRoot,
      defaultSkillsInstallTarget(targetRoot),
      "codex",
    );
    expect(linked.target_root).toBe(targetRoot);
    expect(
      lstatSync(
        path.join(targetRoot, ".agents", "skills", "pw-convert-source"),
      ).isSymbolicLink(),
    ).toBe(true);

    const st = statusAgentSkills(
      sourceRoot,
      defaultSkillsInstallTarget(targetRoot),
      "codex",
    );
    expect(st.entries.every((e) => e.state === "symlink_ok")).toBe(true);
  });

  it("link can target global home directories", () => {
    const sourceRoot = mkdtempSync(path.join(tmpdir(), "pw-skills-src-"));
    const fakeHome = mkdtempSync(path.join(tmpdir(), "pw-skills-home-"));
    writeMinimalSkillRepo(sourceRoot);

    const linked = linkAgentSkills(
      sourceRoot,
      { mode: "global", home: fakeHome },
      "claude",
    );
    expect(linked.target_mode).toBe("global");
    expect(linked.target_root).toBe(fakeHome);
    expect(
      lstatSync(
        path.join(fakeHome, ".claude", "skills", "pw-convert-source"),
      ).isSymbolicLink(),
    ).toBe(true);
  });
});
