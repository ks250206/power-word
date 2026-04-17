# 実装方針

## 背景

skills の命名方針として `pw-` 接頭辞を導入したため、既存の必須 skill も接頭辞付きへ揃えたい。

## 今回の変更範囲

* 既存 skill ディレクトリ名の変更
* `SKILL.md` の `name` / 見出し / 相互参照の更新
* `pw skills link` の対象名更新
* README / SSOT / AGENTS の参照更新

## 更新対象

* `skills/codex/`
* `skills/claude-code/`
* `apps/cli/src/agentSkills.ts`
* `skills/README.md`
* `docs/skills-spec.md`
* `AGENTS.md`

## リスク

* 既存の skill 配置やリンク名が変わる
* 参照漏れがあると skill 導線が壊れる
