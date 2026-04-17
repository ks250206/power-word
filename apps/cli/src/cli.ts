import path from "node:path";
import type { DatabaseSync } from "node:sqlite";
import {
  dbDoctor,
  resetDatabase,
  dbStats,
  getEntry,
  insertSourceDocument,
  keywordSearch,
  openDatabase,
  registerEntry,
  statsByCategory,
} from "./db.js";
import { codeRootForAgentSkills, dbPath, runtimeRoot } from "./paths.js";
import {
  AGENT_SKILL_FLAVORS,
  defaultSkillsInstallTarget,
  linkAgentSkills,
  statusAgentSkills,
  unlinkAgentSkills,
  type AgentSkillFlavor,
  type SkillLinkRow,
  type SkillsInstallTarget,
  type SkillsLinkResult,
  type SkillsStatusResult,
  type SkillsUnlinkResult,
} from "./agentSkills.js";
import { readJsonFile, printJson } from "./io.js";
import {
  runPythonBackendJson,
  runPythonBackendJsonWithStdin,
} from "./python.js";
import { assertRegisterEntryInput } from "./validation.js";
import type {
  BackendSearchResponse,
  ConvertResult,
  EmbedAllResult,
  EmbedEntryResult,
  ExpandQueryResponse,
  RegisterEntryInput,
  RerankResponse,
  SearchRow,
} from "./types.js";

/** Upper bound for `--limit` (aligned with docs/functional-design.md). */
const SEARCH_LIMIT_MAX = 500;

/**
 * Long-running step notice on stderr (`[pw] …`). Stdout stays a single JSON
 * value or plain result text so `--json | jq` and error payloads stay
 * machine-readable; the user still sees progress in the terminal.
 */
function progressInfo(message: string): void {
  process.stderr.write(`[pw] ${message}\n`);
}

function textFlag(args: string[]): boolean {
  return !args.includes("--json");
}

/** Strips `--limit <n>` from args; validates n is 1..SEARCH_LIMIT_MAX. */
export function extractLimit(args: string[]): {
  limit?: number;
  rest: string[];
} {
  const rest: string[] = [];
  let limit: number | undefined;
  let sawLimit = false;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--limit") {
      if (sawLimit) {
        throw new Error("duplicate --limit");
      }
      sawLimit = true;
      const raw = args[i + 1];
      if (raw === undefined || raw.startsWith("--")) {
        throw new Error(
          `usage: --limit <n> (integer 1–${String(SEARCH_LIMIT_MAX)})`,
        );
      }
      const n = Number(raw);
      if (
        !Number.isFinite(n) ||
        !Number.isInteger(n) ||
        n < 1 ||
        n > SEARCH_LIMIT_MAX
      ) {
        throw new Error(
          `--limit must be an integer from 1 to ${String(SEARCH_LIMIT_MAX)}`,
        );
      }
      limit = n;
      i += 1;
      continue;
    }
    rest.push(args[i]);
  }
  return { limit, rest };
}

function requireArgument(value: string | undefined, message: string): string {
  if (!value) {
    throw new Error(message);
  }
  return value;
}

function embeddingFailurePayload(error: unknown): {
  status: "error";
  message: string;
} {
  return {
    status: "error",
    message: error instanceof Error ? error.message : String(error),
  };
}

function renderStatsByCategoryText(
  data: {
    by_category: Record<string, number>;
    total_entries: number;
  },
  context: { pwRoot: string; databasePath: string },
): string {
  const banner =
    `PW_ROOT: ${context.pwRoot}\n` +
    `Database: ${context.databasePath}\n` +
    "(stats はこの SQLite の powerword_entries のみを集計します)\n\n";
  const pairs = Object.entries(data.by_category);
  if (pairs.length === 0) {
    return `${banner}No entries in powerword_entries.\nTotal: 0\n`;
  }
  const catW = Math.max(
    "category".length,
    "total".length,
    ...pairs.map(([k]) => k.length),
  );
  const countW = Math.max(
    "count".length,
    String(data.total_entries).length,
    ...pairs.map(([, v]) => String(v).length),
  );
  const line = (left: string, right: string): string =>
    `${left.padEnd(catW)}  ${right.padStart(countW)}\n`;
  let out = line("category", "count");
  out += `${"-".repeat(catW)}  ${"-".repeat(countW)}\n`;
  for (const [cat, count] of pairs) {
    out += line(cat, String(count));
  }
  out += `${"-".repeat(catW)}  ${"-".repeat(countW)}\n`;
  out += line("total", String(data.total_entries));
  return banner + out;
}

