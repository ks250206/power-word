# 実装方針

## 背景

検索結果の件数を CLI で制御し、`pw show` による ID 参照の契約を SSOT に明示する。

## 今回の変更範囲

* `docs/functional-design.md` / `docs/cli-spec.md` に `--limit` と `pw show` の契約を追記。
* `apps/cli`: `extractLimit`、`keywordSearch` の optional `LIMIT`、各 `search` / `similar` のバックエンド引数とハイブリッド後のスライス。
* `apps/cli/tests/cli.test.ts` に単体・統合テスト。

## 更新対象

* SSOT: `functional-design.md`, `cli-spec.md`
* 実装: `cli.ts`, `db.ts`, `cli.test.ts`

## リスク

* `--limit` 省略時の挙動を変えない（keyword 全件、vector/similar 既定 10 など）。
