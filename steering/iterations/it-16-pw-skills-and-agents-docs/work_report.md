# 作業報告

## 実施内容

* `pw skills link|unlink|status` を追加。`runCli` 先頭で分岐し SQLite を開かない。
* `agentSkills.ts` で必須 5 skill のシンボリックリンク作成・削除・状態取得。
* `paths.ts` に `codeRootForAgentSkills`（`PW_CODE_ROOT` 上書き可）。
* 旧 `CLAUDE.md` の要約・フロー・CLI 例を `AGENTS.md` の「プロジェクト要約」に統合。`CLAUDE.md` は `AGENTS.md` へのリンクのみ。
* `docs/functional-design.md`・`cli-spec.md`・`ssot-index`・`requirements`・`repository-structure`・README を同期。

## 品質チェック

* `pnpm --filter @power-word/cli` の fmt / lint / test を実行し成功。

## 残課題

* なし（本イテレーション範囲内）。
