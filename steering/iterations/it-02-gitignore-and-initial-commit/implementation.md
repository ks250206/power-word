# 実装方針

## 背景

リポジトリが Git 管理下になったため、初回コミット前に `.gitignore` を整備する必要がある。

## 今回の変更範囲

* `.gitignore` の新規作成
* イテレーション管理ファイルの追加
* 必要最小限のコミット

## 更新対象

* `.gitignore`
* `AGENTS.md`
* `steering/README.md`
* `steering/iterations/it-02-gitignore-and-initial-commit/*`

## リスク

* 実装ファイルがまだ少ないため、ignore 対象は一般的な開発生成物に留める。
