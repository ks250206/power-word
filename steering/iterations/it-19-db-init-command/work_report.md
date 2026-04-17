# 作業報告

## 実施内容

* `pw db init --force` を追加し、既存 SQLite を削除して空スキーマを再作成できるようにした
* DB 再初期化処理を `apps/cli/src/db.ts` に追加した
* `db init` の CLI テストを追加した
* README と SSOT を同期した

## 品質チェック

* `pnpm fmt`
* `pnpm lint`
* `pnpm test` ただし 1 件失敗
  * `tests/cli.test.ts` の `registers an entry and finds it with keyword search`
  * 前回から継続している既存失敗で、`register` 後の自動埋め込みで落ちる
* `git diff --check`

## 残課題

* Python backend 側の既存埋め込み失敗は別イテレーションで調査する
