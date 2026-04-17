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
    const root = mkdtempSync(path.join(tmpdir(), "pw-skills-"));
    writeMinimalSkillRepo(root);

    const linked = linkAgentSkills(root);
    expect(linked.claude).toHaveLength(AGENT_SKILL_NAMES.length);
    expect(linked.codex).toHaveLength(AGENT_SKILL_NAMES.length);

    for (const row of linked.claude ?? []) {
      expect(lstatSync(row.link_path).isSymbolicLink()).toBe(true);
      const target = readlinkSync(row.link_path);
      expect(path.resolve(path.dirname(row.link_path), target)).toBe(
        row.target_resolved,
      );
    }

    const st = statusAgentSkills(root);
    expect(st.entries.every((e) => e.state === "symlink_ok")).toBe(true);
  });

  it("unlink removes symlinks; second unlink skips missing", () => {
    const root = mkdtempSync(path.join(tmpdir(), "pw-skills-"));
    writeMinimalSkillRepo(root);
    linkAgentSkills(root);

    const first = unlinkAgentSkills(root);
    expect(first.removed.length).toBe(AGENT_SKILL_NAMES.length * 2);
    expect(first.skipped_missing.length).toBe(0);

    const second = unlinkAgentSkills(root);
    expect(second.removed.length).toBe(0);
    expect(second.skipped_missing.length).toBe(AGENT_SKILL_NAMES.length * 2);
  });

  it("link and status can target only one agent flavor", () => {
    const root = mkdtempSync(path.join(tmpdir(), "pw-skills-one-"));
    writeMinimalSkillRepo(root);

    const linked = linkAgentSkills(root, "codex");
    expect(linked.selected_agent).toBe("codex");
    expect(linked.claude).toBeUndefined();
    expect(linked.codex).toHaveLength(AGENT_SKILL_NAMES.length);

    const st = statusAgentSkills(root, "codex");
    expect(st.selected_agent).toBe("codex");
    expect(st.entries).toHaveLength(AGENT_SKILL_NAMES.length);
    expect(st.entries.every((e) => e.flavor === "codex")).toBe(true);
  });
});
