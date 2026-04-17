# 実装方針

## 背景

現在は DB が暗黙に作成されるだけで、利用者が明示的に空の状態へ戻すコマンドがない。開発や試行時に DB を作り直したい需要がある。

## 今回の変更範囲

* `pw db init --force` の追加
* DB 初期化処理の実装
* CLI テスト追加
* README / SSOT の同期

## 更新対象

* `apps/cli/src/db.ts`
* `apps/cli/src/cli.ts`
* `apps/cli/tests/cli.test.ts`
* `README.md`
* `docs/cli-spec.md`
* `docs/functional-design.md`

## リスク

* 破壊的コマンドなので誤実行しにくい契約にする必要がある
* 既存の自動作成挙動と衝突しないよう、`db init` だけ特別扱いする必要がある
