# 実装方針

## 背景

it-06 で `search hybrid` まで完了した一方、`search hybrid-rerank` とクエリ拡張・リランクの本接続、実モデル前提の重い E2E が未着手だった（it-06 `work_report.md` の残課題）。

## 今回の変更範囲

* `docs/` に hybrid-rerank・拡張・リランクモデル URI と CLI フラグを反映
* Python backend に `expand-query`（生成）と `rerank`（stdin JSON・DB から `search_text` 取得・rank pooling）を追加
* TypeScript CLI に `search hybrid-rerank` と `--no-expand`、stdin 経由の Python 呼び出し
* `PW_HEAVY_E2E=1` 時のみ実行する vitest 重い E2E

## 更新対象

* `docs/functional-design.md`
* `docs/architecture.md`
* `docs/requirements.md`（必要最小限）
* `docs/glossary.md`
* `docs/local-development.md`
* `docs/production-operations.md`
* `README.md`（要約・リンクの見直し）
* `apps/cli/src/cli.ts`, `apps/cli/src/python.ts`, `apps/cli/tests/*`
* `py/src/power_word_backend.py`, `py/tests/test_backend.py`
* `AGENTS.md`, `steering/README.md`

## リスク

* `llama-cpp-python` と GGUF の組み合わせによりリランクスコアが異常値になる場合があるため、リランカーは公式変換に近い配布物（Voodisss の llama.cpp 用 GGUF）に固定し、不具合時は SSOT の URI を差し替える。
* クエリ拡張は生成モデルであり、出力形式のばらつきに備えて `vec:` 行のパース失敗時は元クエリへフォールバックする。
* 重い E2E は初回 HF 取得・CPU/メモリを消費するため、環境変数で明示的に有効化したときのみ実行する。
