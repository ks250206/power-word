from __future__ import annotations

import json
import pathlib
import subprocess
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / "src"))

from power_word_backend import (
    db_path,
    download_model_file,
    parse_first_vec_line,
    sqlite_connection,
)


def backend_path() -> pathlib.Path:
    return pathlib.Path(__file__).resolve().parents[1] / "src" / "power_word_backend.py"


def test_convert_text_file(tmp_path: pathlib.Path) -> None:
    source = tmp_path / "sample.txt"
    source.write_text("alpha beta", encoding="utf-8")

    completed = subprocess.run(
        [sys.executable, str(backend_path()), "convert", str(source)],
        check=True,
        capture_output=True,
        text=True,
    )

    payload = json.loads(completed.stdout)
    converted = pathlib.Path(payload["converted_text_path"]).read_text(encoding="utf-8")

    assert payload["status"] == "converted"
    assert payload["source_path"] == str(source.resolve())
    assert "alpha beta" in converted


def test_parse_first_vec_line_extracts_vec_row() -> None:
    text = "lex: a b\nvec: expanded query here\nhyde: foo\n"
    assert parse_first_vec_line(text) == "expanded query here"


def test_parse_first_vec_line_returns_none_without_vec() -> None:
    assert parse_first_vec_line("lex: only lexical") is None


def test_sqlite_vss_table_is_available(tmp_path: pathlib.Path, monkeypatch) -> None:
    monkeypatch.setenv("PW_ROOT", str(tmp_path))

    conn = sqlite_connection()
    try:
        version = conn.execute("select vss_version()").fetchone()[0]
        assert version
        assert db_path().exists()
    finally:
        conn.close()


def test_download_model_file_uses_cached_file(
    tmp_path: pathlib.Path, monkeypatch
) -> None:
    monkeypatch.setenv("PW_ROOT", str(tmp_path))
    cached = tmp_path / "data" / "models" / "cached.gguf"
    cached.parent.mkdir(parents=True, exist_ok=True)
    cached.write_text("stub", encoding="utf-8")

    resolved = download_model_file("owner/repo", "cached.gguf")

    assert resolved == str(cached)
