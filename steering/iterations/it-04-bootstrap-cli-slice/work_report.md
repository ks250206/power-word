# 作業報告

## 実施内容

* イテレーション開始時の steering を作成した。
* `docs/` に CLI 契約、v1 スコープ、TS/Python 境界、出力形式、重複時の挙動を追記した。
* `apps/cli` に TypeScript 製 CLI を追加し、SQLite 自動初期化、`convert`、`register`、`register-batch`、`search keyword`、`show`、`db doctor`、`db stats` を実装した。
* `py/` に Python backend を追加し、MarkItDown 利用可能時の変換と、text 系フォールバック変換を実装した。
* TypeScript と Python の統合テストを追加した。

## 品質チェック

* `pnpm --filter @power-word/cli fmt`
* `pnpm --filter @power-word/cli lint`
* `pnpm --filter @power-word/cli test`
* `ruff format py/src py/tests`
* `ruff check py/src py/tests`
* `uv run pytest`
* `pnpm --filter @power-word/cli build`
* `git diff --check`

## 残課題

* `embed` / `embed-all` / `search vector` / `search hybrid` / `search hybrid-rerank` / `similar` の本実装
* sqlite-vss とローカルモデル実行の本接続
