# 実装方針

## 背景

`pw --help` がコマンド一覧から始まり、エージェントがツールの目的を短時間で把握しづらい。

## 今回の変更範囲

* `printUsage()` 冒頭に英語でツール概要、`--json`、`pw skills`、契約参照を短く記載。
* `docs/cli-spec.md` に `--help` の方針を追記。
* CLI テストで導入文のキーワードを検証。

## 更新対象

* `apps/cli/src/cli.ts`、`apps/cli/tests/cli.test.ts`、`docs/cli-spec.md`

## リスク

* ヘルプ行数が増えるが、長文にはしない。
