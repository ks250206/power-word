# 実装方針

## 背景

README.md に詳細説明が増え、初回利用者が最初に何を読めばよいか分かりにくくなっている。README は短い入口に戻し、詳細は docs/ に委譲する。

## 今回の変更範囲

* README の再構成
* イテレーション 17 の steering 追加
* AGENTS.md / steering/README.md の一覧更新
* 必要最小限の関連 docs の補強

## 更新対象

* `README.md`
* `AGENTS.md`
* `steering/README.md`
* `steering/iterations/it-17-readme-user-journey/`
* 必要に応じて `docs/local-development.md` または `docs/cli-spec.md`

## リスク

* README を削りすぎると、既存ユーザーがコマンド一覧を見つけにくくなる
* 詳細の移し先が不足すると、リンク先で情報が欠ける
