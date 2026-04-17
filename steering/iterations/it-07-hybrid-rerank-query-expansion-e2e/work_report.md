# 作業報告

## 実施内容

* `steering/iterations/it-07-hybrid-rerank-query-expansion-e2e/` を作成し、AGENTS / steering README を更新した。
* SSOT に `hybrid-rerank`、クエリ拡張・リランクモデル URI、`PW_HEAVY_E2E`、運用上のモデル容量を追記した。
* `py/src/power_word_backend.py` に `expand-query`・stdin 受け取りの `rerank`（Qwen3 公式形式プロンプト + rank pooling）、`parse_first_vec_line` を追加した。
* `apps/cli` に `search hybrid-rerank`、`runPythonBackendJsonWithStdin`、重い E2E（`cli.heavy.e2e.test.ts`）を追加した。

## 品質チェック

* `cd py && uv sync`
* `pnpm --filter @power-word/cli fmt`
* `pnpm --filter @power-word/cli lint`
* `pnpm --filter @power-word/cli test`
* `pnpm --filter @power-word/cli build`
* `cd py && uv run ruff format src tests && uv run ruff check src tests && uv run pytest`
* `git diff --check`

## 残課題

* リランク・拡張のプロンプトや GGUF 固定 URI の現場チューニング（スコア異常時の差し替え）。
* keyword / vector / rerank のスコア融合のさらなる改善（architecture の後続対象）。
