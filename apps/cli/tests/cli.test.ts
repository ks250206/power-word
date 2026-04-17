import {
  mkdtempSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  readlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { beforeEach, describe, expect, it } from "vitest";
import { AGENT_SKILL_NAMES } from "../src/agentSkills.js";
import { openDatabase } from "../src/db.js";
import { extractLimit, mergeHybrid, runCli } from "../src/cli.js";

function writeMinimalRepoWithSkills(root: string): void {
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

function captureStdout(): { chunks: string[]; restore: () => void } {
  const chunks: string[] = [];
  const write = process.stdout.write.bind(process.stdout);
  process.stdout.write = ((chunk: string | Uint8Array) => {
    chunks.push(String(chunk));
    return true;
  }) as typeof process.stdout.write;
  return {
    chunks,
    restore: () => {
      process.stdout.write = write;
    },
  };
}

function repoRootFromTestFile(): string {
  return path.resolve(import.meta.dirname, "../../..");
}

describe("pw cli", () => {
  beforeEach(() => {
    const root = mkdtempSync(path.join(tmpdir(), "pw-root-"));
    mkdirSync(path.join(root, "data"), { recursive: true });
    mkdirSync(path.join(root, "tmp"), { recursive: true });
    process.env.PW_ROOT = root;
  });

  it("prints usage for --help", async () => {
    const capture = captureStdout();
    const code = await runCli(["--help"]);
    capture.restore();

    expect(code).toBe(0);
    const out = capture.chunks.join("");
    expect(out).toContain("Structured term dictionary");
    expect(out).toContain("pw convert");
    expect(out).toContain("pw search keyword");
    expect(out).toContain("pw stats");
    expect(out).toContain("pw skills link");
  });

  it("prints usage when argv contains pnpm-style separator before --help", async () => {
    const capture = captureStdout();
    const code = await runCli(["--", "--help"]);
    capture.restore();

    expect(code).toBe(0);
    expect(capture.chunks.join("")).toContain("pw convert");
  });

  it("bin entrypoint links codex skills with prefixed names without relying on dist", () => {
    const repoRoot = repoRootFromTestFile();
    const binPath = path.join(repoRoot, "apps", "cli", "bin", "pw.mjs");
    const codeRoot = mkdtempSync(path.join(tmpdir(), "pw-bin-code-"));
    const runtimeRoot = mkdtempSync(path.join(tmpdir(), "pw-bin-runtime-"));
    writeMinimalRepoWithSkills(codeRoot);
    mkdirSync(path.join(runtimeRoot, "data"), { recursive: true });
    mkdirSync(path.join(runtimeRoot, "tmp"), { recursive: true });

    const linked = spawnSync(
      process.execPath,
      [binPath, "skills", "link", "--agent", "codex"],
      {
        cwd: repoRoot,
        env: {
          ...process.env,
          PW_CODE_ROOT: codeRoot,
          PW_ROOT: runtimeRoot,
        },
        encoding: "utf8",
      },
    );

    expect(linked.status).toBe(0);
    expect(linked.stdout).toContain("pw-convert-source");
    expect(linked.stdout).toContain("pw-search-powerwords");

    const codexLinks = readdirSync(path.join(codeRoot, ".agents", "skills"));
    expect(codexLinks.sort()).toEqual([...AGENT_SKILL_NAMES].sort());
    const linkTarget = readlinkSync(
      path.join(codeRoot, ".agents", "skills", "pw-convert-source"),
    );
    expect(linkTarget).toContain("skills/codex/pw-convert-source");

    const unlinked = spawnSync(
      process.execPath,
      [binPath, "skills", "unlink", "--agent", "codex"],
      {
        cwd: repoRoot,
        env: {
          ...process.env,
          PW_CODE_ROOT: codeRoot,
          PW_ROOT: runtimeRoot,
        },
        encoding: "utf8",
      },
    );

    expect(unlinked.status).toBe(0);
  });

  it("converts text files and returns metadata", async () => {
    const dir = mkdtempSync(path.join(tmpdir(), "pw-convert-"));
    const input = path.join(dir, "sample.txt");
    writeFileSync(input, "alpha beta");

    const capture = captureStdout();
    const code = await runCli(["convert", input]);
    capture.restore();

    expect(code).toBe(0);
    const result = JSON.parse(capture.chunks.join(""));
    expect(result.status).toBe("converted");
    const converted = readFileSync(result.converted_text_path, "utf8");
    expect(converted).toContain("alpha beta");
  });

  it("registers an entry and finds it with keyword search", async () => {
    const dir = mkdtempSync(path.join(tmpdir(), "pw-register-"));
    const source = path.join(dir, "sample.txt");
    writeFileSync(source, "source body");

    const convertCapture = captureStdout();
    await runCli(["convert", source]);
    convertCapture.restore();
    const convertResult = JSON.parse(convertCapture.chunks.join(""));

    const registerInput = path.join(dir, "entry.json");
    writeFileSync(
      registerInput,
      JSON.stringify({
        source_document_id: convertResult.source_document_id,
        term: "学術的波及効果",
        normalized_term: "学術的波及効果",
        category: "impact",
        meaning_summary: "研究成果の波及を示す語",
        meaning_detailed: "成果の外部展開や寄与を示す。",
        examples: [
          { context_type: "background", sentence: "背景文です。" },
          { context_type: "significance", sentence: "意義文です。" },
          { context_type: "novelty", sentence: "独自性文です。" },
          { context_type: "methodology", sentence: "方法文です。" },
          { context_type: "impact", sentence: "波及効果文です。" },
        ],
      }),
    );

    const registerCapture = captureStdout();
    const registerCode = await runCli(["register", "--input", registerInput]);
    registerCapture.restore();

    expect(registerCode).toBe(0);
    const registered = JSON.parse(registerCapture.chunks.join("")) as {
      status: string;
      embedding: { status: string; message?: string };
    };
    expect(registered.status).toBe("created");
    expect(registered.embedding).toBeDefined();
    expect(registered.embedding.status).toMatch(
      /embedded|skipped_existing|error/,
    );

    const searchCapture = captureStdout();
    const searchCode = await runCli(["search", "keyword", "波及"]);
    searchCapture.restore();

    expect(searchCode).toBe(0);
    expect(searchCapture.chunks.join("")).toContain("学術的波及効果");
  });

  it("returns an error for similar when embedding is missing", async () => {
    const capture = captureStdout();
    const code = await runCli(["similar", "missing-entry"]);
    capture.restore();

    expect(code).toBe(1);
    expect(JSON.parse(capture.chunks.join("")).message).toContain(
      "embedding not found",
    );
  });

  it("prints category stats with zero entries", async () => {
    const capture = captureStdout();
    const code = await runCli(["stats"]);
    capture.restore();

    expect(code).toBe(0);
    const out = capture.chunks.join("");
    expect(out).toContain("PW_ROOT:");
    expect(out).toContain("Database:");
    expect(out).toContain("No entries");
    expect(out).toContain("0");

    const jsonCapture = captureStdout();
    const jsonCode = await runCli(["stats", "--json"]);
    jsonCapture.restore();
    expect(jsonCode).toBe(0);
    const emptyJson = JSON.parse(jsonCapture.chunks.join("")) as {
      by_category: Record<string, number>;
      total_entries: number;
      pw_root: string;
      database_path: string;
    };
    expect(emptyJson.by_category).toEqual({});
    expect(emptyJson.total_entries).toBe(0);
    expect(emptyJson.pw_root.length).toBeGreaterThan(0);
    expect(emptyJson.database_path).toContain("app.db");
  });

  it("prints stats by category after register-batch", async () => {
    const dir = mkdtempSync(path.join(tmpdir(), "pw-stats-"));
    const source = path.join(dir, "sample.txt");
    writeFileSync(source, "body");

    const convertCapture = captureStdout();
    await runCli(["convert", source]);
    convertCapture.restore();
    const convertResult = JSON.parse(convertCapture.chunks.join(""));

    const fiveExamples = [
      { context_type: "background", sentence: "背景文です。" },
      { context_type: "significance", sentence: "意義文です。" },
      { context_type: "novelty", sentence: "独自性文です。" },
      { context_type: "methodology", sentence: "方法文です。" },
      { context_type: "impact", sentence: "波及効果文です。" },
    ];

    const mkEntry = (category: string, term: string) => ({
      source_document_id: convertResult.source_document_id,
      term,
      normalized_term: term,
      category,
      meaning_summary: "要約",
      meaning_detailed: "詳細",
      examples: fiveExamples,
    });

    const batchPath = path.join(dir, "batch.json");
    writeFileSync(
      batchPath,
      JSON.stringify([
        mkEntry("impact", "学術的波及効果"),
        mkEntry("novelty", "独自の着想"),
      ]),
    );

    const registerCapture = captureStdout();
    const registerCode = await runCli(["register-batch", "--input", batchPath]);
    registerCapture.restore();
    expect(registerCode).toBe(0);

    const statsCapture = captureStdout();
    const code = await runCli(["stats"]);
    statsCapture.restore();

    expect(code).toBe(0);
    const text = statsCapture.chunks.join("");
    expect(text).toContain("PW_ROOT:");
    expect(text).toContain("impact");
    expect(text).toContain("novelty");
    expect(text).toContain("total");

    const jsonCapture = captureStdout();
    const jsonCode = await runCli(["stats", "--json"]);
    jsonCapture.restore();

    expect(jsonCode).toBe(0);
    const parsed = JSON.parse(jsonCapture.chunks.join("")) as {
      by_category: Record<string, number>;
      total_entries: number;
      pw_root: string;
      database_path: string;
    };
    expect(parsed.total_entries).toBe(2);
    expect(parsed.by_category.impact).toBe(1);
    expect(parsed.by_category.novelty).toBe(1);
    expect(parsed.pw_root.length).toBeGreaterThan(0);
  });

  it("parses --limit and rejects invalid values", () => {
    expect(extractLimit(["--limit", "1", "--json"])).toEqual({
      limit: 1,
      rest: ["--json"],
    });
    expect(() => extractLimit(["--limit", "0"])).toThrow(/integer/);
    expect(() => extractLimit(["--limit", "501"])).toThrow(/integer/);
    expect(() => extractLimit(["--limit"])).toThrow();
    expect(() => extractLimit(["--limit", "--json"])).toThrow();
    expect(() => extractLimit(["--limit", "1", "--limit", "2"])).toThrow(
      /duplicate/,
    );
  });

  it("limits keyword search results with --limit", async () => {
    const dir = mkdtempSync(path.join(tmpdir(), "pw-limit-"));
    const source = path.join(dir, "sample.txt");
    writeFileSync(source, "body");

    const convertCapture = captureStdout();
    await runCli(["convert", source]);
    convertCapture.restore();
    const convertResult = JSON.parse(convertCapture.chunks.join(""));

    const fiveExamples = [
      { context_type: "background", sentence: "背景文です。" },
      { context_type: "significance", sentence: "意義文です。" },
      { context_type: "novelty", sentence: "独自性文です。" },
      { context_type: "methodology", sentence: "方法文です。" },
      { context_type: "impact", sentence: "波及効果文です。" },
    ];

    const mkEntry = (category: string, term: string) => ({
      source_document_id: convertResult.source_document_id,
      term,
      normalized_term: term,
      category,
      meaning_summary: "要約",
      meaning_detailed: "詳細",
      examples: fiveExamples,
    });

    const batchPath = path.join(dir, "batch.json");
    writeFileSync(
      batchPath,
      JSON.stringify([
        mkEntry("impact", "学術的波及効果"),
        mkEntry("novelty", "独自の着想"),
      ]),
    );

    const registerCapture = captureStdout();
    await runCli(["register-batch", "--input", batchPath]);
    registerCapture.restore();

    const fullCapture = captureStdout();
    const fullCode = await runCli(["search", "keyword", "要約", "--json"]);
    fullCapture.restore();
    expect(fullCode).toBe(0);
    const fullRows = JSON.parse(fullCapture.chunks.join("")) as unknown[];
    expect(fullRows).toHaveLength(2);

    const limitedCapture = captureStdout();
    const limitedCode = await runCli([
      "search",
      "keyword",
      "要約",
      "--json",
      "--limit",
      "1",
    ]);
    limitedCapture.restore();
    expect(limitedCode).toBe(0);
    const limitedRows = JSON.parse(limitedCapture.chunks.join("")) as unknown[];
    expect(limitedRows).toHaveLength(1);
  });

  it("db init --force recreates an empty database", async () => {
    const database = openDatabase();
    database.exec(`
      INSERT INTO source_documents (
        id, source_path, original_filename, checksum, converted_text_path,
        imported_at, converter_name, converter_version
      ) VALUES (
        'src-1', '/tmp/source.txt', 'source.txt', 'abc', '/tmp/converted.txt',
        '2026-01-01T00:00:00Z', 'test', '1'
      );
      INSERT INTO powerword_entries (
        id, term, normalized_term, category, meaning_summary, meaning_detailed,
        search_text, source_document_id, status, created_at, updated_at
      ) VALUES (
        'entry-1', '語', '語', 'impact', '要約', '詳細',
        '語 要約 詳細', 'src-1', 'active',
        '2026-01-01T00:00:00Z', '2026-01-01T00:00:00Z'
      );
    `);
    database.close();

    const capture = captureStdout();
    const code = await runCli(["db", "init", "--force"]);
    capture.restore();

    expect(code).toBe(0);
    const result = JSON.parse(capture.chunks.join("")) as {
      status: string;
      removed_existing: boolean;
      stats: {
        source_documents: number;
        powerword_entries: number;
        powerword_examples: number;
        powerword_embeddings: number;
      };
    };
    expect(result.status).toBe("ok");
    expect(result.removed_existing).toBe(true);
    expect(result.stats).toEqual({
      source_documents: 0,
      powerword_entries: 0,
      powerword_examples: 0,
      powerword_embeddings: 0,
    });
  });

  it("db init requires --force", async () => {
    const capture = captureStdout();
    const code = await runCli(["db", "init"]);
    capture.restore();

    expect(code).toBe(1);
    expect(JSON.parse(capture.chunks.join("")).message).toContain(
      "usage: pw db init --force",
    );
  });

  it("merges hybrid results by entry id with normalized weighted scores", () => {
    const merged = mergeHybrid(
      [
        {
          entry_id: "a",
          term: "A",
          category: "impact",
          meaning_summary: "keyword",
          example: "example-a",
          score: 100,
        },
      ],
      [
        {
          entry_id: "a",
          term: "A",
          category: "impact",
          meaning_summary: "vector",
          example: "example-a",
          score: 0.75,
        },
        {
          entry_id: "b",
          term: "B",
          category: "novelty",
          meaning_summary: "vector-only",
          example: "example-b",
          score: 0.5,
        },
      ],
    );

    expect(merged).toHaveLength(2);
    expect(merged[0].entry_id).toBe("a");
    // kMax=100, vMax=0.75 → a: 0.5*1 + 0.5*1 = 1; b: 0 + 0.5*(0.5/0.75)
    expect(merged[0].score).toBe(1);
    expect(merged[1].entry_id).toBe("b");
    expect(merged[1].score).toBeCloseTo(1 / 3, 6);
  });

  it("hybrid merge lets a strong vector leg outrank weak keyword when normalized", () => {
    const merged = mergeHybrid(
      [
        {
          entry_id: "a",
          term: "A",
          category: "impact",
          meaning_summary: "kw-a",
          example: "ex",
          score: 200,
        },
        {
          entry_id: "b",
          term: "B",
          category: "novelty",
          meaning_summary: "kw-b",
          example: "ex",
          score: 5,
        },
      ],
      [
        {
          entry_id: "a",
          term: "A",
          category: "impact",
          meaning_summary: "vec-a",
          example: "ex",
          score: 0.01,
        },
        {
          entry_id: "b",
          term: "B",
          category: "novelty",
          meaning_summary: "vec-b",
          example: "ex",
          score: 0.99,
        },
      ],
    );

    expect(merged[0].entry_id).toBe("b");
    expect(merged[1].entry_id).toBe("a");
  });

  it("pw skills link uses PW_CODE_ROOT and does not require a database", async () => {
    const root = mkdtempSync(path.join(tmpdir(), "pw-cli-skills-"));
    writeMinimalRepoWithSkills(root);
    const prevCodeRoot = process.env.PW_CODE_ROOT;
    process.env.PW_CODE_ROOT = root;
    try {
      const capture = captureStdout();
      const code = await runCli(["skills", "link"]);
      capture.restore();
      expect(code).toBe(0);
      expect(capture.chunks.join("")).toContain("Linked agent skills");
      expect(capture.chunks.join("")).toContain(`target: ${root}`);
    } finally {
      if (prevCodeRoot === undefined) {
        delete process.env.PW_CODE_ROOT;
      } else {
        process.env.PW_CODE_ROOT = prevCodeRoot;
      }
    }
  });

  it("pw skills link --agent codex only creates codex links", async () => {
    const root = mkdtempSync(path.join(tmpdir(), "pw-cli-skills-agent-"));
    writeMinimalRepoWithSkills(root);
    const prevCodeRoot = process.env.PW_CODE_ROOT;
    process.env.PW_CODE_ROOT = root;
    try {
      const capture = captureStdout();
      const code = await runCli(["skills", "link", "--agent", "codex"]);
      capture.restore();

      expect(code).toBe(0);
      const out = capture.chunks.join("");
      expect(out).toContain("agent: codex");
      expect(out).toContain("Codex (.agents/skills):");
      expect(out).not.toContain("Claude Code (.claude/skills):");
      for (const name of AGENT_SKILL_NAMES) {
        expect(
          readFileSync(
            path.join(root, ".agents", "skills", name, "SKILL.md"),
            "utf8",
          ),
        ).toContain(`# ${name}`);
      }
    } finally {
      if (prevCodeRoot === undefined) {
        delete process.env.PW_CODE_ROOT;
      } else {
        process.env.PW_CODE_ROOT = prevCodeRoot;
      }
    }
  });

  it("pw skills status --agent claude --json only returns claude entries", async () => {
    const root = mkdtempSync(path.join(tmpdir(), "pw-cli-skills-status-"));
    writeMinimalRepoWithSkills(root);
    const prevCodeRoot = process.env.PW_CODE_ROOT;
    process.env.PW_CODE_ROOT = root;
    try {
      await runCli(["skills", "link", "--agent", "claude"]);
      const capture = captureStdout();
      const code = await runCli([
        "skills",
        "status",
        "--agent",
        "claude",
        "--json",
      ]);
      capture.restore();

      expect(code).toBe(0);
      const result = JSON.parse(capture.chunks.join("")) as {
        selected_agent: string;
        target_mode: string;
        target_root: string;
        entries: Array<{ flavor: string }>;
      };
      expect(result.selected_agent).toBe("claude");
      expect(result.target_mode).toBe("project");
      expect(result.target_root).toBe(root);
      expect(result.entries).toHaveLength(AGENT_SKILL_NAMES.length);
      expect(result.entries.every((entry) => entry.flavor === "claude")).toBe(
        true,
      );
    } finally {
      if (prevCodeRoot === undefined) {
        delete process.env.PW_CODE_ROOT;
      } else {
        process.env.PW_CODE_ROOT = prevCodeRoot;
      }
    }
  });

  it("pw skills link --target installs links into another project root", async () => {
    const sourceRoot = mkdtempSync(path.join(tmpdir(), "pw-cli-skills-src-"));
    const targetRoot = mkdtempSync(
      path.join(tmpdir(), "pw-cli-skills-target-"),
    );
    writeMinimalRepoWithSkills(sourceRoot);
    const prevCodeRoot = process.env.PW_CODE_ROOT;
    process.env.PW_CODE_ROOT = sourceRoot;
    try {
      const capture = captureStdout();
      const code = await runCli([
        "skills",
        "link",
        "--agent",
        "codex",
        "--target",
        targetRoot,
      ]);
      capture.restore();

      expect(code).toBe(0);
      const out = capture.chunks.join("");
      expect(out).toContain(`target: ${targetRoot}`);
      expect(
        readFileSync(
          path.join(
            targetRoot,
            ".agents",
            "skills",
            "pw-convert-source",
            "SKILL.md",
          ),
          "utf8",
        ),
      ).toContain("# pw-convert-source");
    } finally {
      if (prevCodeRoot === undefined) {
        delete process.env.PW_CODE_ROOT;
      } else {
        process.env.PW_CODE_ROOT = prevCodeRoot;
      }
    }
  });

  it("pw skills status --global uses home directories", async () => {
    const sourceRoot = mkdtempSync(path.join(tmpdir(), "pw-cli-skills-src-"));
    const fakeHome = mkdtempSync(path.join(tmpdir(), "pw-cli-skills-home-"));
    writeMinimalRepoWithSkills(sourceRoot);
    const prevCodeRoot = process.env.PW_CODE_ROOT;
    const prevHome = process.env.HOME;
    process.env.PW_CODE_ROOT = sourceRoot;
    process.env.HOME = fakeHome;
    try {
      await runCli(["skills", "link", "--agent", "codex", "--global"]);
      const capture = captureStdout();
      const code = await runCli([
        "skills",
        "status",
        "--agent",
        "codex",
        "--global",
        "--json",
      ]);
      capture.restore();

      expect(code).toBe(0);
      const result = JSON.parse(capture.chunks.join("")) as {
        target_mode: string;
        target_root: string;
        entries: Array<{ link_path: string; flavor: string; state: string }>;
      };
      expect(result.target_mode).toBe("global");
      expect(result.target_root).toBe(fakeHome);
      expect(result.entries).toHaveLength(AGENT_SKILL_NAMES.length);
      expect(result.entries.every((entry) => entry.flavor === "codex")).toBe(
        true,
      );
      expect(
        result.entries.every((entry) =>
          entry.link_path.startsWith(path.join(fakeHome, ".agents", "skills")),
        ),
      ).toBe(true);
    } finally {
      if (prevCodeRoot === undefined) {
        delete process.env.PW_CODE_ROOT;
      } else {
        process.env.PW_CODE_ROOT = prevCodeRoot;
      }
      if (prevHome === undefined) {
        delete process.env.HOME;
      } else {
        process.env.HOME = prevHome;
      }
    }
  });

  it("pw skills rejects using --target with --global together", async () => {
    const sourceRoot = mkdtempSync(path.join(tmpdir(), "pw-cli-skills-src-"));
    const targetRoot = mkdtempSync(
      path.join(tmpdir(), "pw-cli-skills-target-"),
    );
    writeMinimalRepoWithSkills(sourceRoot);
    const prevCodeRoot = process.env.PW_CODE_ROOT;
    process.env.PW_CODE_ROOT = sourceRoot;
    try {
      const capture = captureStdout();
      const code = await runCli([
        "skills",
        "link",
        "--target",
        targetRoot,
        "--global",
      ]);
      capture.restore();

      expect(code).toBe(1);
      expect(JSON.parse(capture.chunks.join("")).message).toContain(
        "choose either --target <dir> or --global",
      );
    } finally {
      if (prevCodeRoot === undefined) {
        delete process.env.PW_CODE_ROOT;
      } else {
        process.env.PW_CODE_ROOT = prevCodeRoot;
      }
    }
  });
});
