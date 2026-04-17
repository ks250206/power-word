# 作業報告

## 実施内容

* `apps/cli/bin/pw.mjs` を追加し、`pw` の bin が TypeScript source を loader 経由で直接起動するようにした
* `apps/cli/package.json` とルート `package.json` の `pw` 起動先を新しい bin に切り替えた
* `apps/cli/tests/cli.test.ts` に、bin 経由でも `pw-` 接頭辞付きの skill 名で link されることを確認する再発防止テストを追加した
* `docs/local-development.md` と `docs/development-guidelines.md` を、起動経路と build を含む品質チェック手順に合わせて更新した

## 品質チェック

* `pnpm fmt`
* `pnpm lint`
* `pnpm test`
* `pnpm build`
* `git diff --check`

## 残課題

* なし
