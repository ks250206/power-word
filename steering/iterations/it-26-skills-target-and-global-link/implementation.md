# 実装方針

## 背景

現状の `pw skills link|unlink|status` は `power-word` リポジトリ自身の `.agents/skills` / `.claude/skills` だけを対象にしている。他のプロジェクトで skill を有効化したい場合や、ユーザー単位で global に登録したい場合に手動 symlink が必要で、不便である。

## 今回の変更範囲

* `pw skills` に他プロジェクトの root を明示する引数を追加する。
* `pw skills` にホーム配下の global skill ディレクトリを対象にする引数を追加する。
* `link` / `unlink` / `status` の出力と JSON に、source repo と target root が分かる情報を含める。
* CLI テストと SSOT / README を同期する。

## 更新対象

* `apps/cli/src/agentSkills.ts`
* `apps/cli/src/cli.ts`
* `apps/cli/tests/*.ts`
* `docs/functional-design.md`
* `docs/cli-spec.md`
* `skills/README.md`
* `README.md`
* `AGENTS.md`、`steering/README.md`、本 iteration ディレクトリ

## リスク

* global の保存先は agent ごとに慣習が異なるため、この実装では Codex=`~/.agents/skills`、Claude=`~/.claude/skills` に固定する。
* `--target` と `--global` の同時指定は曖昧なので禁止する。