function renderSearchRows(rows: ReturnType<typeof keywordSearch>): string {
  if (rows.length === 0) {
    return "No results";
  }
  return rows
    .map((row) =>
      [
        `${row.term} [${row.category}] score=${row.score}`,
        `  id: ${row.entry_id}`,
        `  summary: ${row.meaning_summary}`,
        `  example: ${row.example}`,
      ].join("\n"),
    )
    .join("\n\n");
}

/** Equal weights after per-leg max normalization (see docs/functional-design.md). */
export const HYBRID_WEIGHT_KEYWORD = 0.5;
export const HYBRID_WEIGHT_VECTOR = 0.5;

function maxKeywordOrVectorScoreOrOne(rows: SearchRow[]): number {
  if (rows.length === 0) {
    return 1;
  }
  const m = Math.max(...rows.map((r) => r.score));
  return m > 0 ? m : 1;
}

/**
 * Merges keyword and vector search rows by `entry_id`.
 * Raw scores use incompatible scales; normalize each leg by its max then combine with fixed weights.
 */
export function mergeHybrid(
  keywordRows: SearchRow[],
  vectorRows: SearchRow[],
): SearchRow[] {
  const kMax = maxKeywordOrVectorScoreOrOne(keywordRows);
  const vMax = maxKeywordOrVectorScoreOrOne(vectorRows);

  const kwById = new Map(keywordRows.map((r) => [r.entry_id, r]));
  const vecById = new Map(vectorRows.map((r) => [r.entry_id, r]));
  const ids = new Set<string>([...kwById.keys(), ...vecById.keys()]);

  const merged: SearchRow[] = [];
  for (const id of ids) {
    const kw = kwById.get(id);
    const vec = vecById.get(id);
    const base = kw ?? vec!;
    const kwNorm = (kw?.score ?? 0) / kMax;
    const vecNorm = (vec?.score ?? 0) / vMax;
    const score =
      HYBRID_WEIGHT_KEYWORD * kwNorm + HYBRID_WEIGHT_VECTOR * vecNorm;
    merged.push({ ...base, score });
  }

  return merged.sort(
    (a, b) => b.score - a.score || a.term.localeCompare(b.term),
  );
}

function printUsage(): void {
  process.stdout.write(
    [
      "pw — power-word CLI",
      "",
      "What: Structured term dictionary — convert sources, register entries with",
      "  embeddings, search (keyword / vector / hybrid / similar). Data lives in",
      "  SQLite under PW_ROOT. Prefer `--json` for machine-readable stdout.",
      "Agents: canonical register/search tool; `pw skills` symlink-bundles",
      "  SKILL.md workflows for Codex / Claude Code (optional).",
      "Contracts: docs/functional-design.md",
      "",
      "Document / ingest:",
      "  pw convert <file>",
      "",
      "Register:",
      "  pw register --input <json>",
      "  pw register-batch --input <json>",
      "",
      "Embedding:",
      "  pw embed --entry-id <id>",
      "  pw embed-all",
      "",
      "Search:",
      `  pw search keyword "<query>" [--json] [--limit <n>]  (n: 1–${String(SEARCH_LIMIT_MAX)})`,
      `  pw search vector "<query>" [--json] [--limit <n>]`,
      `  pw search hybrid "<query>" [--json] [--limit <n>]`,
      `  pw search hybrid-rerank "<query>" [--json] [--no-expand] [--limit <n>]`,
      "  pw show <entry-id> [--json]",
      `  pw similar <entry-id> [--json] [--limit <n>]`,
      "",
      "Statistics:",
      "  pw stats [--json]",
      "",
      "Agent skills (Codex / Claude Code):",
      "  pw skills link [--agent claude|codex|all] [--target <dir> | --global]",
      "  pw skills unlink [--agent claude|codex|all] [--target <dir> | --global]",
      "  pw skills status [--agent claude|codex|all] [--target <dir> | --global] [--json]",
      "",
      "Database:",
      "  pw db init --force",
      "  pw db doctor",
      "  pw db stats",
      "",
      "Options: many commands accept --json for machine-readable output.",
    ].join("\n") + "\n",
  );
}

function selectedAgentLabel(selectedAgent: "all" | AgentSkillFlavor): string {
  return selectedAgent === "all" ? "all" : selectedAgent;
}

