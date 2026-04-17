# 作業報告

## 実施内容

* `statsByCategory` を `apps/cli/src/db.ts` に追加し、`powerword_entries` を `category` で GROUP BY 集計するようにした。
* `pw stats [--json]` を `apps/cli/src/cli.ts` に実装し、`printUsage` に Statistics 節を追加した。
* [docs/functional-design.md](docs/functional-design.md)・[docs/cli-spec.md](docs/cli-spec.md) に契約を追記した。
* `steering/iterations/it-11-stats-by-category/` と [AGENTS.md](AGENTS.md)・[steering/README.md](steering/README.md) を更新した。
* 空 DB・2 カテゴリ登録後のテキスト/JSON・`--help` 文言を [apps/cli/tests/cli.test.ts](apps/cli/tests/cli.test.ts) で検証した。

## 品質チェック

* `pnpm --filter @power-word/cli fmt` → `lint` → `test` すべて成功。

## 残課題

* 埋め込み済み件数のカテゴリ別内訳は未実装（計画どおりスコープ外）。
