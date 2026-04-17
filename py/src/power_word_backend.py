from __future__ import annotations

import csv
import hashlib
import json
import os
import pathlib
import sqlite3
import sys
import uuid
from dataclasses import dataclass
from datetime import UTC, datetime
from typing import Any

import llama_cpp
from huggingface_hub import close_session, hf_hub_download
from llama_cpp import Llama
import sqlite_vss


CONVERTER_NAME = "power-word-python-backend"
CONVERTER_VERSION = "0.2.0"
EMBEDDING_MODEL_URI = "hf:Qwen/Qwen3-Embedding-0.6B-GGUF/Qwen3-Embedding-0.6B-Q8_0.gguf"
EMBEDDING_REPO_ID = "Qwen/Qwen3-Embedding-0.6B-GGUF"
EMBEDDING_FILENAME = "Qwen3-Embedding-0.6B-Q8_0.gguf"
EMBEDDING_DIM = 1024
EMBEDDING_N_CTX = 2048
TEXT_EXTENSIONS = {".txt", ".md", ".csv", ".json", ".xml", ".html", ".htm"}
QUERY_INSTRUCT = (
    "Given a search query, retrieve relevant power-word entries for grant writing."
)

RERANK_MODEL_URI = (
    "hf:Voodisss/Qwen3-Reranker-0.6B-GGUF-llama_cpp/Qwen3-Reranker-0.6B-Q4_K_M.gguf"
)
RERANK_REPO_ID = "Voodisss/Qwen3-Reranker-0.6B-GGUF-llama_cpp"
RERANK_FILENAME = "Qwen3-Reranker-0.6B-Q4_K_M.gguf"
RERANK_INSTRUCTION = QUERY_INSTRUCT

QUERY_EXPANSION_MODEL_URI = (
    "hf:tobil/qmd-query-expansion-1.7B-gguf/qmd-query-expansion-1.7B-q4_k_m.gguf"
)
QUERY_EXPANSION_REPO_ID = "tobil/qmd-query-expansion-1.7B-gguf"
QUERY_EXPANSION_FILENAME = "qmd-query-expansion-1.7B-q4_k_m.gguf"

_embedding_model: Llama | None = None
_rerank_model: Llama | None = None
_expansion_model: Llama | None = None


def _log_progress(message: str) -> None:
    """Progress for long GGUF download/load; stderr only so stdout stays JSON."""
    print(f"[pw-py] {message}", file=sys.stderr, flush=True)


@dataclass(frozen=True)
class SourceDocument:
    source_document_id: str
    source_path: str
    converted_text_path: str
    converter_name: str
    converter_version: str
    status: str
    original_filename: str
    checksum: str
    imported_at: str


def repo_root() -> pathlib.Path:
    if "PW_ROOT" in os.environ:
        return pathlib.Path(os.environ["PW_ROOT"]).resolve()
    return pathlib.Path(__file__).resolve().parents[2]


def code_root() -> pathlib.Path:
    return pathlib.Path(__file__).resolve().parents[2]


def data_dir() -> pathlib.Path:
    path = repo_root() / "data"
    path.mkdir(parents=True, exist_ok=True)
    return path


def db_path() -> pathlib.Path:
    return data_dir() / "app.db"


def converted_dir() -> pathlib.Path:
    path = repo_root() / "tmp" / "converted"
    path.mkdir(parents=True, exist_ok=True)
    return path


def models_dir() -> pathlib.Path:
    path = data_dir() / "models"
    path.mkdir(parents=True, exist_ok=True)
    return path


def model_cache_path(filename: str) -> pathlib.Path:
    return models_dir() / filename


def shared_model_cache_path(filename: str) -> pathlib.Path:
    return code_root() / "data" / "models" / filename


def sqlite_connection() -> sqlite3.Connection:
    conn = sqlite3.connect(db_path())
    conn.row_factory = sqlite3.Row
    conn.enable_load_extension(True)
    sqlite_vss.load(conn)
    conn.enable_load_extension(False)
    conn.execute("PRAGMA foreign_keys = ON")
    conn.execute(
        """
        CREATE VIRTUAL TABLE IF NOT EXISTS vss_powerword_embeddings
        USING vss0(vector(1024))
        """
    )
    return conn


