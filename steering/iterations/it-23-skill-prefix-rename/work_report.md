# 作業報告

## 実施内容

* `skills/codex/*` と `skills/claude-code/*` の標準 skill ディレクトリ名を `pw-` 接頭辞付きへ統一した
* `apps/cli/src/agentSkills.ts` の shipped skill 一覧を新しい名前に更新し、`pw skills link|unlink|status` の対象と同期した
* `AGENTS.md`、`skills/README.md`、`docs/skills-spec.md`、`docs/requirements.md`、`docs/functional-design.md` を新名称へ更新した

## 品質チェック

* `pnpm fmt`
* `pnpm lint`
* `pnpm test`
* `git diff --check`

## 残課題

* なし