function selectedFlavorRows(
  data: SkillsLinkResult,
): Array<[AgentSkillFlavor, SkillLinkRow[]]> {
  const rows: Array<[AgentSkillFlavor, SkillLinkRow[]]> = [];
  if (data.claude !== undefined) {
    rows.push(["claude", data.claude]);
  }
  if (data.codex !== undefined) {
    rows.push(["codex", data.codex]);
  }
  return rows;
}

function formatAgentSkillsLinkText(data: SkillsLinkResult): string {
  const lines: string[] = [
    `Linked agent skills (source: ${data.source_repo_root}, target: ${data.target_root}, mode: ${data.target_mode}, agent: ${selectedAgentLabel(data.selected_agent)})`,
    "",
  ];
  for (const [flavor, rows] of selectedFlavorRows(data)) {
    lines.push(
      flavor === "claude"
        ? "Claude Code (.claude/skills):"
        : "Codex (.agents/skills):",
    );
    for (const row of rows) {
      lines.push(`  ${row.name}  →  ${row.target_relative}`);
    }
    lines.push("");
  }
  return `${lines.join("\n")}\n`;
}

function formatAgentSkillsUnlinkText(data: SkillsUnlinkResult): string {
  const lines: string[] = [
    `Removed agent skill symlinks (source: ${data.source_repo_root}, target: ${data.target_root}, mode: ${data.target_mode}, agent: ${selectedAgentLabel(data.selected_agent)})`,
    "",
  ];
  if (data.removed.length === 0) {
    lines.push("(none removed)");
  } else {
    for (const p of data.removed) {
      lines.push(`  ${p}`);
    }
  }
  lines.push("");
  if (data.skipped_missing.length > 0) {
    lines.push(
      `Already missing (${String(data.skipped_missing.length)} path(s)) — skipped.`,
    );
  } else {
    lines.push("No missing paths.");
  }
  return `${lines.join("\n")}\n`;
}

const SKILL_STATE_LABEL: Record<
  SkillsStatusResult["entries"][number]["state"],
  string
> = {
  symlink_ok: "OK",
  missing: "missing",
  not_symlink: "not a symlink",
  broken_symlink: "broken symlink",
  unexpected_symlink_target: "unexpected target",
};

function formatAgentSkillsStatusText(data: SkillsStatusResult): string {
  const lines: string[] = [
    `Agent skill symlinks (source: ${data.source_repo_root}, target: ${data.target_root}, mode: ${data.target_mode}, agent: ${selectedAgentLabel(data.selected_agent)})`,
    "",
  ];
  for (const flavor of AGENT_SKILL_FLAVORS) {
    const entries = data.entries.filter((x) => x.flavor === flavor);
    if (entries.length === 0) {
      continue;
    }
    lines.push(
      flavor === "claude"
        ? "Claude Code (.claude/skills):"
        : "Codex (.agents/skills):",
    );
    for (const e of entries) {
      lines.push(`  ${e.name.padEnd(24)}  ${SKILL_STATE_LABEL[e.state]}`);
    }
    lines.push("");
  }
  return `${lines.join("\n")}\n`;
}

function parseSkillsArgs(rest: string[]): {
  json: boolean;
  agent: "all" | AgentSkillFlavor;
  target?: string;
  global: boolean;
} {
  let json = false;
  let agent: "all" | AgentSkillFlavor = "all";
  let sawAgent = false;
  let target: string | undefined;
  let global = false;
  for (let i = 0; i < rest.length; i++) {
    const arg = rest[i];
    if (arg === "--json") {
      json = true;
      continue;
    }
    if (arg === "--agent") {
      if (sawAgent) {
        throw new Error("duplicate --agent");
      }
      sawAgent = true;
      const value = rest[i + 1];
      if (
        value === undefined ||
        value.startsWith("--") ||
        !["claude", "codex", "all"].includes(value)
      ) {
        throw new Error("usage: --agent <claude|codex|all>");
      }
      agent = value as "all" | AgentSkillFlavor;
      i += 1;
      continue;
    }
    if (arg === "--target") {
      if (target !== undefined) {
        throw new Error("duplicate --target");
      }
      const value = rest[i + 1];
      if (value === undefined || value.startsWith("--")) {
        throw new Error("usage: --target <project-dir>");
      }
      target = path.resolve(value);
      i += 1;
      continue;
    }
    if (arg === "--global") {
      if (global) {
        throw new Error("duplicate --global");
      }
      global = true;
      continue;
    }
    throw new Error(
      "usage: pw skills link|unlink|status [--agent claude|codex|all] [--target <dir> | --global] [--json]",
    );
  }
  if (global && target !== undefined) {
    throw new Error("choose either --target <dir> or --global");
  }
  return { json, agent, target, global };
}