def sha256_for_file(path: pathlib.Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def fallback_convert(path: pathlib.Path) -> str:
    suffix = path.suffix.lower()
    if suffix in {".txt", ".md", ".xml", ".html", ".htm"}:
        return path.read_text(encoding="utf-8")
    if suffix == ".json":
        payload = json.loads(path.read_text(encoding="utf-8"))
        return json.dumps(payload, ensure_ascii=False, indent=2)
    if suffix == ".csv":
        rows: list[str] = []
        with path.open(encoding="utf-8", newline="") as handle:
            reader = csv.reader(handle)
            for row in reader:
                rows.append(",".join(row))
        return "\n".join(rows)
    raise RuntimeError(
        f"unsupported file without MarkItDown: {path.suffix}. Install markitdown for binary office formats."
    )


def convert_file(input_path: str) -> SourceDocument:
    path = pathlib.Path(input_path).resolve()
    if not path.exists():
        raise RuntimeError(f"file not found: {path}")

    text: str
    try:
        from markitdown import MarkItDown  # type: ignore

        result = MarkItDown().convert(str(path))
        text = result.text_content
    except ModuleNotFoundError:
        text = fallback_convert(path)

    document_id = str(uuid.uuid4())
    output_path = converted_dir() / f"{document_id}.txt"
    output_path.write_text(text, encoding="utf-8")

    return SourceDocument(
        source_document_id=document_id,
        source_path=str(path),
        converted_text_path=str(output_path),
        converter_name=CONVERTER_NAME,
        converter_version=CONVERTER_VERSION,
        status="converted",
        original_filename=path.name,
        checksum=sha256_for_file(path),
        imported_at=datetime.now(UTC).isoformat(),
    )


def download_model_file(repo_id: str, filename: str) -> str:
    cached = model_cache_path(filename)
    if cached.exists():
        return str(cached)
    shared_cached = shared_model_cache_path(filename)
    if shared_cached.exists():
        return str(shared_cached)
    try:
        return hf_hub_download(
            repo_id=repo_id,
            filename=filename,
            local_dir=str(models_dir()),
        )
    except RuntimeError as exc:
        if "client has been closed" not in str(exc).lower():
            raise
        close_session()
        return hf_hub_download(
            repo_id=repo_id,
            filename=filename,
            local_dir=str(models_dir()),
        )


def model_path() -> str:
    return download_model_file(EMBEDDING_REPO_ID, EMBEDDING_FILENAME)


def embedding_model() -> Llama:
    global _embedding_model
    if _embedding_model is None:
        _log_progress(
            "Embedding: resolving GGUF (first run may download from Hugging Face)…"
        )
        resolved = model_path()
        _log_progress("Embedding: loading GGUF into memory (llama.cpp)…")
        _embedding_model = Llama(
            model_path=resolved,
            embedding=True,
            pooling_type=llama_cpp.LLAMA_POOLING_TYPE_LAST,
            n_ctx=EMBEDDING_N_CTX,
            verbose=False,
        )
        _log_progress("Embedding: model ready.")
    return _embedding_model


def rerank_model_path() -> str:
    return download_model_file(RERANK_REPO_ID, RERANK_FILENAME)


def query_expansion_model_path() -> str:
    return download_model_file(QUERY_EXPANSION_REPO_ID, QUERY_EXPANSION_FILENAME)


def rerank_model() -> Llama:
    global _rerank_model
    if _rerank_model is None:
        _log_progress(
            "Rerank: resolving GGUF (first run may download from Hugging Face)…"
        )
        resolved = rerank_model_path()
        _log_progress("Rerank: loading GGUF into memory (llama.cpp)…")
        _rerank_model = Llama(
            model_path=resolved,
            embedding=True,
            pooling_type=llama_cpp.LLAMA_POOLING_TYPE_RANK,
            n_ctx=8192,
            verbose=False,
        )
        _log_progress("Rerank: model ready.")
    return _rerank_model


def expansion_model() -> Llama:
    global _expansion_model
    if _expansion_model is None:
        _log_progress(
            "Query expansion: resolving GGUF (first run may download from Hugging Face)…"
        )
        resolved = query_expansion_model_path()
        _log_progress("Query expansion: loading GGUF into memory (llama.cpp)…")
        _expansion_model = Llama(
            model_path=resolved,
            n_ctx=8192,
            verbose=False,
        )
        _log_progress("Query expansion: model ready.")
    return _expansion_model


def parse_first_vec_line(expansion_text: str) -> str | None:
    for line in expansion_text.splitlines():
        stripped = line.strip()
        low = stripped.lower()
        if low.startswith("vec:"):
            return stripped[4:].strip()
    return None


def build_qwen3_rerank_prompt(instruction: str, query: str, document: str) -> str:
    return (
        "<|im_start|>system\n"
        "Judge whether the Document meets the requirements based on the Query and the Instruct provided. "
        'Note that the answer can only be "yes" or "no".'
        "<|redacted_im_end|>\n"
        "<|im_start|>user\n"
        f"<Instruct>: {instruction}\n<Query>: {query}\n<Document>: {document}"
        "<|redacted_im_end|>\n"
        "<|im_start|>assistant\n"
        "<redacted_thinking>\n\n</redacted_thinking>\n\n"
    )


def rank_score_from_embedding(embedding: list[float]) -> float:
    if not embedding:
        return 0.0
    return float(embedding[0])


def run_expand_query(query: str) -> dict[str, Any]:
    _log_progress("Query expansion: running model…")
    llm = expansion_model()
    completion = llm.create_chat_completion(
        messages=[
            {
                "role": "user",
                "content": f"/no_think Expand this search query: {query}",
            }
        ],
        temperature=0.2,
        max_tokens=512,
    )
    choice = completion["choices"][0]
    message = choice.get("message") or {}
    raw = str(message.get("content") or "").strip()
    vec = parse_first_vec_line(raw)
    vec_query = vec if vec else query
    return {
        "status": "ok",
        "raw": raw,
        "vec_query": vec_query,
        "expansion_model": QUERY_EXPANSION_MODEL_URI,
    }


def rerank_candidates(
    conn: sqlite3.Connection, query: str, candidates: list[dict[str, Any]]
) -> dict[str, Any]:
    if not candidates:
        return {"status": "ok", "results": [], "rerank_model": RERANK_MODEL_URI}
    _log_progress(f"Rerank: scoring {len(candidates)} candidate(s) with rerank model…")
    model = rerank_model()
    instruction = RERANK_INSTRUCTION
    scored: list[tuple[float, dict[str, Any]]] = []
    for row in candidates:
        entry_id = row["entry_id"]
        found = conn.execute(
            "SELECT search_text FROM powerword_entries WHERE id = ?",
            (entry_id,),
        ).fetchone()
        if found is None:
            continue
        prompt = build_qwen3_rerank_prompt(
            instruction, query, str(found["search_text"])
        )
        embedding = model.embed(prompt)
        vec = embedding if isinstance(embedding[0], float) else embedding[0]
        score = rank_score_from_embedding(vec)
        merged = dict(row)
        merged["score"] = score
        scored.append((score, merged))
    scored.sort(key=lambda item: item[0], reverse=True)
    return {
        "status": "ok",
        "results": [item[1] for item in scored],
        "rerank_model": RERANK_MODEL_URI,
    }


def embed_texts(texts: list[str], *, is_query: bool) -> list[list[float]]:
    payload = texts
    if is_query:
        payload = [f"Instruct: {QUERY_INSTRUCT}\nQuery: {text}" for text in texts]
    result = embedding_model().create_embedding(payload)
    return [item["embedding"] for item in result["data"]]


def existing_embedding_row(
    conn: sqlite3.Connection, entry_id: str
) -> sqlite3.Row | None:
    row = conn.execute(
        """
        SELECT embedding_rowid, entry_id, embedding_model
        FROM powerword_embeddings
        WHERE entry_id = ?
        """,
        (entry_id,),
    ).fetchone()
    return row


def ensure_vss_row(conn: sqlite3.Connection, rowid: int, vector: list[float]) -> None:
    vector_json = json.dumps(vector, ensure_ascii=False)
    conn.execute("DELETE FROM vss_powerword_embeddings WHERE rowid = ?", (rowid,))
    conn.execute(
        "INSERT INTO vss_powerword_embeddings(rowid, vector) VALUES (?, ?)",
        (rowid, vector_json),
    )


def embed_entry(conn: sqlite3.Connection, entry_id: str) -> dict[str, Any]:
    row = conn.execute(
        "SELECT id, search_text FROM powerword_entries WHERE id = ?",
        (entry_id,),
    ).fetchone()
    if row is None:
        raise RuntimeError(f"entry not found: {entry_id}")

    existing = existing_embedding_row(conn, entry_id)
    if existing is not None and existing["embedding_model"] == EMBEDDING_MODEL_URI:
        return {
            "status": "skipped_existing",
            "entry_id": entry_id,
            "embedding_model": EMBEDDING_MODEL_URI,
        }

    vector = embed_texts([row["search_text"]], is_query=False)[0]
    now = datetime.now(UTC).isoformat()
    conn.execute(
        """
        INSERT INTO powerword_embeddings(entry_id, embedding_model, embedding_dim, vector, embedded_at)
        VALUES (?, ?, ?, ?, ?)
        ON CONFLICT(entry_id) DO UPDATE SET
          embedding_model = excluded.embedding_model,
          embedding_dim = excluded.embedding_dim,
          vector = excluded.vector,
          embedded_at = excluded.embedded_at
        """,
        (entry_id, EMBEDDING_MODEL_URI, len(vector), json.dumps(vector), now),
    )
    embedding_row = existing_embedding_row(conn, entry_id)
    if embedding_row is None:
        raise RuntimeError(f"failed to persist embedding: {entry_id}")
    ensure_vss_row(conn, int(embedding_row["embedding_rowid"]), vector)
    conn.commit()
    return {
        "status": "embedded",
        "entry_id": entry_id,
        "embedding_model": EMBEDDING_MODEL_URI,
        "embedding_dim": len(vector),
    }


def embed_all(conn: sqlite3.Connection) -> dict[str, Any]:
    rows = conn.execute(
        """
        SELECT e.id
        FROM powerword_entries e
        LEFT JOIN powerword_embeddings p ON p.entry_id = e.id
        WHERE p.entry_id IS NULL OR p.embedding_model <> ?
        ORDER BY e.created_at ASC
        """,
        (EMBEDDING_MODEL_URI,),
    ).fetchall()
    results = [embed_entry(conn, row["id"]) for row in rows]
    return {
        "status": "embedded_all",
        "count": len(results),
        "results": results,
    }


def _vss_entry_count(conn: sqlite3.Connection) -> int:
    row = conn.execute(
        "SELECT COUNT(*) AS c FROM vss_powerword_embeddings",
    ).fetchone()
    return int(row["c"]) if row is not None else 0


def vector_search(
    conn: sqlite3.Connection, query: str, limit: int = 10
) -> dict[str, Any]:
    index_size = _vss_entry_count(conn)
    if index_size == 0:
        return {"status": "ok", "results": [], "vector_index_size": 0}

    _log_progress("Vector search: embedding query and searching index…")
    vector = embed_texts([query], is_query=True)[0]
    vector_json = json.dumps(vector)
    rows = conn.execute(
        """
        SELECT
          e.id AS entry_id,
          e.term,
          e.category,
          e.meaning_summary,
          (SELECT sentence FROM powerword_examples WHERE entry_id = e.id ORDER BY example_index ASC LIMIT 1) AS example,
          1.0 / (1.0 + v.distance) AS score
        FROM vss_powerword_embeddings v
        JOIN powerword_embeddings p ON p.embedding_rowid = v.rowid
        JOIN powerword_entries e ON e.id = p.entry_id
        WHERE vss_search(v.vector, vss_search_params(?, ?))
        """,
        (vector_json, limit),
    ).fetchall()
    return {
        "status": "ok",
        "results": [dict(row) for row in rows],
        "vector_index_size": index_size,
    }


def similar_entries(
    conn: sqlite3.Connection, entry_id: str, limit: int = 10
) -> dict[str, Any]:
    existing = existing_embedding_row(conn, entry_id)
    if existing is None:
        raise RuntimeError(f"embedding not found for entry: {entry_id}")

    if _vss_entry_count(conn) == 0:
        return {"status": "ok", "results": []}

    _log_progress("Similar: searching vector index…")
    row = conn.execute(
        """
        SELECT
          e.id AS entry_id,
          e.term,
          e.category,
          e.meaning_summary,
          (SELECT sentence FROM powerword_examples WHERE entry_id = e.id ORDER BY example_index ASC LIMIT 1) AS example,
          1.0 / (1.0 + v.distance) AS score
        FROM vss_powerword_embeddings v
        JOIN powerword_embeddings p ON p.embedding_rowid = v.rowid
        JOIN powerword_entries e ON e.id = p.entry_id
        WHERE vss_search(
          v.vector,
          vss_search_params(
            (SELECT vector FROM powerword_embeddings WHERE entry_id = ?),
            ?
          )
        )
        AND e.id <> ?
        """,
        (entry_id, limit, entry_id),
    ).fetchall()
    return {"status": "ok", "results": [dict(item) for item in row]}


def parse_json_arg(raw: str) -> Any:
    return json.loads(raw)


def main(argv: list[str]) -> int:
    if len(argv) < 2:
        print(json.dumps({"status": "error", "message": "missing command"}))
        return 1

    command = argv[1]
    try:
        if command == "convert":
            if len(argv) != 3:
                raise RuntimeError("usage: power_word_backend.py convert <file>")
            print(json.dumps(convert_file(argv[2]).__dict__, ensure_ascii=False))
            return 0

        if command == "expand-query":
            if len(argv) != 3:
                raise RuntimeError("usage: power_word_backend.py expand-query <query>")
            print(json.dumps(run_expand_query(argv[2]), ensure_ascii=False))
            return 0

        if command == "rerank":
            raw = sys.stdin.read()
            payload = json.loads(raw)
            query = str(payload["query"])
            candidates = payload["candidates"]
            conn = sqlite_connection()
            try:
                print(
                    json.dumps(
                        rerank_candidates(conn, query, candidates),
                        ensure_ascii=False,
                    )
                )
            finally:
                conn.close()
            return 0

        conn = sqlite_connection()
        try:
            if command == "embed":
                if len(argv) != 3:
                    raise RuntimeError("usage: power_word_backend.py embed <entry-id>")
                print(json.dumps(embed_entry(conn, argv[2]), ensure_ascii=False))
                return 0

            if command == "embed-all":
                print(json.dumps(embed_all(conn), ensure_ascii=False))
                return 0

            if command == "vector-search":
                if len(argv) < 3:
                    raise RuntimeError(
                        "usage: power_word_backend.py vector-search <query> [limit]"
                    )
                limit = int(argv[3]) if len(argv) > 3 else 10
                print(
                    json.dumps(vector_search(conn, argv[2], limit), ensure_ascii=False)
                )
                return 0

            if command == "similar":
                if len(argv) < 3:
                    raise RuntimeError(
                        "usage: power_word_backend.py similar <entry-id> [limit]"
                    )
                limit = int(argv[3]) if len(argv) > 3 else 10
                print(
                    json.dumps(
                        similar_entries(conn, argv[2], limit), ensure_ascii=False
                    )
                )
                return 0
        finally:
            conn.close()

        raise RuntimeError(f"unknown command: {command}")
    except Exception as exc:  # noqa: BLE001
        print(json.dumps({"status": "error", "message": str(exc)}, ensure_ascii=False))
        return 1


if __name__ == "__main__":
    raise SystemExit(main(sys.argv))
