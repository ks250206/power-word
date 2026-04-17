# 実装方針

## 背景

`docs/requirements.md` のディレクトリ例にあった `data-model.md` / `cli-spec.md` / `testing-strategy.md` が未整備で、SSOT の入口も分散していた。

## 今回の変更範囲

* `docs/ssot-index.md` で文書の役割と優先順位を一覧化する。
* 上記 3 ファイルを新規追加し、既存の functional-design / development-guidelines と役割分担する（契約の正は functional-design、コマンド手順は development-guidelines に集約）。
* `requirements.md` の §15・§16 と `development-guidelines.md` の更新責務表を現状に合わせる。

## リスク

* リンクが増えるため、将来のリネーム時は ssot-index と development-guidelines を同時に直す。
