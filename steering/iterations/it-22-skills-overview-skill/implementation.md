# 実装方針

## 背景

既存 skill は個別のパイプライン手順に分かれているが、AI が最初に全体像を把握するための入口 skill がない。あわせて skill 名の命名規則も明文化されていない。

## 今回の変更範囲

* skills 全体像を説明する補助 skill の追加
* Codex / Claude Code 向けの対応ファイル追加
* skills 関連ドキュメントに補助 skill と命名方針を追記

## 更新対象

* `skills/codex/`
* `skills/claude-code/`
* `skills/README.md`
* `docs/skills-spec.md`
* `AGENTS.md`
* `steering/README.md`

## リスク

* 必須 skill と補助 skill の区別が曖昧になると運用が散らかる
* 名前付けの方針を変えすぎると既存 skill との一貫性が崩れる
