import { existsSync, mkdirSync, rmSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { randomUUID } from "node:crypto";
import { dataDir, dbPath } from "./paths.js";
import type { RegisterEntryInput, RegisterResult, SearchRow } from "./types.js";

export function openDatabase(): DatabaseSync {
  mkdirSync(dataDir(), { recursive: true });
  const database = new DatabaseSync(dbPath());
  database.exec(`
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS source_documents (
      id TEXT PRIMARY KEY,
      source_path TEXT NOT NULL,
      original_filename TEXT NOT NULL,
      checksum TEXT NOT NULL,
      converted_text_path TEXT NOT NULL,
      imported_at TEXT NOT NULL,
      converter_name TEXT NOT NULL,
      converter_version TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS powerword_entries (
      id TEXT PRIMARY KEY,
      term TEXT NOT NULL,
      normalized_term TEXT NOT NULL UNIQUE,
      category TEXT NOT NULL,
      meaning_summary TEXT NOT NULL,
      meaning_detailed TEXT NOT NULL,
      search_text TEXT NOT NULL,
      source_document_id TEXT NOT NULL,
      status TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY(source_document_id) REFERENCES source_documents(id)
    );

    CREATE TABLE IF NOT EXISTS powerword_examples (
      id TEXT PRIMARY KEY,
      entry_id TEXT NOT NULL,
      example_index INTEGER NOT NULL,
      context_type TEXT NOT NULL,
      sentence TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY(entry_id) REFERENCES powerword_entries(id)
    );

    CREATE TABLE IF NOT EXISTS powerword_embeddings (
      embedding_rowid INTEGER PRIMARY KEY AUTOINCREMENT,
      entry_id TEXT NOT NULL UNIQUE,
      embedding_model TEXT NOT NULL,
      embedding_dim INTEGER NOT NULL,
      vector BLOB NOT NULL,
      embedded_at TEXT NOT NULL,
      FOREIGN KEY(entry_id) REFERENCES powerword_entries(id)
    );

    CREATE INDEX IF NOT EXISTS idx_entries_term ON powerword_entries(term);
    CREATE INDEX IF NOT EXISTS idx_entries_category ON powerword_entries(category);
    CREATE INDEX IF NOT EXISTS idx_entries_summary ON powerword_entries(meaning_summary);
    CREATE INDEX IF NOT EXISTS idx_entries_search_text ON powerword_entries(search_text);
  `);
  return database;
}

export function resetDatabase(): {
  status: "ok";
  database_path: string;
  removed_existing: boolean;
  stats: ReturnType<typeof dbStats>;
} {
  const target = dbPath();
  const removedExisting = existsSync(target);
  if (removedExisting) {
    rmSync(target);
  }
  const database = openDatabase();
  try {
    return {
      status: "ok",
      database_path: target,
      removed_existing: removedExisting,
      stats: dbStats(database),
    };
  } finally {
    database.close();
  }
}

export function insertSourceDocument(
  database: DatabaseSync,
  sourceDocument: {
    id: string;
    sourcePath: string;
    originalFilename: string;
    checksum: string;
    convertedTextPath: string;
    importedAt: string;
    converterName: string;
    converterVersion: string;
  },
): void {
  database
    .prepare(
      `INSERT INTO source_documents (
        id, source_path, original_filename, checksum, converted_text_path,
        imported_at, converter_name, converter_version
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      sourceDocument.id,
      sourceDocument.sourcePath,
      sourceDocument.originalFilename,
      sourceDocument.checksum,
      sourceDocument.convertedTextPath,
      sourceDocument.importedAt,
      sourceDocument.converterName,
      sourceDocument.converterVersion,
    );
}

export function ensureSourceDocumentExists(
  database: DatabaseSync,
  sourceDocumentId: string,
): void {
  const row = database
    .prepare("SELECT id FROM source_documents WHERE id = ?")
    .get(sourceDocumentId) as { id: string } | undefined;
  if (!row) {
    throw new Error(`source_document_id not found: ${sourceDocumentId}`);
  }
}

export function buildSearchText(entry: RegisterEntryInput): string {
  return [
    entry.term,
    entry.normalized_term,
    entry.category,
    entry.meaning_summary,
    entry.meaning_detailed,
    ...entry.examples.map((example) => example.sentence),
  ].join("\n");
}

export function registerEntry(
  database: DatabaseSync,
  entry: RegisterEntryInput,
): RegisterResult {
  ensureSourceDocumentExists(database, entry.source_document_id);
  const existing = database
    .prepare("SELECT id FROM powerword_entries WHERE normalized_term = ?")
    .get(entry.normalized_term) as { id: string } | undefined;

  if (existing) {
    return {
      status: "skipped_duplicate",
      created: false,
      entry_id: existing.id,
      normalized_term: entry.normalized_term,
    };
  }

  const entryId = randomUUID();
  const now = new Date().toISOString();
  database
    .prepare(
      `INSERT INTO powerword_entries (
        id, term, normalized_term, category, meaning_summary, meaning_detailed,
        search_text, source_document_id, status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      entryId,
      entry.term,
      entry.normalized_term,
      entry.category,
      entry.meaning_summary,
      entry.meaning_detailed,
      buildSearchText(entry),
      entry.source_document_id,
      "active",
      now,
      now,
    );

  const insertExample = database.prepare(
    `INSERT INTO powerword_examples (
      id, entry_id, example_index, context_type, sentence, created_at
    ) VALUES (?, ?, ?, ?, ?, ?)`,
  );
  for (const [index, example] of entry.examples.entries()) {
    insertExample.run(
      randomUUID(),
      entryId,
      index + 1,
      example.context_type,
      example.sentence,
      now,
    );
  }

  return {
    status: "created",
    created: true,
    entry_id: entryId,
    normalized_term: entry.normalized_term,
  };
}

export function keywordSearch(
  database: DatabaseSync,
  query: string,
  limit?: number,
): SearchRow[] {
  const like = `%${query}%`;
  const base = `SELECT
        e.id AS entry_id,
        e.term,
        e.category,
        e.meaning_summary,
        MIN(x.sentence) AS example,
        (
          CASE WHEN e.term LIKE ? THEN 100 ELSE 0 END +
          CASE WHEN e.normalized_term LIKE ? THEN 80 ELSE 0 END +
          CASE WHEN e.meaning_summary LIKE ? THEN 50 ELSE 0 END +
          CASE WHEN e.meaning_detailed LIKE ? THEN 25 ELSE 0 END +
          CASE WHEN e.search_text LIKE ? THEN 10 ELSE 0 END
        ) AS score
      FROM powerword_entries e
      JOIN powerword_examples x ON x.entry_id = e.id
      WHERE
        e.term LIKE ? OR
        e.normalized_term LIKE ? OR
        e.category LIKE ? OR
        e.meaning_summary LIKE ? OR
        e.meaning_detailed LIKE ? OR
        e.search_text LIKE ?
      GROUP BY e.id, e.term, e.category, e.meaning_summary
      ORDER BY score DESC, e.term ASC`;
  const sql = limit === undefined ? base : `${base} LIMIT ?`;
  const params: Array<string | number> = [
    like,
    like,
    like,
    like,
    like,
    like,
    like,
    like,
    like,
    like,
    like,
  ];
  if (limit !== undefined) {
    params.push(limit);
  }
  return database.prepare(sql).all(...params) as SearchRow[];
}

export function getEntry(
  database: DatabaseSync,
  entryId: string,
):
  | {
      entry_id: string;
      term: string;
      normalized_term: string;
      category: string;
      meaning_summary: string;
      meaning_detailed: string;
      examples: Array<{
        example_index: number;
        context_type: string;
        sentence: string;
      }>;
    }
  | undefined {
  const entry = database
    .prepare(
      `SELECT id AS entry_id, term, normalized_term, category, meaning_summary, meaning_detailed
       FROM powerword_entries WHERE id = ?`,
    )
    .get(entryId) as
    | {
        entry_id: string;
        term: string;
        normalized_term: string;
        category: string;
        meaning_summary: string;
        meaning_detailed: string;
      }
    | undefined;

  if (!entry) {
    return undefined;
  }

  const examples = database
    .prepare(
      `SELECT example_index, context_type, sentence
       FROM powerword_examples WHERE entry_id = ? ORDER BY example_index ASC`,
    )
    .all(entryId) as Array<{
    example_index: number;
    context_type: string;
    sentence: string;
  }>;

  return { ...entry, examples };
}

export function statsByCategory(database: DatabaseSync): {
  by_category: Record<string, number>;
  total_entries: number;
} {
  const rows = database
    .prepare(
      `SELECT category, COUNT(*) AS count
       FROM powerword_entries
       GROUP BY category
       ORDER BY category ASC`,
    )
    .all() as Array<{ category: string; count: number }>;
  const by_category: Record<string, number> = {};
  let total_entries = 0;
  for (const row of rows) {
    by_category[row.category] = row.count;
    total_entries += row.count;
  }
  return { by_category, total_entries };
}

export function dbStats(database: DatabaseSync): {
  source_documents: number;
  powerword_entries: number;
  powerword_examples: number;
  powerword_embeddings: number;
} {
  const count = (table: string): number =>
    (
      database.prepare(`SELECT COUNT(*) AS count FROM ${table}`).get() as {
        count: number;
      }
    ).count;

  return {
    source_documents: count("source_documents"),
    powerword_entries: count("powerword_entries"),
    powerword_examples: count("powerword_examples"),
    powerword_embeddings: count("powerword_embeddings"),
  };
}

export function dbDoctor(database: DatabaseSync): {
  status: "ok";
  checks: string[];
} {
  database.prepare("SELECT 1 FROM source_documents LIMIT 1").get();
  database.prepare("SELECT 1 FROM powerword_entries LIMIT 1").get();
  database.prepare("SELECT 1 FROM powerword_examples LIMIT 1").get();
  return {
    status: "ok",
    checks: ["tables_present", "read_access_ok"],
  };
}
