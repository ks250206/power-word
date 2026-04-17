# 実装方針

## 背景

* 必須 skill のシンボリックリンクを手動 `ln` ではなく CLI で再現したい。
* `AGENTS.md` と `CLAUDE.md` の役割が重複していたため、正を `AGENTS.md` に集約し `CLAUDE.md` は入口のみとする。

## 今回の変更範囲

* `pw skills link` / `unlink` / `status`（DB を開かない）。
* `codeRootForAgentSkills` と `PW_CODE_ROOT`（テスト用）。
* SSOT（`functional-design` / `cli-spec`）と README・`skills/README.md`。
* ルート `AGENTS.md` に旧 `CLAUDE.md` 相当の要約を統合、`CLAUDE.md` はリンクのみ。

## 更新対象

* `apps/cli/src/agentSkills.ts` ほか CLI。
* `docs/`・`README.md`・`AGENTS.md`・`CLAUDE.md`。

## リスク

* シンボリックリンクは OS 権限に依存（ドキュメントで言及済み）。