function runAgentSkillsCli(
  subcommand: string | undefined,
  rest: string[],
): number {
  let parsed: {
    json: boolean;
    agent: "all" | AgentSkillFlavor;
    target?: string;
    global: boolean;
  };
  try {
    parsed = parseSkillsArgs(rest);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    printJson({
      status: "error",
      message,
    });
    return 1;
  }
  let root: string;
  try {
    root = codeRootForAgentSkills();
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    printJson({ status: "error", message });
    return 1;
  }
  const target: SkillsInstallTarget = defaultSkillsInstallTarget(
    parsed.target ?? root,
    parsed.global,
  );
  try {
    if (subcommand === "link") {
      const result = linkAgentSkills(root, target, parsed.agent);
      if (parsed.json) {
        printJson(result);
      } else {
        process.stdout.write(formatAgentSkillsLinkText(result));
      }
      return 0;
    }
    if (subcommand === "unlink") {
      const result = unlinkAgentSkills(root, target, parsed.agent);
      if (parsed.json) {
        printJson(result);
      } else {
        process.stdout.write(formatAgentSkillsUnlinkText(result));
      }
      return 0;
    }
    if (subcommand === "status") {
      const result = statusAgentSkills(root, target, parsed.agent);
      if (parsed.json) {
        printJson(result);
      } else {
        process.stdout.write(formatAgentSkillsStatusText(result));
      }
      return 0;
    }
    printJson({
      status: "error",
      message:
        "usage: pw skills link|unlink|status [--agent claude|codex|all] [--target <dir> | --global] [--json]",
    });
    return 1;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    printJson({ status: "error", message });
    return 1;
  }
}

