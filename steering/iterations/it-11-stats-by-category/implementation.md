# 実装方針

## 背景

登録済みパワーワードをカテゴリ別に把握したい。既存の `pw db stats` はテーブル行数のみのため、用途が異なる。

## 今回の変更範囲

* `pw stats` を追加し、`powerword_entries.category` を GROUP BY して件数を表示する。
* 既定は人間向けテキスト、`--json` で `by_category` と `total_entries` を返す。

## リスク

* カテゴリ名の表記揺れはデータ品質の問題であり、本コマンドでは正規化しない。
