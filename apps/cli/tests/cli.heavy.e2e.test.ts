import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { runCli } from "../src/cli.js";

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

const heavyE2E = process.env.PW_HEAVY_E2E === "1";

describe.skipIf(!heavyE2E)("pw cli heavy e2e (set PW_HEAVY_E2E=1)", () => {
  beforeEach(() => {
    const root = mkdtempSync(path.join(tmpdir(), "pw-heavy-"));
    mkdirSync(path.join(root, "data"), { recursive: true });
    mkdirSync(path.join(root, "tmp"), { recursive: true });
    process.env.PW_ROOT = root;
  });

  it("convert → register → embed → search hybrid-rerank returns rows", async () => {
    const dir = mkdtempSync(path.join(tmpdir(), "pw-heavy-entry-"));
    const source = path.join(dir, "sample.txt");
    writeFileSync(source, "grant writing and academic impact");

    let capture = captureStdout();
    await runCli(["convert", source]);
    capture.restore();
    const converted = JSON.parse(capture.chunks.join(""));
    expect(converted.status).toBe("converted");

    const registerInput = path.join(dir, "entry.json");
    writeFileSync(
      registerInput,
      JSON.stringify({
        source_document_id: converted.source_document_id,
        term: "学術的波及",
        normalized_term: "学術的波及",
        category: "impact",
        meaning_summary: "研究成果の波及を示す語",
        meaning_detailed: "外部への展開を示す。",
        examples: [
          { context_type: "background", sentence: "背景です。" },
          { context_type: "significance", sentence: "意義です。" },
          { context_type: "novelty", sentence: "独自性です。" },
          { context_type: "methodology", sentence: "方法です。" },
          { context_type: "impact", sentence: "波及効果です。" },
        ],
      }),
    );

    capture = captureStdout();
    const regCode = await runCli(["register", "--input", registerInput]);
    capture.restore();
    expect(regCode).toBe(0);
    const reg = JSON.parse(capture.chunks.join(""));
    const entryId = reg.entry_id as string;

    capture = captureStdout();
    const embedCode = await runCli(["embed", "--entry-id", entryId]);
    capture.restore();
    expect(embedCode).toBe(0);

    capture = captureStdout();
    const searchCode = await runCli([
      "search",
      "hybrid-rerank",
      "波及",
      "--json",
    ]);
    capture.restore();
    expect(searchCode).toBe(0);
    const rows = JSON.parse(capture.chunks.join("")) as unknown;
    expect(Array.isArray(rows)).toBe(true);
    expect((rows as { entry_id: string }[]).length).toBeGreaterThan(0);
  });
});
