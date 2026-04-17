# 作業報告

## 実施内容

* `docs/skills-spec.md` を新規作成し、必須 5 skill の責務・共通制約・参照 CLI を SSOT として記載した。
* `skills/codex/<name>/SKILL.md` に各 skill の手順（日本語）を置き、`skills/claude-code/<name>/SKILL.md` は codex 本文への参照にとどめた。
* ルートに `CLAUDE.md` を追加し、標準フロー・HITL・CLI 例・品質チェックへのリンクをまとめた。
* `docs/functional-design.md`（skills 節への skills-spec 参照）、`docs/repository-structure.md`、`README.md` の Docs 表を更新した。
* `AGENTS.md` と `steering/README.md` に it-09 を追加した。
* `docs/functional-design.md` の v1 スコープを it-07 完了内容に合わせ、`search hybrid-rerank` を実装済みコマンド一覧に含めた。

## 品質チェック

* ドキュメントのみ変更のため `git diff --check` を実施し、問題なし（exit 0）。

## 残課題

* skill 本文の運用で足りない点が出たら `docs/skills-spec.md` および該当 `SKILL.md` を更新する。
