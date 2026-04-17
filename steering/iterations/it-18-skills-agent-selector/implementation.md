# 実装方針

## 背景

`pw skills link|unlink|status` は現在 Claude Code と Codex の両方を常に対象にする。利用者が片方だけ操作したい場合に切り替え手段がない。

## 今回の変更範囲

* `pw skills` にエージェント種別を指定する引数を追加
* CLI ヘルプ・README・SSOT の更新
* CLI テストの追加

## 更新対象

* `apps/cli/src/agentSkills.ts`
* `apps/cli/src/cli.ts`
* `apps/cli/tests/cli.test.ts`
* `docs/functional-design.md`
* `docs/cli-spec.md`
* `README.md`

## リスク

* 既存の `pw skills ...` の使い方を壊さない必要がある
* 出力テキストと JSON のどちらでも対象 flavor が分かるように揃える必要がある
