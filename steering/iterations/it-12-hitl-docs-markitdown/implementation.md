# 実装方針

## 背景

* `dist` 実行時の `codeRoot` 修正と PDF 用 `markitdown[pdf]` の依存明示が必要。
* README が「1 語登録」だけを強調し、複数候補と HITL（登録前の人間承認）が読み取りにくい。
* 実データ・機密がコミットに混ざらないようドキュメントと Git 規約で明示する。

## 今回の変更範囲

* `apps/cli/src/paths.ts`（既存のリポジトリルート探索）を維持。
* `py/pyproject.toml` と `uv.lock` に `markitdown[pdf]`。
* README・`docs/development-guidelines.md`・`docs/local-development.md`・`docs/skills-spec.md` の追記。
* 機密をコミットに含めない旨を SSOT に記載。

## リスク

* なし。
