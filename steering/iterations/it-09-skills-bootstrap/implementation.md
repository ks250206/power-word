# 実装方針

## 背景

`docs/requirements.md` の §13（Skills 要件）・§14（Codex / Claude Code 連携）・§15（ディレクトリ構成）で、`skills/codex/...`・`skills/claude-code/...` およびルートの `CLAUDE.md` が求められているが、リポジトリに未作成である。AI エージェントが CLI を正規経路として使うための運用入口を揃える。

## 今回の変更範囲

* SSOT として `docs/skills-spec.md` を新規作成し、必須 5 skill の責務・制約・参照 CLI を記載する。
* `skills/codex/<skill>/SKILL.md` に各 skill の実行指針（日本語）を置く。
* `skills/claude-code/<skill>/SKILL.md` は重複を避け、Codex 側への参照にとどめる。
* ルートに `CLAUDE.md` を置き、標準フロー・HITL・品質チェックへのリンクをまとめる。
* `docs/repository-structure.md` と `docs/functional-design.md` に `skills-spec.md` への参照を最小限追加する。

## 更新対象

* `docs/skills-spec.md`（新規）
* `docs/repository-structure.md`、`docs/functional-design.md`
* `skills/codex/*/SKILL.md`、`skills/claude-code/*/SKILL.md`
* `CLAUDE.md`
* `AGENTS.md`、`steering/README.md`、本ディレクトリの `todo.md` / `work_report.md`

## リスク

* エージェント製品ごとに skill の読み込みパスが異なる場合、利用者が `codex` 側を正として手動でコピーする必要がある可能性がある。その場合は `docs/skills-spec.md` に注意書きを足す。
