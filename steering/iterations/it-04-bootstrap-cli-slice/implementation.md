# 実装方針

## 背景

実装計画を固めたため、SSOT を decision-complete な状態へ更新しつつ、最初の縦スライスである `convert → register → keyword search` を着手する。

## 今回の変更範囲

* `docs/` の具体仕様追記
* TypeScript 製 CLI の初期 scaffold
* Python backend の初期 scaffold
* SQLite を使った最小の登録・検索実装
* テスト基盤の最小構成

## 更新対象

* `docs/functional-design.md`
* `docs/architecture.md`
* `docs/repository-structure.md`
* `docs/local-development.md`
* `README.md`
* `apps/cli/*`
* `py/*`
* `package.json`
* `pnpm-workspace.yaml`
* `pyproject.toml`

## リスク

* MarkItDown と sqlite-vss は環境差異が大きいため、今回は `convert` と keyword 検索を優先し、ベクトル検索は拡張可能な境界だけ用意する。
* `sqlite3` Node バインディングや Python 依存の導入可否により、細部は実装中に調整が必要になる可能性がある。