export async function runCli(argv: string[]): Promise<number> {
  const args = argv.filter((arg) => arg !== "--");
  const first = args[0];
  if (
    args.length === 0 ||
    first === "--help" ||
    first === "-h" ||
    first === "help"
  ) {
    printUsage();
    return 0;
  }

  const [command, subcommand, ...rest] = args;
  if (command === "skills") {
    return runAgentSkillsCli(subcommand, rest);
  }

  let database: DatabaseSync | null =
    command === "db" && subcommand === "init" ? null : openDatabase();

  try {
    if (command === "convert") {
      const filePath = requireArgument(subcommand, "usage: pw convert <file>");
      progressInfo("Converting document (Python backend)…");
      const result = runPythonBackendJson<
        ConvertResult & {
          original_filename: string;
          checksum: string;
          imported_at: string;
        }
      >(["convert", filePath]);
      insertSourceDocument(database!, {
        id: result.source_document_id,
        sourcePath: result.source_path,
        originalFilename: result.original_filename,
        checksum: result.checksum,
        convertedTextPath: result.converted_text_path,
        importedAt: result.imported_at,
        converterName: result.converter_name,
        converterVersion: result.converter_version,
      });
      printJson(result);
      return 0;
    }

    if (command === "embed") {
      if (subcommand !== "--entry-id") {
        throw new Error("usage: pw embed --entry-id <id>");
      }
      const entryId = requireArgument(
        rest[0],
        "usage: pw embed --entry-id <id>",
      );
      progressInfo(
        "Embedding entry (loading the model on first use may take a while)…",
      );
      printJson(runPythonBackendJson(["embed", entryId]));
      return 0;
    }

    if (command === "embed-all") {
      progressInfo(
        "Embedding all entries (loading the model on first use may take a while)…",
      );
      printJson(runPythonBackendJson(["embed-all"]));
      return 0;
    }

    if (command === "register") {
      if (subcommand !== "--input") {
        throw new Error("usage: pw register --input <json>");
      }
      const inputPath = requireArgument(
        rest[0],
        "usage: pw register --input <json>",
      );
      progressInfo("Saving entry to database…");
      const result = registerEntry(
        database!,
        assertRegisterEntryInput(readJsonFile<RegisterEntryInput>(inputPath)),
      );
      const entryId = result.entry_id;
      database!.close();
      database = null;
      progressInfo(
        "Generating embedding for search (loading the model on first use may take a while)…",
      );
      let embedding:
        | EmbedEntryResult
        | {
            status: "error";
            message: string;
          };
      try {
        embedding = runPythonBackendJson<EmbedEntryResult>(["embed", entryId]);
      } catch (error) {
        embedding = embeddingFailurePayload(error);
      }
      printJson({ ...result, embedding });
      return 0;
    }

    if (command === "register-batch") {
      if (subcommand !== "--input") {
        throw new Error("usage: pw register-batch --input <json>");
      }
      const inputPath = requireArgument(
        rest[0],
        "usage: pw register-batch --input <json>",
      );
      const payload = readJsonFile<unknown>(inputPath);
      if (!Array.isArray(payload)) {
        throw new Error("register-batch input must be an array");
      }
      progressInfo(
        `Saving ${String(payload.length)} entr${payload.length === 1 ? "y" : "ies"} to database…`,
      );
      const results = payload.map((entry) =>
        registerEntry(database!, assertRegisterEntryInput(entry)),
      );
      database!.close();
      database = null;
      let embedding:
        | EmbedAllResult
        | {
            status: "error";
            message: string;
          };
      if (results.length === 0) {
        embedding = {
          status: "embedded_all",
          count: 0,
          results: [],
        };
      } else {
        progressInfo(
          "Embedding entries for search (loading the model on first use may take a while)…",
        );
        try {
          embedding = runPythonBackendJson<EmbedAllResult>(["embed-all"]);
        } catch (error) {
          embedding = embeddingFailurePayload(error);
        }
      }
      printJson({ results, embedding });
      return 0;
    }

    if (command === "search" && subcommand === "keyword") {
      const query = requireArgument(
        rest[0],
        "usage: pw search keyword <query> [--json] [--limit <n>]",
      );
      const { limit, rest: flagArgs } = extractLimit(rest.slice(1));
      const rows = keywordSearch(database!, query, limit);
      if (textFlag(flagArgs)) {
        process.stdout.write(`${renderSearchRows(rows)}\n`);
      } else {
        printJson(rows);
      }
      return 0;
    }

    if (command === "search" && subcommand === "vector") {
      const query = requireArgument(
        rest[0],
        "usage: pw search vector <query> [--json] [--limit <n>]",
      );
      const { limit, rest: flagArgs } = extractLimit(rest.slice(1));
      const vectorArgs =
        limit === undefined
          ? ["vector-search", query]
          : ["vector-search", query, String(limit)];
      progressInfo(
        "Vector search (loading the embedding model on first use may take a while)…",
      );
      const response = runPythonBackendJson<BackendSearchResponse>(vectorArgs);
      if (textFlag(flagArgs)) {
        let text = renderSearchRows(response.results);
        if (
          response.results.length === 0 &&
          (response.vector_index_size ?? 0) === 0
        ) {
          text =
            "No results (vector index is empty — use `pw embed-all`, or register entries with a current CLI; `register` / `register-batch` run embedding automatically).";
        }
        process.stdout.write(`${text}\n`);
      } else {
        printJson({
          results: response.results,
          vector_index_size: response.vector_index_size ?? 0,
        });
      }
      return 0;
    }

    if (command === "search" && subcommand === "hybrid") {
      const query = requireArgument(
        rest[0],
        "usage: pw search hybrid <query> [--json] [--limit <n>]",
      );
      const { limit, rest: flagArgs } = extractLimit(rest.slice(1));
      progressInfo("Keyword search…");
      const keywordRows = keywordSearch(database!, query, limit);
      const vectorArgs =
        limit === undefined
          ? ["vector-search", query]
          : ["vector-search", query, String(limit)];
      progressInfo(
        "Vector search (loading the embedding model on first use may take a while)…",
      );
      const vectorResponse =
        runPythonBackendJson<BackendSearchResponse>(vectorArgs);
      progressInfo("Merging keyword and vector results…");
      let merged = mergeHybrid(keywordRows, vectorResponse.results);
      if (limit !== undefined) {
        merged = merged.slice(0, limit);
      }
      if (textFlag(flagArgs)) {
        process.stdout.write(`${renderSearchRows(merged)}\n`);
      } else {
        printJson(merged);
      }
      return 0;
    }

    if (command === "search" && subcommand === "hybrid-rerank") {
      const query = requireArgument(
        rest[0],
        "usage: pw search hybrid-rerank <query> [--json] [--no-expand] [--limit <n>]",
      );
      const { limit, rest: tail } = extractLimit(rest.slice(1));
      const noExpand = tail.includes("--no-expand");
      const jsonArgs = tail.filter((flag) => flag !== "--no-expand");
      let vectorQuery = query;
      if (!noExpand) {
        progressInfo(
          "Expanding query for vector leg (loading the model on first use may take a while)…",
        );
        const expanded = runPythonBackendJson<ExpandQueryResponse>([
          "expand-query",
          query,
        ]);
        vectorQuery = expanded.vec_query;
      }
      progressInfo("Keyword search…");
      const keywordRows = keywordSearch(database!, query, limit);
      const vectorArgs =
        limit === undefined
          ? ["vector-search", vectorQuery]
          : ["vector-search", vectorQuery, String(limit)];
      progressInfo(
        "Vector search (loading the embedding model on first use may take a while)…",
      );
      const vectorResponse =
        runPythonBackendJson<BackendSearchResponse>(vectorArgs);
      progressInfo("Merging keyword and vector results…");
      let merged = mergeHybrid(keywordRows, vectorResponse.results);
      progressInfo(
        `Reranking ${String(merged.length)} candidate(s) (this step is often the slowest)…`,
      );
      const reranked = runPythonBackendJsonWithStdin<RerankResponse>(
        ["rerank"],
        JSON.stringify({ query, candidates: merged }),
      );
      let rows = reranked.results;
      if (limit !== undefined) {
        rows = rows.slice(0, limit);
      }
      if (textFlag(jsonArgs)) {
        process.stdout.write(`${renderSearchRows(rows)}\n`);
      } else {
        printJson(rows);
      }
      return 0;
    }

    if (command === "show") {
      const entryId = requireArgument(
        subcommand,
        "usage: pw show <entry-id> [--json]",
      );
      const entry = getEntry(database!, entryId);
      if (!entry) {
        throw new Error(`entry not found: ${entryId}`);
      }
      if (textFlag(rest)) {
        process.stdout.write(
          [
            `${entry.term} [${entry.category}]`,
            `id: ${entry.entry_id}`,
            `normalized: ${entry.normalized_term}`,
            `summary: ${entry.meaning_summary}`,
            `detail: ${entry.meaning_detailed}`,
            "examples:",
            ...entry.examples.map(
              (example) =>
                `  ${example.example_index}. (${example.context_type}) ${example.sentence}`,
            ),
          ].join("\n") + "\n",
        );
      } else {
        printJson(entry);
      }
      return 0;
    }

    if (command === "similar") {
      const entryId = requireArgument(
        subcommand,
        "usage: pw similar <entry-id> [--json] [--limit <n>]",
      );
      const { limit, rest: flagArgs } = extractLimit(rest);
      const similarArgs =
        limit === undefined
          ? ["similar", entryId]
          : ["similar", entryId, String(limit)];
      progressInfo(
        "Similar-entry search (loading the embedding model on first use may take a while)…",
      );
      const response = runPythonBackendJson<BackendSearchResponse>(similarArgs);
      if (textFlag(flagArgs)) {
        process.stdout.write(`${renderSearchRows(response.results)}\n`);
      } else {
        printJson(response.results);
      }
      return 0;
    }

    if (command === "stats") {
      const tail = args.slice(1);
      if (tail.length > 1 || (tail.length === 1 && tail[0] !== "--json")) {
        throw new Error("usage: pw stats [--json]");
      }
      const data = statsByCategory(database!);
      const statsContext = {
        pwRoot: path.resolve(runtimeRoot()),
        databasePath: path.resolve(dbPath()),
      };
      if (tail.includes("--json")) {
        printJson({
          ...data,
          pw_root: statsContext.pwRoot,
          database_path: statsContext.databasePath,
        });
      } else {
        process.stdout.write(renderStatsByCategoryText(data, statsContext));
      }
      return 0;
    }

    if (command === "db" && subcommand === "doctor") {
      printJson(dbDoctor(database!));
      return 0;
    }

    if (command === "db" && subcommand === "init") {
      if (rest.length !== 1 || rest[0] !== "--force") {
        throw new Error("usage: pw db init --force");
      }
      printJson(resetDatabase());
      return 0;
    }

    if (command === "db" && subcommand === "stats") {
      printJson(dbStats(database!));
      return 0;
    }

    throw new Error("unknown command");
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    printJson({ status: "error", message });
    return 1;
  } finally {
    if (database) {
      database.close();
    }
  }
}
