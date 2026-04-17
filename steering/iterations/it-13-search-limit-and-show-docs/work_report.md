# 作業報告

## 実施内容

* `pw search` 各モードと `pw similar` に `--limit <n>`（1–500）を追加。`keywordSearch` は指定時のみ SQL `LIMIT`、vector/similar は Python 第 3 引数へ渡す。hybrid / hybrid-rerank は脚の制限に加え、マージまたはリランク後に先頭 n 件へスライス。
* `extractLimit` を `cli.ts` に実装し、重複・範囲外・欠落値を拒否。
* `docs/functional-design.md` と `docs/cli-spec.md` に既定挙動と `pw show` の JSON フィールドを追記。

## 品質チェック

* `pnpm --filter @power-word/cli` fmt → fmt:check → lint → test 成功。

## 残課題

* なし。
