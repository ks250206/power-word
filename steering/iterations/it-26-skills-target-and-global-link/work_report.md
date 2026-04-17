# 作業報告

## 実施内容

* `pw skills link|unlink|status` に `--target <dir>` と `--global` を追加した
* source repo と install target を分離し、既定の repo 自身・別プロジェクト・ホーム配下 global の 3 モードを同じ実装で扱えるようにした
* human readable 出力と JSON に `source_repo_root`、`target_mode`、`target_root` を追加した
* `apps/cli` のテストに、別プロジェクト target と global target のケースを追加した
* `README.md`、`skills/README.md`、`docs/cli-spec.md`、`docs/functional-design.md` を新しい CLI 契約へ同期した

## 品質チェック

* `pnpm fmt`
* `pnpm lint`
* `pnpm test`
* `git diff --check`

## 残課題

* なし
