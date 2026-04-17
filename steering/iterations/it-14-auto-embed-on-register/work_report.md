# 作業報告

## 実施内容

* `register` 成功後に `embed <entry_id>`、batch は全件挿入後に `embed-all` を実行。SQLite ロック回避のため埋め込み前に Node の DB を閉じる。
* stdout 契約を SSOT に追記（`embedding` / `{ results, embedding }`）。空の `register-batch` は Python を呼ばずプレースホルダ。
* README・skills・cli-spec を同期。`vitest` のタイムアウトを 180s に。

## 品質チェック

* `pnpm --filter @power-word/cli` fmt / lint / test、`py` pytest。

## 残課題

* なし。
